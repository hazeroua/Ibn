#include "IbnProbe.h"

#include "DynamicRHI.h"
#include "Camera/CameraComponent.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "GameFramework/GameUserSettings.h"
#include "GameFramework/PlayerController.h"
#include "EngineGlobals.h"
#include "HAL/IConsoleManager.h"
#include "HAL/PlatformMemory.h"
#include "HighResScreenshot.h"
#include "IbnLog.h"
#include "Misc/CommandLine.h"
#include "Misc/EngineVersion.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "RHI.h"
#include "RHIGlobals.h"
#include "UnrealClient.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"

namespace
{
double RequiredPositiveArgument(const TCHAR* Name, const double DefaultValue)
{
    FString Value;
    if (!FParse::Value(FCommandLine::Get(), Name, Value)) { return DefaultValue; }
    double Number = 0.0;
    if (!LexTryParseString(Number, *Value) || Number <= 0.0 || Number > 60.0)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Argument numérique invalide %s%s (plage 0 à 60 s)."), Name, *Value);
    }
    return Number;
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
    WarmupSeconds = RequiredPositiveArgument(TEXT("Warmup="), 5.0);
    DurationSeconds = RequiredPositiveArgument(TEXT("Duration="), 30.0);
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
    UGameUserSettings* Settings = GEngine != nullptr ? GEngine->GetGameUserSettings() : nullptr;
    if (Settings == nullptr)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Réglages utilisateur indisponibles : mode d'affichage de mesure inapplicable."));
        return;
    }
    // Plein écran sans bordure à la taille native : le plein écran exclusif est rendu à Windows à chaque perte
    // de focus (constaté sur la machine Arc), ce qui fausse les images mesurées.
    // Le pipeline démarre le jeu en -windowed : la résolution du bureau lue ici n'est pas celle d'un ancien plein écran exclusif.
    const FIntPoint Desktop = Settings->GetDesktopResolution();
    if (Desktop.Y < 720)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Bureau trop petit pour la mesure : %dx%d."), Desktop.X, Desktop.Y);
        return;
    }
    Settings->SetScreenResolution(Desktop);
    Settings->SetFullscreenMode(EWindowMode::WindowedFullscreen);
    Settings->ApplyResolutionSettings(false);
    // Protocole de mesure : 1080 lignes rendues quelle que soit la définition de l'écran, puis mise à l'échelle par TSR.
    ScreenPercentage = FMath::Clamp(108000.0f / static_cast<float>(Desktop.Y), 25.0f, 100.0f);
    IConsoleVariable* ScreenPercentageVariable = IConsoleManager::Get().FindConsoleVariable(TEXT("r.ScreenPercentage"));
    if (ScreenPercentageVariable == nullptr)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Variable r.ScreenPercentage introuvable."));
        return;
    }
    ScreenPercentageVariable->Set(ScreenPercentage, ECVF_SetByCode);
    StartedAt = FPlatformTime::Seconds();
    LastFrameAt = StartedAt;
    NextCollisionAt = WarmupSeconds;
    if (APlayerController* Controller = GetWorld()->GetFirstPlayerController())
    {
        Controller->SetViewTarget(this);
    }
    UE_LOG(LogIbn, Display, TEXT("Mesure %s : %.1f s de préchauffage et %.1f s d'échantillonnage."), *LevelId, WarmupSeconds, DurationSeconds);
}

