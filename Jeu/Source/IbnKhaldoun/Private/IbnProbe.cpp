#include "IbnProbe.h"

#include "Camera/CameraComponent.h"
#include "DynamicRHI.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Engine/World.h"
#include "GameFramework/GameUserSettings.h"
#include "GameFramework/PlayerController.h"
#include "HAL/FileManager.h"
#include "HAL/IConsoleManager.h"
#include "HAL/PlatformMemory.h"
#include "HighResScreenshot.h"
#include "IbnGpuMemory.h"
#include "IbnLog.h"
#include "Misc/CommandLine.h"
#include "Misc/EngineVersion.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "RHI.h"
#include "RHIGlobals.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"
#include "UnrealClient.h"
#include "WorldPartition/WorldPartitionSubsystem.h"

namespace
{
constexpr double StreamingTimeoutSeconds = 120.0;
constexpr double FlushTimeoutSeconds = 20.0;
constexpr double MiB = 1024.0 * 1024.0;

double OptionalPositiveArgument(const TCHAR* Name)
{
    FString Value;
    if (!FParse::Value(FCommandLine::Get(), Name, Value))
    {
        return 0.0;
    }
    double Number = 0.0;
    if (!LexTryParseString(Number, *Value) || Number <= 0.0 || Number > 120.0)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Argument numérique invalide %s%s (plage 0 à 120 s)."), Name, *Value);
    }
    return Number;
}

FIbnGpuMemory& GpuMemory()
{
    static FIbnGpuMemory Instance;
    return Instance;
}

TSharedRef<FJsonObject> SegmentJson(const FIbnSegmentStats& S)
{
    TSharedRef<FJsonObject> Json = MakeShared<FJsonObject>();
    Json->SetStringField(TEXT("id"), S.Id);
    Json->SetNumberField(TEXT("frame_count"), S.Frames);
    Json->SetNumberField(TEXT("frame_p99_ms"), S.FrameP99);
    Json->SetNumberField(TEXT("frame_max_ms"), S.FrameMax);
    Json->SetNumberField(TEXT("game_thread_p99_ms"), S.GameP99);
    Json->SetNumberField(TEXT("render_thread_p99_ms"), S.RenderP99);
    Json->SetNumberField(TEXT("gpu_p99_ms"), S.GpuP99);
    Json->SetNumberField(TEXT("draw_calls_p99"), S.DrawCallsP99);
    Json->SetNumberField(TEXT("primitives_p99"), S.PrimitivesP99);
    Json->SetNumberField(TEXT("distance_m"), S.DistanceM);
    Json->SetStringField(TEXT("capture"), S.Capture);
    return Json;
}
}

AIbnProbe::AIbnProbe()
{
    PrimaryActorTick.bCanEverTick = true;
    PrimaryActorTick.TickGroup = TG_PostUpdateWork;
    Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("MeasureCamera"));
    RootComponent = Camera;
    Camera->FieldOfView = 75.0f;
}

