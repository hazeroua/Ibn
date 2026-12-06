#include "ValidationProbe.h"

#include "Camera/CameraComponent.h"
#include "DynamicRHI.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Engine/SkyLight.h"
#include "EngineUtils.h"
#include "EngineGlobals.h"
#include "GameFramework/PlayerController.h"
#include "HAL/IConsoleManager.h"
#include "HAL/PlatformMemory.h"
#include "HighResScreenshot.h"
#include "JsonObjectConverter.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/App.h"
#include "Misc/CommandLine.h"
#include "Misc/EngineVersion.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/Parse.h"
#include "RHI.h"
#include "RHIGlobals.h"
#include "NiagaraActor.h"
#include "NiagaraComponent.h"
#include "WorldPartition/WorldPartition.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"

DEFINE_LOG_CATEGORY_STATIC(LogValidationProbe, Log, All);

namespace
{
FString CommandLineValue(const TCHAR* Key, const FString& Fallback = FString())
{
    FString Value;
    return FParse::Value(FCommandLine::Get(), Key, Value) ? Value : Fallback;
}

double Percentile99(TArray<double>& Values)
{
    Values.Sort();
    const int32 Index = FMath::Clamp(FMath::CeilToInt(0.99 * Values.Num()) - 1, 0, Values.Num() - 1);
    return Values[Index];
}
}

AValidationProbe::AValidationProbe()
{
    PrimaryActorTick.bCanEverTick = true;
    PrimaryActorTick.TickGroup = TG_PostUpdateWork;
    Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
    RootComponent = Camera;
    Camera->FieldOfView = 80.0f;
}

void AValidationProbe::BeginPlay()
{
    Super::BeginPlay();
    FrameSamples.SetNumUninitialized(MaxFrameSamples);
    MemorySamples.SetNumUninitialized(MaxMemorySamples);
    StartSeconds = FPlatformTime::Seconds();
    LastFrameSeconds = StartSeconds;
    NextCollisionSeconds = 0.0;
    NextMemorySeconds = WarmupSeconds;
    if (APlayerController* Controller = UGameplayStatics::GetPlayerController(this, 0)) { Controller->SetViewTarget(this); }
    if (GetWorld()->GetWorldPartition() == nullptr) { UE_LOG(LogValidationProbe, Fatal, TEXT("World Partition absent dans la version empaquetée.")); }
    UE_LOG(LogValidationProbe, Display, TEXT("Préchauffage U1 démarré pour %.0f secondes."), WarmupSeconds);
}

void AValidationProbe::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if (bFinished) { return; }
    const double Now = FPlatformTime::Seconds();
    const double Elapsed = Now - StartSeconds;
    MoveCamera(Elapsed);
    if (Elapsed >= NextCollisionSeconds)
    {
        CheckCollision();
        NextCollisionSeconds += 1.0;
    }
    if (Elapsed >= WarmupSeconds && Elapsed < WarmupSeconds + MeasureSeconds)
    {
        SampleFrame(Now, Elapsed);
        if (Elapsed >= NextMemorySeconds)
        {
            SampleMemory(Elapsed);
            NextMemorySeconds += 1.0;
        }
    }
    else if (Elapsed >= WarmupSeconds + MeasureSeconds)
    {
        if (!bScreenshotRequested)
        {
            FString OutputDir = CommandLineValue(TEXT("ValidationOutput="), FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("Validation")));
            IFileManager::Get().MakeDirectory(*OutputDir, true);
            FScreenshotRequest::RequestScreenshot(FPaths::Combine(OutputDir, TEXT("capture.png")), false, false);
            bScreenshotRequested = true;
        }
        else
        {
            FinishRun();
        }
    }
    LastFrameSeconds = Now;
}

void AValidationProbe::MoveCamera(double ElapsedSeconds)
{
    const double Angle = (CameraSpeedCmPerSecond / CameraRadiusCm) * ElapsedSeconds;
    const FVector Position(CameraRadiusCm * FMath::Cos(Angle), CameraRadiusCm * FMath::Sin(Angle), 15000.0);
    const FVector Tangent(-FMath::Sin(Angle), FMath::Cos(Angle), -0.12);
    SetActorLocationAndRotation(Position, Tangent.Rotation(), false, nullptr, ETeleportType::TeleportPhysics);
    const FIntPoint StreamingCell(FMath::FloorToInt(Position.X / 25600.0), FMath::FloorToInt(Position.Y / 25600.0));
    if (bHasStreamingCell && StreamingCell != LastStreamingCell) { ++TrajectoryGridTransitions; }
    LastStreamingCell = StreamingCell;
    bHasStreamingCell = true;
}