void AIbnProbe::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    const double Now = FPlatformTime::Seconds();
    const double Elapsed = Now - StartedAt;
    if (Elapsed >= WarmupSeconds && Elapsed < WarmupSeconds + DurationSeconds)
    {
        if (SampleCount >= MaxSamples)
        {
            UE_LOG(LogIbn, Fatal, TEXT("Tampon de mesure saturé : %d images."), MaxSamples);
            return;
        }
        FIbnFrameSample& Sample = Samples[SampleCount++];
        Sample.FrameMs = static_cast<float>((Now - LastFrameAt) * 1000.0);
        Sample.GameMs = static_cast<float>(FPlatformTime::ToMilliseconds64(GGameThreadTime));
        Sample.RenderMs = static_cast<float>(FPlatformTime::ToMilliseconds64(GRenderThreadTime));
        Sample.GpuMs = static_cast<float>(FPlatformTime::ToMilliseconds64(RHIGetGPUFrameCycles(0)));
        Sample.DrawCalls = GNumDrawCallsRHI[0];
        Sample.Primitives = GNumPrimitivesDrawnRHI[0];
        // Images rendues hors du mode prévu (changement de taille ou de mode) : elles ne mesurent plus la même chose.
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
        if (Elapsed >= NextCollisionAt)
        {
            FHitResult Hit;
            if (!GetWorld()->LineTraceSingleByChannel(Hit, FVector(0, 0, 500), FVector(0, 0, -1000), ECC_Visibility))
            {
                ++CollisionMisses;
            }
            NextCollisionAt += 1.0;
            PeakRamBytes = FMath::Max(PeakRamBytes, FPlatformMemory::GetStats().UsedPhysical);
            FTextureMemoryStats TextureStats;
            if (GDynamicRHI != nullptr) { GDynamicRHI->RHIGetTextureMemoryStats(TextureStats); }
            PeakTextureBytes = FMath::Max(PeakTextureBytes, TextureStats.StreamingMemorySize + TextureStats.NonStreamingMemorySize);
        }
    }
    else if (Elapsed >= WarmupSeconds + DurationSeconds)
    {
        if (!bScreenshotRequested)
        {
            Finish();
            bScreenshotRequested = true;
        }
        else
        {
            // Le code de sortie ne porte que le résultat fonctionnel ; le diagnostic de performance est dans rapport.json.
            FPlatformMisc::RequestExitWithStatus(false, 0);
        }
    }
    LastFrameAt = Now;
}

