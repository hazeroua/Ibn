#pragma once

#include "CoreMinimal.h"
#include "Subsystems/WorldSubsystem.h"
#include "ValidationLogCounter.h"
#include "ValidationSettings.h"
#include "ValidationProbe.generated.h"

class AValidationPawn;

/** Histogramme à pas fixe, alloué une seule fois : l'ajout d'une valeur ne réserve jamais de mémoire. */
struct FValidationHistogram
{
	static constexpr double BinMs = 0.1;
	static constexpr int32 BinCount = 5000; // 0 à 500 ms ; au-delà, case de débordement.

	TArray<uint32> Bins;
	uint32 Overflow = 0;
	uint64 Count = 0;
	double SumMs = 0.0;
	double MaxMs = 0.0;
	double MinMs = TNumericLimits<double>::Max();

	void Init();
	void Add(double Ms);
	double Percentile(double Fraction) const;
	double Mean() const { return Count > 0 ? SumMs / static_cast<double>(Count) : 0.0; }
	uint64 CountAbove(double Ms) const;
};

/** Sonde de la porte U1 : attend le sol, préchauffe, mesure chaque image, vérifie les collisions, écrit le rapport puis ferme le jeu. */
UCLASS()
class UNREALVALIDATION_API UValidationProbeSubsystem : public UTickableWorldSubsystem
{
	GENERATED_BODY()

public:
	virtual bool ShouldCreateSubsystem(UObject* Outer) const override;
	virtual void Initialize(FSubsystemCollectionBase& Collection) override;
	virtual void Deinitialize() override;
	virtual void Tick(float DeltaTime) override;
	virtual TStatId GetStatId() const override;
	virtual bool IsTickableInEditor() const override { return false; }

private:
	enum class EPhase : uint8 { WaitingForPawn, WaitingForGround, Warmup, Measuring, Capturing, Done };

	void Fail(const FString& Reason);
	void SampleFrame(double FrameMs);
	void SampleSecond();
	void CheckCollision();
	void WriteReportAndQuit(bool bAborted, const FString& AbortReason);

	FValidationRunSettings Settings;
	EPhase Phase = EPhase::WaitingForPawn;
	TWeakObjectPtr<AValidationPawn> Pawn;
	TUniquePtr<FValidationLogCounter> LogCounter;

	double PhaseStart = 0.0;
	double MeasureStart = 0.0;
	double MeasuredSeconds = 0.0;
	double NextSecond = 0.0;
	double TravelAtMeasureStart = 0.0;
	int32 CaptureFramesLeft = 0;

	FValidationHistogram Frame;
	FValidationHistogram GameThread;
	FValidationHistogram RenderThread;
	FValidationHistogram Gpu;
	uint64 GpuZeroFrames = 0;

	double DrawCallsSum = 0.0;
	int32 DrawCallsMax = 0;
	double PrimitivesSum = 0.0;
	int32 PrimitivesMax = 0;
	uint64 RhiSamples = 0;

	uint64 PeakUsedPhysical = 0;
	uint64 PeakVideoLocal = 0;
	uint64 PeakVideoNonLocal = 0;
	uint64 VideoBudgetLocal = 0;
	uint64 VideoBudgetNonLocal = 0;

	int32 CollisionTests = 0;
	int32 MissedCollisions = 0;
	int32 WarmupHitches = 0;
	FString CapturePath;

	/** Diagnostic du monde chargé, relevé au début de la mesure. */
	void CaptureWorldDiagnostic();
	TSharedPtr<class FJsonObject> WorldDiagnostic;
};