void AValidationProbe::SampleFrame(double NowSeconds, double ElapsedSeconds)
{
    if (FrameSampleCount >= MaxFrameSamples)
    {
        UE_LOG(LogValidationProbe, Fatal, TEXT("Tampon de %d images saturé à %.3f s."), MaxFrameSamples, ElapsedSeconds);
    }
    FValidationFrameSample& Sample = FrameSamples[FrameSampleCount++];
    Sample.FrameMs = (NowSeconds - LastFrameSeconds) * 1000.0;
    Sample.GameThreadMs = FPlatformTime::ToMilliseconds64(GGameThreadTime);
    Sample.RenderThreadMs = FPlatformTime::ToMilliseconds64(GRenderThreadTime);
    Sample.GpuMs = FPlatformTime::ToMilliseconds64(RHIGetGPUFrameCycles(0));
    Sample.DrawCalls = GNumDrawCallsRHI;
    Sample.Primitives = GNumPrimitivesDrawnRHI;
}

void AValidationProbe::SampleMemory(double ElapsedSeconds)
{
    if (MemorySampleCount >= MaxMemorySamples) { UE_LOG(LogValidationProbe, Fatal, TEXT("Tampon mémoire saturé.")); }
    FValidationMemorySample& Sample = MemorySamples[MemorySampleCount++];
    Sample.AtSeconds = ElapsedSeconds - WarmupSeconds;
    Sample.RamUsedBytes = FPlatformMemory::GetStats().UsedPhysical;
    FTextureMemoryStats TextureStats;
    if (GDynamicRHI != nullptr) { GDynamicRHI->RHIGetTextureMemoryStats(TextureStats); }
    Sample.VramUsedBytes = TextureStats.AllocatedMemorySize;
}

void AValidationProbe::CheckCollision()
{
    ++CollisionAttempts;
    FHitResult Hit;
    const FVector Start = GetActorLocation();
    const FVector End(Start.X, Start.Y, -100000.0);
    FCollisionQueryParams Parameters(SCENE_QUERY_STAT(U1Collision), false, this);
    if (!GetWorld()->LineTraceSingleByChannel(Hit, Start, End, ECC_Visibility, Parameters)) { ++CollisionMisses; }
}

void AValidationProbe::FinishRun()
{
    bFinished = true;
    WriteReports();
    FGenericPlatformMisc::RequestExit(false);
}