void AIbnProbe::BeginPlay()
{
    Super::BeginPlay();
    Samples.SetNumUninitialized(MaxSamples);
    Scratch.Reserve(MaxSamples);
    Stats.Reserve(MaxSegments);
    WarmupOverride = OptionalPositiveArgument(TEXT("Warmup="));
    DurationOverride = OptionalPositiveArgument(TEXT("Duration="));
    if (!FParse::Value(FCommandLine::Get(), TEXT("ReportDir="), ReportDirectory) || ReportDirectory.IsEmpty())
    {
        UE_LOG(LogIbn, Fatal, TEXT("-ReportDir est obligatoire en mode mesure."));
        return;
    }
    if (!FParse::Value(FCommandLine::Get(), TEXT("Level="), LevelId) || LevelId.IsEmpty())
    {
        UE_LOG(LogIbn, Fatal, TEXT("-Level est obligatoire en mode mesure."));
        return;
    }
    FString Error;
    const FString DataDir = FPaths::Combine(FPaths::ProjectContentDir(), TEXT("Data"));
    if (!FIbnMeasureScenario::Load(FPaths::Combine(DataDir, TEXT("mesures"), LevelId + TEXT(".json")), LevelId, Scenario, Error)
        || !LoadBudget(FPaths::Combine(DataDir, TEXT("budgets"), LevelId + TEXT(".json")), Error))
    {
        UE_LOG(LogIbn, Fatal, TEXT("%s"), *Error);
        return;
    }
    if (SegmentCount() > MaxSegments)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Scénario trop long : %d étapes pour %d au plus."), SegmentCount(), MaxSegments);
        return;
    }

    UGameUserSettings* Settings = GEngine != nullptr ? GEngine->GetGameUserSettings() : nullptr;
    if (Settings == nullptr)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Réglages utilisateur indisponibles : mode d'affichage de mesure inapplicable."));
        return;
    }
    // Plein écran sans bordure à la taille native : le plein écran exclusif est rendu à Windows à chaque perte
    // de focus (constaté sur la machine Arc). Le pipeline démarre le jeu en -windowed pour lire le vrai bureau.
    const FIntPoint Desktop = Settings->GetDesktopResolution();
    if (Desktop.Y < 720)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Bureau trop petit pour la mesure : %dx%d."), Desktop.X, Desktop.Y);
        return;
    }
    Settings->SetScreenResolution(Desktop);
    Settings->SetFullscreenMode(EWindowMode::WindowedFullscreen);
    Settings->ApplyResolutionSettings(false);
    // Protocole de mesure : 1080 lignes rendues quelle que soit la définition de l'écran, puis mise à l'échelle temporelle.
    ScreenPercentage = FMath::Clamp(108000.0f / static_cast<float>(Desktop.Y), 25.0f, 100.0f);
    IConsoleVariable* ScreenPercentageVariable = IConsoleManager::Get().FindConsoleVariable(TEXT("r.ScreenPercentage"));
    if (ScreenPercentageVariable == nullptr)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Variable r.ScreenPercentage introuvable."));
        return;
    }
    ScreenPercentageVariable->Set(ScreenPercentage, ECVF_SetByCode);

    if (APlayerController* Controller = GetWorld()->GetFirstPlayerController())
    {
        Controller->SetViewTarget(this);
    }
    bGpuMemoryValid = GpuMemory().IsAvailable();
    StreamingStartedAt = FPlatformTime::Seconds();
    LastFrameAt = StreamingStartedAt;
    Phase = EPhase::WaitStreaming;
    UE_LOG(LogIbn, Display, TEXT("Mesure %s : %d point(s) de vue%s."), *LevelId, Scenario.Viewpoints.Num(), Scenario.bHasRoute ? TEXT(" et un parcours") : TEXT(""));
}

bool AIbnProbe::LoadBudget(const FString& Path, FString& OutError)
{
    FString Source;
    TSharedPtr<FJsonObject> Json;
    if (!FFileHelper::LoadFileToString(Source, *Path) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Source), Json) || !Json.IsValid())
    {
        OutError = FString::Printf(TEXT("Budget absent ou JSON invalide : %s"), *Path);
        return false;
    }
    FString BudgetLevel;
    if (!Json->TryGetNumberField(TEXT("schema_version"), Budget.Schema) || (Budget.Schema != 1 && Budget.Schema != 2)
        || !Json->TryGetStringField(TEXT("level"), BudgetLevel) || BudgetLevel != LevelId
        || !Json->TryGetNumberField(TEXT("frame_p99_ms"), Budget.FrameP99) || Budget.FrameP99 <= 0.0
        || !Json->TryGetNumberField(TEXT("frame_max_ms"), Budget.FrameMax) || Budget.FrameMax <= 0.0
        || !Json->TryGetNumberField(TEXT("collision_misses"), Budget.CollisionMisses) || Budget.CollisionMisses < 0)
    {
        OutError = FString::Printf(TEXT("Budget incomplet ou incohérent : %s"), *Path);
        return false;
    }
    if (Budget.Schema == 2
        && (!Json->TryGetNumberField(TEXT("gpu_p99_ms"), Budget.GpuP99) || Budget.GpuP99 <= 0.0 || !Json->TryGetNumberField(TEXT("draw_calls_p99"), Budget.DrawCalls)
            || Budget.DrawCalls <= 0.0 || !Json->TryGetNumberField(TEXT("primitives_p99"), Budget.Primitives) || Budget.Primitives <= 0.0
            || !Json->TryGetNumberField(TEXT("ram_peak_mib"), Budget.RamMiB) || Budget.RamMiB <= 0.0
            || !Json->TryGetNumberField(TEXT("gpu_memory_peak_mib"), Budget.GpuMemoryMiB) || Budget.GpuMemoryMiB <= 0.0))
    {
        OutError = FString::Printf(TEXT("Budget de schéma 2 incomplet (gpu_p99_ms, draw_calls_p99, primitives_p99, ram_peak_mib, gpu_memory_peak_mib) : %s"), *Path);
        return false;
    }
    return true;
}

