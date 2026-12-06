#include "ValidationProbe.h"

#include "CollisionQueryParams.h"
#include "Dom/JsonObject.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "LandscapeComponent.h"
#include "LandscapeProxy.h"
#include "Materials/MaterialInterface.h"
#include "WorldPartition/WorldPartition.h"
#include "GameFramework/GameUserSettings.h"
#include "GameFramework/PlayerController.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMemory.h"
#include "HAL/PlatformMisc.h"
#include "HAL/PlatformTime.h"
#include "Misc/App.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "RHI.h"
#include "RHIStats.h"
#include "RenderCore.h"
#include "RenderingThread.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"
#include "UnrealClient.h"
#include "ValidationLog.h"
#include "ValidationLogCounter.h"
#include "ValidationPawn.h"

#if PLATFORM_WINDOWS
#include "Windows/AllowWindowsPlatformTypes.h"
#include <dxgi1_4.h>
#include "Windows/HideWindowsPlatformTypes.h"
#endif

namespace
{
#if PLATFORM_WINDOWS
	/** Adaptateur DXGI du rendu, ouvert une fois : lecture de la mémoire vidéo réellement utilisée par le processus. */
	IDXGIAdapter3* GValidationAdapter = nullptr;

	void OpenAdapter()
	{
		IDXGIFactory1* Factory = nullptr;
		if (FAILED(CreateDXGIFactory1(__uuidof(IDXGIFactory1), reinterpret_cast<void**>(&Factory))) || Factory == nullptr)
		{
			return;
		}
		IDXGIAdapter1* Candidate = nullptr;
		for (UINT Index = 0; Factory->EnumAdapters1(Index, &Candidate) != DXGI_ERROR_NOT_FOUND; ++Index)
		{
			DXGI_ADAPTER_DESC1 Desc;
			const bool bMatch = SUCCEEDED(Candidate->GetDesc1(&Desc)) && GRHIAdapterName.Equals(FString(Desc.Description), ESearchCase::IgnoreCase);
			if (bMatch || (Index == 0 && GValidationAdapter == nullptr))
			{
				IDXGIAdapter3* Adapter3 = nullptr;
				if (SUCCEEDED(Candidate->QueryInterface(__uuidof(IDXGIAdapter3), reinterpret_cast<void**>(&Adapter3))))
				{
					if (GValidationAdapter != nullptr)
					{
						GValidationAdapter->Release();
					}
					GValidationAdapter = Adapter3;
				}
			}
			Candidate->Release();
			Candidate = nullptr;
			if (bMatch)
			{
				break;
			}
		}
		Factory->Release();
	}

	void CloseAdapter()
	{
		if (GValidationAdapter != nullptr)
		{
			GValidationAdapter->Release();
			GValidationAdapter = nullptr;
		}
	}

	bool QueryVideoMemory(uint64& LocalUsage, uint64& LocalBudget, uint64& NonLocalUsage, uint64& NonLocalBudget)
	{
		if (GValidationAdapter == nullptr)
		{
			return false;
		}
		DXGI_QUERY_VIDEO_MEMORY_INFO Local{}, NonLocal{};
		if (FAILED(GValidationAdapter->QueryVideoMemoryInfo(0, DXGI_MEMORY_SEGMENT_GROUP_LOCAL, &Local))
			|| FAILED(GValidationAdapter->QueryVideoMemoryInfo(0, DXGI_MEMORY_SEGMENT_GROUP_NON_LOCAL, &NonLocal)))
		{
			return false;
		}
		LocalUsage = Local.CurrentUsage;
		LocalBudget = Local.Budget;
		NonLocalUsage = NonLocal.CurrentUsage;
		NonLocalBudget = NonLocal.Budget;
		return true;
	}
#else
	void OpenAdapter() {}
	void CloseAdapter() {}
	bool QueryVideoMemory(uint64&, uint64&, uint64&, uint64&) { return false; }
#endif