void AValidationProbe::WriteReports() const
{
    if (FrameSampleCount <= 0) { UE_LOG(LogValidationProbe, Fatal, TEXT("Aucun échantillon d'image.")); }
    FString OutputDir = CommandLineValue(TEXT("ValidationOutput="), FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("Validation")));
    IFileManager::Get().MakeDirectory(*OutputDir, true);
    FString Csv = TEXT("frame_ms,game_thread_ms,render_thread_ms,gpu_ms,draw_calls,primitives\n");
    TArray<double> FrameTimes;
    TArray<double> GameThreadTimes;
    TArray<double> RenderThreadTimes;
    TArray<double> GpuTimes;
    TArray<double> DrawCalls;
    TArray<double> Primitives;
    FrameTimes.Reserve(FrameSampleCount);
    GameThreadTimes.Reserve(FrameSampleCount);
    RenderThreadTimes.Reserve(FrameSampleCount);
    GpuTimes.Reserve(FrameSampleCount);
    DrawCalls.Reserve(FrameSampleCount);
    Primitives.Reserve(FrameSampleCount);
    double MaxFrame = 0.0;
    int32 FramesOver50 = 0;
    for (int32 Index = 0; Index < FrameSampleCount; ++Index)
    {
        const FValidationFrameSample& Sample = FrameSamples[Index];
        FrameTimes.Add(Sample.FrameMs);
        GameThreadTimes.Add(Sample.GameThreadMs);
        RenderThreadTimes.Add(Sample.RenderThreadMs);
        GpuTimes.Add(Sample.GpuMs);
        DrawCalls.Add(Sample.DrawCalls);
        Primitives.Add(Sample.Primitives);
        MaxFrame = FMath::Max(MaxFrame, Sample.FrameMs);
        FramesOver50 += Sample.FrameMs > 50.0 ? 1 : 0;
        Csv += FString::Printf(TEXT("%.6f,%.6f,%.6f,%.6f,%d,%d\n"), Sample.FrameMs, Sample.GameThreadMs, Sample.RenderThreadMs, Sample.GpuMs, Sample.DrawCalls, Sample.Primitives);
    }
    FFileHelper::SaveStringToFile(Csv, *FPaths::Combine(OutputDir, TEXT("samples.csv")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);

    uint64 MaxRam = 0;
    uint64 MaxVram = 0;
    for (int32 Index = 0; Index < MemorySampleCount; ++Index)
    {
        MaxRam = FMath::Max(MaxRam, MemorySamples[Index].RamUsedBytes);
        MaxVram = FMath::Max(MaxVram, MemorySamples[Index].VramUsedBytes);
    }
    const FString Adapter = GRHIGlobals.GpuInfo.AdapterName;
    const uint32 VendorId = GRHIGlobals.GpuInfo.VendorId;
    const uint32 DeviceId = GRHIGlobals.GpuInfo.DeviceId;
    const FString RhiName = GDynamicRHI != nullptr ? GDynamicRHI->GetName() : TEXT("unknown");
    const bool bGpuIsIntelArc = VendorId == 0x8086 && Adapter.Contains(TEXT("Arc"), ESearchCase::IgnoreCase);
    const double FrameP99 = Percentile99(FrameTimes);
    const double GameThreadP99 = Percentile99(GameThreadTimes);
    const double RenderThreadP99 = Percentile99(RenderThreadTimes);
    const double GpuP99 = Percentile99(GpuTimes);
    const double DrawCallsP99 = Percentile99(DrawCalls);
    const double PrimitivesP99 = Percentile99(Primitives);
    const bool bGpuTimeValid = GpuP99 > 0.0 && !FMath::IsNearlyEqual(GpuTimes[0], GpuTimes.Last());
    const bool bPassed = FrameP99 <= 16.6 && FramesOver50 == 0 && CollisionMisses == 0 && bGpuTimeValid && bGpuIsIntelArc;
    bool bNiagaraActive = false;
    FString NiagaraAsset = TEXT("absent");
    int32 NiagaraSeed = -1;
    for (TActorIterator<ANiagaraActor> It(GetWorld()); It; ++It)
    {
        UNiagaraComponent* Component = It->GetNiagaraComponent();
        if (Component != nullptr && Component->GetAsset() != nullptr)
        {
            bNiagaraActive = Component->IsActive();
            NiagaraAsset = Component->GetAsset()->GetPathName();
            NiagaraSeed = Component->GetRandomSeedOffset();
            break;
        }
    }
    FString SkyLightMobility = TEXT("absent");
    for (TActorIterator<ASkyLight> It(GetWorld()); It; ++It)
    {
        switch (It->GetLightComponent()->Mobility)
        {
        case EComponentMobility::Static: SkyLightMobility = TEXT("Static"); break;
        case EComponentMobility::Stationary: SkyLightMobility = TEXT("Stationary"); break;
        case EComponentMobility::Movable: SkyLightMobility = TEXT("Movable"); break;
        default: SkyLightMobility = TEXT("Unknown"); break;
        }
        break;
    }

    TSharedRef<FJsonObject> Root = MakeShared<FJsonObject>();
    Root->SetStringField(TEXT("schema_version"), TEXT("1"));
    Root->SetStringField(TEXT("commit"), CommandLineValue(TEXT("ValidationCommit="), TEXT("unknown")));
    Root->SetStringField(TEXT("engine_version"), FEngineVersion::Current().ToString());
    Root->SetStringField(TEXT("platform"), FPlatformProperties::PlatformName());
    Root->SetStringField(TEXT("cpu"), FPlatformMisc::GetCPUBrand());
    Root->SetStringField(TEXT("profile"), CommandLineValue(TEXT("ValidationProfile=")));
    Root->SetStringField(TEXT("upscaler"), CommandLineValue(TEXT("ValidationUpscaler=")));
    Root->SetNumberField(TEXT("screen_percentage"), FCString::Atoi(*CommandLineValue(TEXT("ValidationScreenPercentage="))));
    Root->SetNumberField(TEXT("output_width"), GEngine->GameViewport->Viewport->GetSizeXY().X);
    Root->SetNumberField(TEXT("output_height"), GEngine->GameViewport->Viewport->GetSizeXY().Y);
    Root->SetNumberField(TEXT("warmup_seconds"), WarmupSeconds);
    Root->SetNumberField(TEXT("measured_seconds"), FPlatformTime::Seconds() - StartSeconds - WarmupSeconds);
    Root->SetNumberField(TEXT("frame_count"), FrameSampleCount);
    Root->SetNumberField(TEXT("frame_time_p99_ms"), FrameP99);
    Root->SetNumberField(TEXT("frame_time_max_ms"), MaxFrame);
    Root->SetNumberField(TEXT("game_thread_p99_ms"), GameThreadP99);
    Root->SetNumberField(TEXT("render_thread_p99_ms"), RenderThreadP99);
    Root->SetNumberField(TEXT("gpu_time_p99_ms"), GpuP99);
    Root->SetNumberField(TEXT("draw_calls_p99"), DrawCallsP99);
    Root->SetNumberField(TEXT("primitives_p99"), PrimitivesP99);
    Root->SetNumberField(TEXT("frames_over_50_ms"), FramesOver50);
    Root->SetNumberField(TEXT("collision_attempts"), CollisionAttempts);
    Root->SetNumberField(TEXT("collision_misses"), CollisionMisses);
    Root->SetBoolField(TEXT("world_partition_active"), GetWorld()->GetWorldPartition() != nullptr);
    Root->SetNumberField(TEXT("trajectory_grid_transitions"), TrajectoryGridTransitions);
    Root->SetStringField(TEXT("skylight_mobility"), SkyLightMobility);
    Root->SetBoolField(TEXT("niagara_active"), bNiagaraActive);
    Root->SetStringField(TEXT("niagara_asset"), NiagaraAsset);
    Root->SetNumberField(TEXT("niagara_seed"), NiagaraSeed);
    Root->SetNumberField(TEXT("ram_peak_bytes"), static_cast<double>(MaxRam));
    Root->SetNumberField(TEXT("vram_peak_bytes"), static_cast<double>(MaxVram));
    Root->SetNumberField(TEXT("ram_initial_bytes"), MemorySampleCount > 0 ? static_cast<double>(MemorySamples[0].RamUsedBytes) : 0.0);
    Root->SetNumberField(TEXT("ram_final_bytes"), MemorySampleCount > 0 ? static_cast<double>(MemorySamples[MemorySampleCount - 1].RamUsedBytes) : 0.0);
    Root->SetNumberField(TEXT("vram_initial_bytes"), MemorySampleCount > 0 ? static_cast<double>(MemorySamples[0].VramUsedBytes) : 0.0);
    Root->SetNumberField(TEXT("vram_final_bytes"), MemorySampleCount > 0 ? static_cast<double>(MemorySamples[MemorySampleCount - 1].VramUsedBytes) : 0.0);
    Root->SetStringField(TEXT("rhi"), RhiName);
    Root->SetStringField(TEXT("gpu_adapter"), Adapter);
    Root->SetStringField(TEXT("gpu_vendor_id"), FString::Printf(TEXT("0x%04x"), VendorId));
    Root->SetStringField(TEXT("gpu_device_id"), FString::Printf(TEXT("0x%04x"), DeviceId));
    Root->SetBoolField(TEXT("gpu_is_intel_arc"), bGpuIsIntelArc);
    Root->SetBoolField(TEXT("gpu_time_valid"), bGpuTimeValid);
    TSharedRef<FJsonObject> Effective = MakeShared<FJsonObject>();
    for (const TCHAR* Name : { TEXT("r.DynamicGlobalIlluminationMethod"), TEXT("r.ReflectionMethod"), TEXT("r.Shadow.Virtual.Enable"), TEXT("r.Nanite"), TEXT("r.Lumen.ScreenProbeGather.Quality"), TEXT("r.DistanceFieldAO"), TEXT("r.ScreenPercentage"), TEXT("r.VSync"), TEXT("r.AntiAliasingMethod") })
    {
        const IConsoleVariable* Variable = IConsoleManager::Get().FindConsoleVariable(Name);
        Effective->SetStringField(Name, Variable != nullptr ? Variable->GetString() : TEXT("absent"));
    }
    Root->SetObjectField(TEXT("effective_cvars"), Effective);
    Root->SetBoolField(TEXT("budgets_passed"), bPassed);
    FString Json;
    const TSharedRef<TJsonWriter<>> Writer = TJsonWriterFactory<>::Create(&Json);
    FJsonSerializer::Serialize(Root, Writer);
    FFileHelper::SaveStringToFile(Json, *FPaths::Combine(OutputDir, TEXT("report.json")), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
    UE_LOG(LogValidationProbe, Display, TEXT("Mesure terminée : p99 %.3f ms, GPU %.3f ms, >50 ms %d, collisions manquées %d, repères internes %s. Le verdict fonctionnel est établi séparément."), FrameP99, GpuP99, FramesOver50, CollisionMisses, bPassed ? TEXT("tenus") : TEXT("non tenus"));
}