bool AIbnProbe::TraceGround(double XM, double YM, double& OutZCm) const
{
    FHitResult Hit;
    const FVector Top(XM * 100.0, YM * 100.0, 300000.0);
    const FVector Bottom(XM * 100.0, YM * 100.0, -100000.0);
    if (!GetWorld()->LineTraceSingleByChannel(Hit, Top, Bottom, ECC_Visibility))
    {
        return false;
    }
    OutZCm = Hit.ImpactPoint.Z;
    return true;
}

void AIbnProbe::PlaceViewpoint(const FIbnViewpoint& View)
{
    double Ground = 0.0, TargetGround = 0.0;
    if (!TraceGround(View.PositionM.X, View.PositionM.Y, Ground) || !TraceGround(View.TargetM.X, View.TargetM.Y, TargetGround))
    {
        UE_LOG(LogIbn, Fatal, TEXT("Point de vue %s hors du terrain : aucun sol sous la position ou la cible."), *View.Id);
        return;
    }
    const FVector Position(View.PositionM.X * 100.0, View.PositionM.Y * 100.0, Ground + View.HeightAboveGroundM * 100.0);
    const FVector Target(View.TargetM.X * 100.0, View.TargetM.Y * 100.0, TargetGround + View.TargetHeightAboveGroundM * 100.0);
    SetActorLocationAndRotation(Position, FRotationMatrix::MakeFromX(Target - Position).Rotator());
}

void AIbnProbe::BeginSegment()
{
    PhaseStartedAt = FPlatformTime::Seconds();
    Phase = EPhase::Warmup;
    NextCollisionAt = 0.0;
    if (!IsRouteSegment())
    {
        PlaceViewpoint(Scenario.Viewpoints[Segment]);
        return;
    }
    RouteDistance = 0.0;
    RouteMeasuredDistance = 0.0;
    RouteHint = 0;
    double Ground = 0.0;
    const FVector2D Start = Scenario.Route.PointsM[0];
    if (!TraceGround(Start.X, Start.Y, Ground))
    {
        UE_LOG(LogIbn, Fatal, TEXT("Début du parcours hors du terrain."));
        return;
    }
    CameraZ = Ground + Scenario.Route.HeightAboveGroundM * 100.0;
    UpdateRouteCamera(0.0f);
}

void AIbnProbe::UpdateRouteCamera(float DeltaSeconds)
{
    const FIbnRoute& Route = Scenario.Route;
    RouteDistance = FMath::Min(RouteDistance + Route.SpeedMps * DeltaSeconds, Route.CumulativeM.Last());
    FVector2D Direction;
    const FVector2D Point = Scenario.RoutePoint(RouteDistance, RouteHint, Direction);
    double Ground = 0.0;
    if (!TraceGround(Point.X, Point.Y, Ground))
    {
        ++CollisionMisses;
        Ground = CameraZ - Route.HeightAboveGroundM * 100.0;
    }
    ++CollisionChecks;
    // Hauteur lissée (constante de temps 0,6 s) mais jamais à moins de 2 m du sol.
    const double Desired = Ground + Route.HeightAboveGroundM * 100.0;
    const double Blend = DeltaSeconds > 0.0f ? 1.0 - FMath::Exp(-DeltaSeconds / 0.6) : 1.0;
    CameraZ = FMath::Max(Ground + 200.0, FMath::Lerp(CameraZ, Desired, Blend));
    const double Yaw = FMath::RadiansToDegrees(FMath::Atan2(Direction.Y, Direction.X));
    SetActorLocationAndRotation(FVector(Point.X * 100.0, Point.Y * 100.0, CameraZ), FRotator(Route.PitchDeg, Yaw, 0.0));
}