	FIntPoint ViewportSize()
	{
		if (GEngine != nullptr && GEngine->GameViewport != nullptr && GEngine->GameViewport->Viewport != nullptr)
		{
			return GEngine->GameViewport->Viewport->GetSizeXY();
		}
		return FIntPoint::ZeroValue;
	}

	double Round2(double Value) { return FMath::RoundToDouble(Value * 100.0) / 100.0; }
	double ToMiB(uint64 Bytes) { return Round2(static_cast<double>(Bytes) / (1024.0 * 1024.0)); }

	TSharedRef<FJsonObject> SeriesJson(const FValidationHistogram& H)
	{
		TSharedRef<FJsonObject> O = MakeShared<FJsonObject>();
		O->SetNumberField(TEXT("images"), static_cast<double>(H.Count));
		O->SetNumberField(TEXT("moyenne_ms"), Round2(H.Mean()));
		O->SetNumberField(TEXT("min_ms"), H.Count > 0 ? Round2(H.MinMs) : 0.0);
		O->SetNumberField(TEXT("p50_ms"), Round2(H.Percentile(0.50)));
		O->SetNumberField(TEXT("p95_ms"), Round2(H.Percentile(0.95)));
		O->SetNumberField(TEXT("p99_ms"), Round2(H.Percentile(0.99)));
		O->SetNumberField(TEXT("p999_ms"), Round2(H.Percentile(0.999)));
		O->SetNumberField(TEXT("max_ms"), Round2(H.MaxMs));
		return O;
	}
}

void FValidationHistogram::Init()
{
	Bins.SetNumZeroed(BinCount);
	Overflow = 0;
	Count = 0;
	SumMs = 0.0;
	MaxMs = 0.0;
	MinMs = TNumericLimits<double>::Max();
}

void FValidationHistogram::Add(double Ms)
{
	const int32 Bin = static_cast<int32>(Ms / BinMs);
	if (Bin >= 0 && Bin < BinCount)
	{
		++Bins[Bin];
	}
	else
	{
		++Overflow;
	}
	++Count;
	SumMs += Ms;
	MaxMs = FMath::Max(MaxMs, Ms);
	MinMs = FMath::Min(MinMs, Ms);
}

double FValidationHistogram::Percentile(double Fraction) const
{
	if (Count == 0)
	{
		return 0.0;
	}
	const uint64 Rank = static_cast<uint64>(FMath::CeilToDouble(Fraction * static_cast<double>(Count)));
	uint64 Seen = 0;
	for (int32 Index = 0; Index < BinCount; ++Index)
	{
		Seen += Bins[Index];
		if (Seen >= Rank)
		{
			// Borne haute de la case : valeur prudente (jamais sous-estimée de plus d'un pas).
			return FMath::Min((Index + 1) * BinMs, MaxMs);
		}
	}
	return MaxMs;
}

uint64 FValidationHistogram::CountAbove(double Ms) const
{
	uint64 Result = Overflow;
	const int32 First = FMath::Clamp(static_cast<int32>(Ms / BinMs), 0, BinCount);
	for (int32 Index = First; Index < BinCount; ++Index)
	{
		Result += Bins[Index];
	}
	return Result;
}

bool UValidationProbeSubsystem::ShouldCreateSubsystem(UObject* Outer) const
{
	const UWorld* World = Cast<UWorld>(Outer);
	return World != nullptr && World->IsGameWorld() && FParse::Param(FCommandLine::Get(), TEXT("ValidationMeasure"));
}

void UValidationProbeSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
	Super::Initialize(Collection);
	LogCounter = MakeUnique<FValidationLogCounter>();
	GLog->AddOutputDevice(LogCounter.Get());

	Frame.Init();
	GameThread.Init();
	RenderThread.Init();
	Gpu.Init();

	Settings = FValidationRunSettings::Load();
	if (!Settings.bValid)
	{
		UE_LOG(LogValidation, Error, TEXT("Configuration invalide : %s"), *Settings.Error);
		return;
	}
	if (!Settings.ApplyConsoleVariables())
	{
		Settings.bValid = false;
		return;
	}
	IFileManager::Get().MakeDirectory(*Settings.ReportDir, true);
	CapturePath = FPaths::Combine(Settings.ReportDir, TEXT("capture.png"));
	OpenAdapter();
	PhaseStart = FPlatformTime::Seconds();
	UE_LOG(LogValidation, Display, TEXT("Mesure : profil %s, %s, %d %%, préchauffage %.0f s, mesure %.0f s"), *Settings.ProfileId,
		*Settings.UpscalerId, Settings.ScreenPercentage, Settings.WarmupSeconds, Settings.DurationSeconds);
}

void UValidationProbeSubsystem::Deinitialize()
{
	if (LogCounter.IsValid())
	{
		GLog->RemoveOutputDevice(LogCounter.Get());
		LogCounter.Reset();
	}
	CloseAdapter();
	Super::Deinitialize();
}

TStatId UValidationProbeSubsystem::GetStatId() const
{
	RETURN_QUICK_DECLARE_CYCLE_STAT(UValidationProbeSubsystem, STATGROUP_Tickables);
}

void UValidationProbeSubsystem::Fail(const FString& Reason)
{
	UE_LOG(LogValidation, Error, TEXT("%s"), *Reason);
	WriteReportAndQuit(true, Reason);
}

void UValidationProbeSubsystem::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);
	if (Phase == EPhase::Done)
	{
		return;
	}
	if (!Settings.bValid)
	{
		Fail(FString::Printf(TEXT("Configuration invalide : %s"), *Settings.Error));
		return;
	}

	const double Now = FPlatformTime::Seconds();
	const double FrameMs = static_cast<double>(FApp::GetDeltaTime()) * 1000.0;

	switch (Phase)
	{
	case EPhase::WaitingForPawn:
	{
		const APlayerController* Controller = GetWorld()->GetFirstPlayerController();
		AValidationPawn* Found = Controller != nullptr ? Cast<AValidationPawn>(Controller->GetPawn()) : nullptr;
		if (Found != nullptr)
		{
			if (UGameUserSettings* UserSettings = GEngine != nullptr ? GEngine->GetGameUserSettings() : nullptr)
			{
				UserSettings->SetScreenResolution(Settings.OutputResolution);
				UserSettings->SetFullscreenMode(EWindowMode::Fullscreen);
				UserSettings->SetVSyncEnabled(false);
				UserSettings->ApplyResolutionSettings(false);
			}
			Pawn = Found;
			Found->ConfigurePath(Settings.CameraSpeedCmPerSecond, Settings.CameraRadiusCm, Settings.CameraHeightAboveGroundCm, Settings.CameraPitchDegrees);
			Found->SpawnParticles(Settings.ParticleSystemPath, Settings.ParticleEmitterCount, Settings.ParticleDistanceCm);
			Phase = EPhase::WaitingForGround;
			PhaseStart = Now;
		}
		else if (Now - PhaseStart > Settings.ReadyTimeoutSeconds)
		{
			Fail(TEXT("Aucune caméra de validation n'a été créée."));
		}
		break;
	}
	case EPhase::WaitingForGround:
		if (Pawn.IsValid() && Pawn->HasGround() && ViewportSize() == Settings.OutputResolution)
		{
			Pawn->SetMoving(true);
			UE_LOG(LogValidation, Display, TEXT("Sol chargé après %.1f s : préchauffage."), Now - PhaseStart);
			Phase = EPhase::Warmup;
			PhaseStart = Now;
		}
		else if (Now - PhaseStart > Settings.ReadyTimeoutSeconds)
		{
			Fail(FString::Printf(TEXT("Sol non chargé ou résolution de sortie non atteinte (%dx%d au lieu de %dx%d)."), ViewportSize().X, ViewportSize().Y,
				Settings.OutputResolution.X, Settings.OutputResolution.Y));
		}
		break;
	case EPhase::Warmup:
		if (FrameMs > Settings.BudgetSingleFrameMs)
		{
			++WarmupHitches;
		}
		if (Now - PhaseStart >= Settings.WarmupSeconds)
		{
			Phase = EPhase::Measuring;
			MeasureStart = Now;
			NextSecond = Now + 1.0;
			TravelAtMeasureStart = Pawn.IsValid() ? Pawn->GetTravelledCm() : 0.0;
			CaptureWorldDiagnostic();
			UE_LOG(LogValidation, Display, TEXT("Début de la mesure."));
		}
		break;
	case EPhase::Measuring:
		SampleFrame(FrameMs);
		if (Now >= NextSecond)
		{
			NextSecond += 1.0;
			SampleSecond();
			CheckCollision();
		}
		if (Now - MeasureStart >= Settings.DurationSeconds)
		{
			MeasuredSeconds = Now - MeasureStart;
			FScreenshotRequest::RequestScreenshot(CapturePath, false, false);
			CaptureFramesLeft = 120;
			Phase = EPhase::Capturing;
		}
		break;
	case EPhase::Capturing:
		if (--CaptureFramesLeft <= 0 || (CaptureFramesLeft < 115 && IFileManager::Get().FileExists(*CapturePath)))
		{
			WriteReportAndQuit(false, FString());
		}
		break;
	case EPhase::Done:
		break;
	}
}