void AIbnProbe::Finish()
{
    if (SampleCount == 0)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Aucune image mesurée."));
        return;
    }
    auto P99Of = [this](auto Accessor) -> double
    {
        TArray<double> Values;
        Values.Reserve(SampleCount);
        for (int32 Index = 0; Index < SampleCount; ++Index) { Values.Add(Accessor(Samples[Index])); }
        Values.Sort();
        return Values[FMath::Clamp(FMath::CeilToInt(0.99 * SampleCount) - 1, 0, SampleCount - 1)];
    };
    const double P99 = P99Of([](const FIbnFrameSample& Sample) { return Sample.FrameMs; });
    const double GameP99 = P99Of([](const FIbnFrameSample& Sample) { return Sample.GameMs; });
    const double RenderP99 = P99Of([](const FIbnFrameSample& Sample) { return Sample.RenderMs; });
    const double GpuP99 = P99Of([](const FIbnFrameSample& Sample) { return Sample.GpuMs; });
    const double DrawCallsP99 = P99Of([](const FIbnFrameSample& Sample) { return Sample.DrawCalls; });
    const double PrimitivesP99 = P99Of([](const FIbnFrameSample& Sample) { return Sample.Primitives; });
    double Maximum = 0.0;
    for (int32 Index = 0; Index < SampleCount; ++Index) { Maximum = FMath::Max(Maximum, static_cast<double>(Samples[Index].FrameMs)); }
    const FString BudgetPath = FPaths::Combine(FPaths::ProjectContentDir(), TEXT("Data/budgets"), LevelId + TEXT(".json"));
    FString BudgetSource;
    TSharedPtr<FJsonObject> Budget;
    if (!FFileHelper::LoadFileToString(BudgetSource, *BudgetPath) ||
        !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(BudgetSource), Budget) || !Budget.IsValid())
    {
        UE_LOG(LogIbn, Fatal, TEXT("Budget absent ou JSON invalide : %s"), *BudgetPath);
        return;
    }
    int32 Schema = 0;
    double P99Limit = 0.0;
    double MaximumLimit = 0.0;
    int32 CollisionLimit = 0;
    FString BudgetLevel;
    if (!Budget->TryGetNumberField(TEXT("schema_version"), Schema) || Schema != 1 ||
        !Budget->TryGetStringField(TEXT("level"), BudgetLevel) || BudgetLevel != LevelId ||
        !Budget->TryGetNumberField(TEXT("frame_p99_ms"), P99Limit) || P99Limit <= 0 ||
        !Budget->TryGetNumberField(TEXT("frame_max_ms"), MaximumLimit) || MaximumLimit <= 0 ||
        !Budget->TryGetNumberField(TEXT("collision_misses"), CollisionLimit) || CollisionLimit < 0)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Budget incomplet ou incohérent : %s"), *BudgetPath);
        return;
    }
    const bool bGpuTimeValid = GpuP99 > 0.0;
    const bool bMeasurementValid = bGpuTimeValid && DisplayModeLostFrames == 0;
    bPassed = P99 <= P99Limit && Maximum <= MaximumLimit && CollisionMisses <= CollisionLimit && bMeasurementValid;
    TSharedRef<FJsonObject> Report = MakeShared<FJsonObject>();
    Report->SetNumberField(TEXT("schema_version"), 1);
    Report->SetStringField(TEXT("level"), LevelId);
    Report->SetStringField(TEXT("engine_version"), FEngineVersion::Current().ToString());
    Report->SetStringField(TEXT("cpu"), FPlatformMisc::GetCPUBrand());
    Report->SetStringField(TEXT("gpu"), GRHIGlobals.GpuInfo.AdapterName);
    Report->SetStringField(TEXT("rhi"), GDynamicRHI != nullptr ? GDynamicRHI->GetName() : TEXT("unknown"));
    const FIntPoint Rendered(FMath::RoundToInt(OutputResolution.X * ScreenPercentage / 100.0f), FMath::RoundToInt(OutputResolution.Y * ScreenPercentage / 100.0f));
    Report->SetStringField(TEXT("output_resolution"), FString::Printf(TEXT("%dx%d"), OutputResolution.X, OutputResolution.Y));
    Report->SetNumberField(TEXT("screen_percentage"), ScreenPercentage);
    Report->SetStringField(TEXT("render_resolution"), FString::Printf(TEXT("%dx%d"), Rendered.X, Rendered.Y));
    Report->SetNumberField(TEXT("frame_count"), SampleCount);
    Report->SetNumberField(TEXT("frame_p99_ms"), P99);
    Report->SetNumberField(TEXT("frame_max_ms"), Maximum);
    Report->SetNumberField(TEXT("game_thread_p99_ms"), GameP99);
    Report->SetNumberField(TEXT("render_thread_p99_ms"), RenderP99);
    Report->SetNumberField(TEXT("gpu_p99_ms"), GpuP99);
    Report->SetBoolField(TEXT("gpu_time_valid"), bGpuTimeValid);
    Report->SetNumberField(TEXT("display_mode_lost_frames"), DisplayModeLostFrames);
    Report->SetBoolField(TEXT("measurement_valid"), bMeasurementValid);
    Report->SetNumberField(TEXT("draw_calls_p99"), DrawCallsP99);
    Report->SetNumberField(TEXT("primitives_p99"), PrimitivesP99);
    Report->SetNumberField(TEXT("ram_peak_bytes"), static_cast<double>(PeakRamBytes));
    Report->SetNumberField(TEXT("texture_memory_peak_bytes"), static_cast<double>(PeakTextureBytes));
    Report->SetNumberField(TEXT("collision_misses"), CollisionMisses);
    Report->SetNumberField(TEXT("warmup_seconds"), WarmupSeconds);
    Report->SetNumberField(TEXT("duration_seconds"), DurationSeconds);
    Report->SetBoolField(TEXT("diagnostic_within_reference"), bPassed);
    FString Json;
    FJsonSerializer::Serialize(Report, TJsonWriterFactory<>::Create(&Json));
    IFileManager::Get().MakeDirectory(*ReportDirectory, true);
    const FString ReportPath = FPaths::Combine(ReportDirectory, TEXT("rapport.json"));
    if (!FFileHelper::SaveStringToFile(Json, *ReportPath, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM))
    {
        UE_LOG(LogIbn, Fatal, TEXT("Écriture du rapport impossible : %s"), *ReportPath);
        return;
    }
    FScreenshotRequest::RequestScreenshot(FPaths::Combine(ReportDirectory, TEXT("capture.png")), false, false);
    UE_LOG(LogIbn, Display, TEXT("Diagnostic rendu %dx%d : p99 %.2f ms ; max %.2f ms ; collision %d ; repères %s."), Rendered.X, Rendered.Y, P99, Maximum, CollisionMisses, bPassed ? TEXT("tenus") : TEXT("dépassés"));
}