void AIbnProbe::SampleMemory()
{
    PeakRamBytes = FMath::Max(PeakRamBytes, FPlatformMemory::GetStats().UsedPhysical);
    uint64 GpuBytes = 0;
    if (GpuMemory().Query(GpuBytes))
    {
        PeakGpuMemoryBytes = FMath::Max(PeakGpuMemoryBytes, GpuBytes);
    }
    else
    {
        bGpuMemoryValid = false;
    }
}

void AIbnProbe::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    const double Now = FPlatformTime::Seconds();
    const double FrameMs = (Now - LastFrameAt) * 1000.0;
    LastFrameAt = Now;
    const double Elapsed = Now - PhaseStartedAt;

    switch (Phase)
    {
    case EPhase::WaitStreaming:
    {
        UWorldPartitionSubsystem* Partition = GetWorld()->GetSubsystem<UWorldPartitionSubsystem>();
        if (Partition == nullptr || Partition->IsAllStreamingCompleted())
        {
            Segment = 0;
            BeginSegment();
        }
        else if (Now - StreamingStartedAt > StreamingTimeoutSeconds)
        {
            UE_LOG(LogIbn, Fatal, TEXT("Chargement du niveau non terminé après %.0f s."), StreamingTimeoutSeconds);
        }
        return;
    }
    case EPhase::Warmup:
    {
        if (IsRouteSegment())
        {
            UpdateRouteCamera(DeltaSeconds);
        }
        const double Warmup = IsRouteSegment() ? Scenario.Route.WarmupSeconds
            : (WarmupOverride > 0.0 ? WarmupOverride : Scenario.Viewpoints[Segment].WarmupSeconds);
        if (Elapsed >= Warmup)
        {
            Phase = EPhase::Measure;
            PhaseStartedAt = Now;
            SegmentStart = SampleCount;
            NextCollisionAt = 0.0;
            NextMemoryAt = 0.0;
        }
        return;
    }
    case EPhase::Measure:
    {
        if (SampleCount >= MaxSamples)
        {
            UE_LOG(LogIbn, Fatal, TEXT("Tampon de mesure saturé : %d images."), MaxSamples);
            return;
        }
        const bool bRoute = IsRouteSegment();
        if (bRoute)
        {
            const double Before = RouteDistance;
            UpdateRouteCamera(DeltaSeconds);
            RouteMeasuredDistance += RouteDistance - Before;
        }
        else if (Elapsed >= NextCollisionAt)
        {
            double Ground = 0.0;
            ++CollisionChecks;
            if (!TraceGround(GetActorLocation().X / 100.0, GetActorLocation().Y / 100.0, Ground))
            {
                ++CollisionMisses;
            }
            NextCollisionAt += 1.0;
        }
        if (Elapsed >= NextMemoryAt)
        {
            SampleMemory();
            NextMemoryAt += 1.0;
        }
        FIbnFrameSample& Sample = Samples[SampleCount++];
        Sample.FrameMs = static_cast<float>(FrameMs);
        Sample.GameMs = static_cast<float>(FPlatformTime::ToMilliseconds64(GGameThreadTime));
        Sample.RenderMs = static_cast<float>(FPlatformTime::ToMilliseconds64(GRenderThreadTime));
        Sample.GpuMs = static_cast<float>(FPlatformTime::ToMilliseconds64(RHIGetGPUFrameCycles(0)));
        Sample.DrawCalls = GNumDrawCallsRHI[0];
        Sample.Primitives = GNumPrimitivesDrawnRHI[0];
        const FViewport* Viewport = GEngine->GameViewport != nullptr ? GEngine->GameViewport->Viewport : nullptr;
        const FIntPoint ViewportSize = Viewport != nullptr ? Viewport->GetSizeXY() : FIntPoint::ZeroValue;
        if (OutputResolution == FIntPoint::ZeroValue)
        {
            // Taille de référence : celle de la première image mesurée, après le préchauffage.
            OutputResolution = ViewportSize;
        }
        if (ViewportSize == FIntPoint::ZeroValue || ViewportSize != OutputResolution)
        {
            ++DisplayModeLostFrames;
        }
        const double Duration = bRoute ? Scenario.Route.MaxDurationSeconds
            : (DurationOverride > 0.0 ? DurationOverride : Scenario.Viewpoints[Segment].DurationSeconds);
        const bool bRouteDone = bRoute && RouteDistance >= Scenario.Route.CumulativeM.Last();
        if (Elapsed >= Duration || bRouteDone)
        {
            EndSegment();
        }
        return;
    }
    case EPhase::Shot:
    {
        if (!FScreenshotRequest::IsScreenshotRequested() && ++ShotFrames >= 3)
        {
            ++Segment;
            if (Segment < SegmentCount())
            {
                BeginSegment();
            }
            else
            {
                Finish();
                Phase = EPhase::Flush;
                PhaseStartedAt = Now;
            }
        }
        return;
    }
    case EPhase::Flush:
    {
        bool bAllWritten = true;
        for (const FIbnSegmentStats& S : Stats)
        {
            bAllWritten &= IFileManager::Get().FileExists(*FPaths::Combine(ReportDirectory, S.Capture));
        }
        if (bAllWritten)
        {
            FPlatformMisc::RequestExitWithStatus(false, 0);
        }
        else if (Elapsed > FlushTimeoutSeconds)
        {
            UE_LOG(LogIbn, Fatal, TEXT("Captures non écrites après %.0f s."), FlushTimeoutSeconds);
        }
        return;
    }
    }
}