void UValidationProbeSubsystem::SampleFrame(double FrameMs)
{
	Frame.Add(FrameMs);
	GameThread.Add(FPlatformTime::ToMilliseconds(GGameThreadTime));
	RenderThread.Add(FPlatformTime::ToMilliseconds(GRenderThreadTime));
	const uint32 GpuCycles = RHIGetGPUFrameCycles(0);
	if (GpuCycles > 0)
	{
		Gpu.Add(FPlatformTime::ToMilliseconds(GpuCycles));
	}
	else
	{
		++GpuZeroFrames;
	}
	const int32 DrawCalls = GNumDrawCallsRHI[0];
	const int32 Primitives = GNumPrimitivesDrawnRHI[0];
	DrawCallsSum += DrawCalls;
	PrimitivesSum += Primitives;
	DrawCallsMax = FMath::Max(DrawCallsMax, DrawCalls);
	PrimitivesMax = FMath::Max(PrimitivesMax, Primitives);
	++RhiSamples;
}

void UValidationProbeSubsystem::SampleSecond()
{
	const FPlatformMemoryStats Stats = FPlatformMemory::GetStats();
	PeakUsedPhysical = FMath::Max<uint64>(PeakUsedPhysical, FMath::Max<uint64>(Stats.UsedPhysical, Stats.PeakUsedPhysical));
	uint64 Local = 0, LocalBudget = 0, NonLocal = 0, NonLocalBudget = 0;
	if (QueryVideoMemory(Local, LocalBudget, NonLocal, NonLocalBudget))
	{
		PeakVideoLocal = FMath::Max(PeakVideoLocal, Local);
		PeakVideoNonLocal = FMath::Max(PeakVideoNonLocal, NonLocal);
		VideoBudgetLocal = LocalBudget;
		VideoBudgetNonLocal = NonLocalBudget;
	}
}

void UValidationProbeSubsystem::CheckCollision()
{
	if (!Pawn.IsValid())
	{
		return;
	}
	++CollisionTests;
	const FVector Location = Pawn->GetActorLocation();
	FHitResult Hit;
	FCollisionQueryParams Params(SCENE_QUERY_STAT(ValidationCollision), false, Pawn.Get());
	const bool bHit = GetWorld()->LineTraceSingleByChannel(Hit, FVector(Location.X, Location.Y, Location.Z + 100000.0),
		FVector(Location.X, Location.Y, Location.Z - 200000.0), ECC_WorldStatic, Params);
	if (!bHit || Hit.ImpactPoint.Z > Location.Z)
	{
		++MissedCollisions;
		UE_LOG(LogValidation, Warning, TEXT("Collision manquée sous (%.0f, %.0f)"), Location.X, Location.Y);
	}
}

void UValidationProbeSubsystem::CaptureWorldDiagnostic()
{
	WorldDiagnostic = MakeShared<FJsonObject>();
	int32 Proxies = 0, Components = 0;
	double MinZ = TNumericLimits<double>::Max(), MaxZ = TNumericLimits<double>::Lowest();
	TSet<FString> Materials;
	for (TActorIterator<ALandscapeProxy> It(GetWorld()); It; ++It)
	{
		++Proxies;
		const UMaterialInterface* Material = It->GetLandscapeMaterial();
		Materials.Add(Material != nullptr ? Material->GetPathName() : FString(TEXT("aucun")));
		for (const ULandscapeComponent* Component : It->LandscapeComponents)
		{
			if (Component == nullptr)
			{
				continue;
			}
			++Components;
			const FBox Box = Component->Bounds.GetBox();
			MinZ = FMath::Min(MinZ, Box.Min.Z);
			MaxZ = FMath::Max(MaxZ, Box.Max.Z);
		}
	}
	WorldDiagnostic->SetNumberField(TEXT("proxies_landscape_charges"), Proxies);
	WorldDiagnostic->SetNumberField(TEXT("composants_landscape_charges"), Components);
	WorldDiagnostic->SetNumberField(TEXT("landscape_z_min_m"), Components > 0 ? Round2(MinZ / 100.0) : 0.0);
	WorldDiagnostic->SetNumberField(TEXT("landscape_z_max_m"), Components > 0 ? Round2(MaxZ / 100.0) : 0.0);
	WorldDiagnostic->SetStringField(TEXT("materiaux_landscape"), FString::Join(Materials.Array(), TEXT(", ")));
	const UWorldPartition* Partition = GetWorld()->GetWorldPartition();
	WorldDiagnostic->SetBoolField(TEXT("world_partition"), Partition != nullptr);
	if (Pawn.IsValid())
	{
		WorldDiagnostic->SetNumberField(TEXT("camera_z_m"), Round2(Pawn->GetActorLocation().Z / 100.0));
	}
	UE_LOG(LogValidation, Display, TEXT("Monde chargé : %d proxies, %d composants, Z %.1f à %.1f m, matériaux %s"), Proxies, Components,
		MinZ / 100.0, MaxZ / 100.0, *FString::Join(Materials.Array(), TEXT(", ")));
}