void AIbnProbe::EndSegment()
{
    const int32 Count = SampleCount - SegmentStart;
    if (Count <= 0)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Aucune image mesurée pour l'étape %d."), Segment);
        return;
    }
    auto P99Of = [this, Count](auto Accessor) -> double
    {
        Scratch.Reset();
        for (int32 Index = SegmentStart; Index < SampleCount; ++Index)
        {
            Scratch.Add(Accessor(Samples[Index]));
        }
        Scratch.Sort();
        return Scratch[FMath::Clamp(FMath::CeilToInt32(0.99 * Count) - 1, 0, Count - 1)];
    };
    FIbnSegmentStats& S = Stats.AddDefaulted_GetRef();
    S.Id = IsRouteSegment() ? FString(TEXT("parcours")) : Scenario.Viewpoints[Segment].Id;
    S.Frames = Count;
    S.FrameP99 = P99Of([](const FIbnFrameSample& V) { return static_cast<double>(V.FrameMs); });
    S.GameP99 = P99Of([](const FIbnFrameSample& V) { return static_cast<double>(V.GameMs); });
    S.RenderP99 = P99Of([](const FIbnFrameSample& V) { return static_cast<double>(V.RenderMs); });
    S.GpuP99 = P99Of([](const FIbnFrameSample& V) { return static_cast<double>(V.GpuMs); });
    S.DrawCallsP99 = P99Of([](const FIbnFrameSample& V) { return static_cast<double>(V.DrawCalls); });
    S.PrimitivesP99 = P99Of([](const FIbnFrameSample& V) { return static_cast<double>(V.Primitives); });
    for (int32 Index = SegmentStart; Index < SampleCount; ++Index)
    {
        S.FrameMax = FMath::Max(S.FrameMax, static_cast<double>(Samples[Index].FrameMs));
    }
    S.DistanceM = IsRouteSegment() ? RouteMeasuredDistance : 0.0;
    S.Capture = FString::Printf(TEXT("capture_%s.png"), *S.Id);
    FScreenshotRequest::RequestScreenshot(FPaths::Combine(ReportDirectory, S.Capture), false, false);
    UE_LOG(LogIbn, Display, TEXT("Étape %s : %d images, p99 %.2f ms, max %.2f ms, GPU p99 %.2f ms."), *S.Id, S.Frames, S.FrameP99, S.FrameMax, S.GpuP99);
    ShotFrames = 0;
    Phase = EPhase::Shot;
}