void UValidationProbeSubsystem::WriteReportAndQuit(bool bAborted, const FString& AbortReason)
{
	Phase = EPhase::Done;

	TSharedRef<FJsonObject> Root = MakeShared<FJsonObject>();
	Root->SetStringField(TEXT("profil"), Settings.ProfileId);
	Root->SetStringField(TEXT("mise_a_l_echelle"), Settings.UpscalerId);
	Root->SetNumberField(TEXT("resolution_interne_pourcent"), Settings.ScreenPercentage);
	Root->SetBoolField(TEXT("interrompu"), bAborted);
	Root->SetStringField(TEXT("raison_interruption"), AbortReason);

	TSharedRef<FJsonObject> Machine = MakeShared<FJsonObject>();
	Machine->SetStringField(TEXT("gpu"), GRHIAdapterName);
	Machine->SetNumberField(TEXT("gpu_fabricant_id"), static_cast<double>(GRHIVendorId));
	Machine->SetStringField(TEXT("pilote"), GRHIAdapterUserDriverVersion);
	Machine->SetStringField(TEXT("rhi"), GDynamicRHI != nullptr ? FString(GDynamicRHI->GetName()) : FString(TEXT("aucun")));
	Machine->SetStringField(TEXT("cpu"), FPlatformMisc::GetCPUBrand().TrimStartAndEnd());
	Machine->SetNumberField(TEXT("ram_totale_mio"), ToMiB(FPlatformMemory::GetConstants().TotalPhysical));
	const FIntPoint OutputSize = ViewportSize();
	Machine->SetStringField(TEXT("resolution_sortie"), FString::Printf(TEXT("%dx%d"), OutputSize.X, OutputSize.Y));
	Root->SetObjectField(TEXT("machine"), Machine);

	TArray<TSharedPtr<FJsonValue>> Variables;
	for (const TTuple<FString, FString, FString>& Applied : Settings.AppliedVariables)
	{
		TSharedRef<FJsonObject> V = MakeShared<FJsonObject>();
		V->SetStringField(TEXT("nom"), Applied.Get<0>());
		V->SetStringField(TEXT("demande"), Applied.Get<1>());
		V->SetStringField(TEXT("effectif"), Applied.Get<2>());
		Variables.Add(MakeShared<FJsonValueObject>(V));
	}
	Root->SetArrayField(TEXT("variables"), Variables);

	TSharedRef<FJsonObject> Timing = MakeShared<FJsonObject>();
	Timing->SetNumberField(TEXT("duree_mesuree_s"), Round2(MeasuredSeconds));
	Timing->SetNumberField(TEXT("images_par_seconde_moyennes"), Frame.Mean() > 0.0 ? Round2(1000.0 / Frame.Mean()) : 0.0);
	Timing->SetObjectField(TEXT("image"), SeriesJson(Frame));
	Timing->SetObjectField(TEXT("thread_jeu"), SeriesJson(GameThread));
	Timing->SetObjectField(TEXT("thread_rendu"), SeriesJson(RenderThread));
	Timing->SetObjectField(TEXT("gpu"), SeriesJson(Gpu));
	Timing->SetBoolField(TEXT("gpu_disponible"), Gpu.Count > 0);
	Timing->SetNumberField(TEXT("images_sans_temps_gpu"), static_cast<double>(GpuZeroFrames));
	Timing->SetNumberField(TEXT("images_au_dela_16_7_ms"), static_cast<double>(Frame.CountAbove(16.7)));
	Timing->SetNumberField(TEXT("images_au_dela_33_3_ms"), static_cast<double>(Frame.CountAbove(33.3)));
	Timing->SetNumberField(TEXT("images_au_dela_50_ms"), static_cast<double>(Frame.CountAbove(50.0)));
	Timing->SetNumberField(TEXT("saccades_prechauffage_au_dela_50_ms"), WarmupHitches);
	Root->SetObjectField(TEXT("temps"), Timing);

	TSharedRef<FJsonObject> Rhi = MakeShared<FJsonObject>();
	Rhi->SetNumberField(TEXT("appels_de_dessin_moyens"), RhiSamples > 0 ? Round2(DrawCallsSum / static_cast<double>(RhiSamples)) : 0.0);
	Rhi->SetNumberField(TEXT("appels_de_dessin_max"), DrawCallsMax);
	Rhi->SetNumberField(TEXT("primitives_moyennes"), RhiSamples > 0 ? Round2(PrimitivesSum / static_cast<double>(RhiSamples)) : 0.0);
	Rhi->SetNumberField(TEXT("primitives_max"), PrimitivesMax);
	Root->SetObjectField(TEXT("rendu"), Rhi);

	TSharedRef<FJsonObject> Memory = MakeShared<FJsonObject>();
	Memory->SetNumberField(TEXT("ram_pic_mio"), ToMiB(PeakUsedPhysical));
	Memory->SetNumberField(TEXT("video_locale_pic_mio"), ToMiB(PeakVideoLocal));
	Memory->SetNumberField(TEXT("video_partagee_pic_mio"), ToMiB(PeakVideoNonLocal));
	Memory->SetNumberField(TEXT("video_totale_pic_mio"), ToMiB(PeakVideoLocal + PeakVideoNonLocal));
	Memory->SetNumberField(TEXT("video_locale_budget_mio"), ToMiB(VideoBudgetLocal));
	Memory->SetNumberField(TEXT("video_partagee_budget_mio"), ToMiB(VideoBudgetNonLocal));
	Root->SetObjectField(TEXT("memoire"), Memory);

	TSharedRef<FJsonObject> World = MakeShared<FJsonObject>();
	World->SetNumberField(TEXT("tests_collision"), CollisionTests);
	World->SetNumberField(TEXT("collisions_manquees"), MissedCollisions);
	const double Travelled = Pawn.IsValid() ? (Pawn->GetTravelledCm() - TravelAtMeasureStart) / 100.0 : 0.0;
	World->SetNumberField(TEXT("distance_mesuree_m"), Round2(Travelled));
	World->SetNumberField(TEXT("portee_chargement_m"), Round2(Settings.StreamingRangeCm / 100.0));
	if (WorldDiagnostic.IsValid())
	{
		World->SetObjectField(TEXT("diagnostic"), WorldDiagnostic.ToSharedRef());
	}
	Root->SetObjectField(TEXT("monde"), World);

	const int32 LogErrors = LogCounter.IsValid() ? LogCounter->GetErrors() : 0;
	Root->SetNumberField(TEXT("erreurs_journal"), LogErrors);
	Root->SetNumberField(TEXT("avertissements_journal"), LogCounter.IsValid() ? LogCounter->GetWarnings() : 0);
	Root->SetStringField(TEXT("capture"), IFileManager::Get().FileExists(*CapturePath) ? FString(TEXT("capture.png")) : FString());

	// Jugement : chaque critère de Data/budgets.json, avec sa valeur.
	const double P99 = Frame.Percentile(0.99);
	const bool bGpuOk = GRHIAdapterName.Contains(Settings.ExpectedGpuVendor, ESearchCase::IgnoreCase);
	TSharedRef<FJsonObject> Checks = MakeShared<FJsonObject>();
	const bool bP99 = Frame.Count > 0 && P99 <= Settings.BudgetP99Ms;
	const bool bSingle = Frame.Count > 0 && Frame.MaxMs < Settings.BudgetSingleFrameMs;
	const bool bCollisions = CollisionTests > 0 && MissedCollisions <= Settings.BudgetMissedCollisions;
	const bool bErrors = LogErrors <= Settings.BudgetLogErrors;
	const bool bDuration = MeasuredSeconds >= Settings.BudgetMinMeasuredSeconds;
	Checks->SetBoolField(TEXT("p99_respecte"), bP99);
	Checks->SetBoolField(TEXT("aucune_image_isolee_trop_longue"), bSingle);
	Checks->SetBoolField(TEXT("collisions"), bCollisions);
	Checks->SetBoolField(TEXT("journal_sans_erreur"), bErrors);
	Checks->SetBoolField(TEXT("duree_suffisante"), bDuration);
	Checks->SetBoolField(TEXT("gpu_attendu"), bGpuOk);
	const bool bResolution = OutputSize == Settings.OutputResolution;
	Checks->SetBoolField(TEXT("resolution_sortie"), bResolution);
	Root->SetObjectField(TEXT("criteres"), Checks);
	const bool bPassed = !bAborted && bP99 && bSingle && bCollisions && bErrors && bDuration && bGpuOk && bResolution;
	Root->SetBoolField(TEXT("budgets_respectes"), bPassed);

	FString Text;
	const TSharedRef<TJsonWriter<>> Writer = TJsonWriterFactory<>::Create(&Text);
	FJsonSerializer::Serialize(Root, Writer);
	const FString ReportPath = FPaths::Combine(Settings.ReportDir.IsEmpty() ? FPaths::ProjectSavedDir() : Settings.ReportDir, TEXT("rapport.json"));
	const bool bWritten = FFileHelper::SaveStringToFile(Text, *ReportPath, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
	UE_LOG(LogValidation, Display, TEXT("Rapport %s : %s (p99 %.2f ms, max %.2f ms, GPU p99 %.2f ms)"), bWritten ? TEXT("écrit") : TEXT("NON écrit"),
		*ReportPath, P99, Frame.MaxMs, Gpu.Percentile(0.99));

	const uint8 Code = !bWritten || bAborted ? 3 : (bPassed ? 0 : 2);
	FPlatformMisc::RequestExitWithStatus(false, Code);
}