void AIbnProbe::Finish()
{
    FIbnSegmentStats Worst;
    for (const FIbnSegmentStats& S : Stats)
    {
        Worst.Frames += S.Frames;
        Worst.FrameP99 = FMath::Max(Worst.FrameP99, S.FrameP99);
        Worst.FrameMax = FMath::Max(Worst.FrameMax, S.FrameMax);
        Worst.GameP99 = FMath::Max(Worst.GameP99, S.GameP99);
        Worst.RenderP99 = FMath::Max(Worst.RenderP99, S.RenderP99);
        Worst.GpuP99 = FMath::Max(Worst.GpuP99, S.GpuP99);
        Worst.DrawCallsP99 = FMath::Max(Worst.DrawCallsP99, S.DrawCallsP99);
        Worst.PrimitivesP99 = FMath::Max(Worst.PrimitivesP99, S.PrimitivesP99);
    }
    double MinGpu = TNumericLimits<double>::Max();
    for (const FIbnSegmentStats& S : Stats)
    {
        MinGpu = FMath::Min(MinGpu, S.GpuP99);
    }
    const bool bGpuTimeValid = MinGpu > 0.0;
    const double RamMiB = static_cast<double>(PeakRamBytes) / MiB;
    const double GpuMemoryMiB = bGpuMemoryValid ? static_cast<double>(PeakGpuMemoryBytes) / MiB : -1.0;
    const bool bRouteLongEnough = !Scenario.bHasRoute || RouteMeasuredDistance >= Scenario.Route.MinDistanceM;
    const bool bMeasurementValid = bGpuTimeValid && DisplayModeLostFrames == 0 && bRouteLongEnough;

    TSharedRef<FJsonObject> Checks = MakeShared<FJsonObject>();
    bool bWithin = bMeasurementValid && CollisionMisses <= Budget.CollisionMisses;
    auto Check = [&Checks, &bWithin](const TCHAR* Name, double Value, double Limit)
    {
        const bool bOk = Value <= Limit;
        TSharedRef<FJsonObject> Item = MakeShared<FJsonObject>();
        Item->SetNumberField(TEXT("valeur"), Value);
        Item->SetNumberField(TEXT("limite"), Limit);
        Item->SetBoolField(TEXT("respecte"), bOk);
        Checks->SetObjectField(Name, Item);
        bWithin &= bOk;
    };
    Check(TEXT("frame_p99_ms"), Worst.FrameP99, Budget.FrameP99);
    Check(TEXT("frame_max_ms"), Worst.FrameMax, Budget.FrameMax);
    Check(TEXT("collision_misses"), CollisionMisses, Budget.CollisionMisses);
    if (Budget.Schema == 2)
    {
        Check(TEXT("gpu_p99_ms"), Worst.GpuP99, Budget.GpuP99);
        Check(TEXT("draw_calls_p99"), Worst.DrawCallsP99, Budget.DrawCalls);
        Check(TEXT("primitives_p99"), Worst.PrimitivesP99, Budget.Primitives);
        Check(TEXT("ram_peak_mib"), RamMiB, Budget.RamMiB);
        if (bGpuMemoryValid)
        {
            Check(TEXT("gpu_memory_peak_mib"), GpuMemoryMiB, Budget.GpuMemoryMiB);
        }
    }

    const FIntPoint Rendered(FMath::RoundToInt(OutputResolution.X * ScreenPercentage / 100.0f), FMath::RoundToInt(OutputResolution.Y * ScreenPercentage / 100.0f));
    TSharedRef<FJsonObject> Report = MakeShared<FJsonObject>();
    Report->SetNumberField(TEXT("schema_version"), 2);
    Report->SetStringField(TEXT("level"), LevelId);
    Report->SetStringField(TEXT("engine_version"), FEngineVersion::Current().ToString());
    Report->SetStringField(TEXT("cpu"), FPlatformMisc::GetCPUBrand());
    Report->SetStringField(TEXT("gpu"), GRHIGlobals.GpuInfo.AdapterName);
    Report->SetStringField(TEXT("rhi"), GDynamicRHI != nullptr ? GDynamicRHI->GetName() : TEXT("unknown"));
    Report->SetStringField(TEXT("output_resolution"), FString::Printf(TEXT("%dx%d"), OutputResolution.X, OutputResolution.Y));
    Report->SetNumberField(TEXT("screen_percentage"), ScreenPercentage);
    Report->SetStringField(TEXT("render_resolution"), FString::Printf(TEXT("%dx%d"), Rendered.X, Rendered.Y));
    Report->SetNumberField(TEXT("frame_count"), Worst.Frames);
    Report->SetNumberField(TEXT("frame_p99_ms"), Worst.FrameP99);
    Report->SetNumberField(TEXT("frame_max_ms"), Worst.FrameMax);
    Report->SetNumberField(TEXT("game_thread_p99_ms"), Worst.GameP99);
    Report->SetNumberField(TEXT("render_thread_p99_ms"), Worst.RenderP99);
    Report->SetNumberField(TEXT("gpu_p99_ms"), Worst.GpuP99);
    Report->SetBoolField(TEXT("gpu_time_valid"), bGpuTimeValid);
    Report->SetNumberField(TEXT("draw_calls_p99"), Worst.DrawCallsP99);
    Report->SetNumberField(TEXT("primitives_p99"), Worst.PrimitivesP99);
    Report->SetNumberField(TEXT("ram_peak_mib"), RamMiB);
    Report->SetNumberField(TEXT("gpu_memory_peak_mib"), GpuMemoryMiB);
    Report->SetBoolField(TEXT("gpu_memory_available"), bGpuMemoryValid);
    Report->SetNumberField(TEXT("display_mode_lost_frames"), DisplayModeLostFrames);
    Report->SetNumberField(TEXT("collision_checks"), CollisionChecks);
    Report->SetNumberField(TEXT("collision_misses"), CollisionMisses);
    Report->SetNumberField(TEXT("route_distance_m"), RouteMeasuredDistance);
    Report->SetBoolField(TEXT("route_long_enough"), bRouteLongEnough);
    Report->SetBoolField(TEXT("measurement_valid"), bMeasurementValid);
    TArray<TSharedPtr<FJsonValue>> SegmentValues;
    TArray<TSharedPtr<FJsonValue>> Captures;
    for (const FIbnSegmentStats& S : Stats)
    {
        SegmentValues.Add(MakeShared<FJsonValueObject>(SegmentJson(S)));
        Captures.Add(MakeShared<FJsonValueString>(S.Capture));
    }
    Report->SetArrayField(TEXT("segments"), SegmentValues);
    Report->SetArrayField(TEXT("captures"), Captures);
    Report->SetObjectField(TEXT("budget_checks"), Checks);
    Report->SetBoolField(TEXT("diagnostic_within_reference"), bWithin);
    FString Json;
    FJsonSerializer::Serialize(Report, TJsonWriterFactory<>::Create(&Json));
    IFileManager::Get().MakeDirectory(*ReportDirectory, true);
    const FString ReportPath = FPaths::Combine(ReportDirectory, TEXT("rapport.json"));
    if (!FFileHelper::SaveStringToFile(Json, *ReportPath, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM))
    {
        UE_LOG(LogIbn, Fatal, TEXT("Écriture du rapport impossible : %s"), *ReportPath);
        return;
    }
    UE_LOG(LogIbn, Display, TEXT("Diagnostic rendu %dx%d : p99 %.2f ms ; max %.2f ms ; collisions manquées %d ; repères %s."), Rendered.X, Rendered.Y, Worst.FrameP99,
        Worst.FrameMax, CollisionMisses, bWithin ? TEXT("tenus") : TEXT("dépassés"));
}
