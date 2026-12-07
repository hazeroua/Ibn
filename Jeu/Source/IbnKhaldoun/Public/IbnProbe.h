#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "IbnMeasureScenario.h"
#include "IbnProbe.generated.h"

class UCameraComponent;

struct FIbnFrameSample
{
    float FrameMs;
    float GameMs;
    float RenderMs;
    float GpuMs;
    int32 DrawCalls;
    int32 Primitives;
};

/** Statistiques d'une étape de mesure (un point de vue ou le parcours). */
struct FIbnSegmentStats
{
    FString Id;
    int32 Frames = 0;
    double FrameP99 = 0.0;
    double FrameMax = 0.0;
    double GameP99 = 0.0;
    double RenderP99 = 0.0;
    double GpuP99 = 0.0;
    double DrawCallsP99 = 0.0;
    double PrimitivesP99 = 0.0;
    double DistanceM = 0.0;
    FString Capture;
};

/**
 * Sonde de mesure de la version empaquetée (lancée avec -Measure). Elle suit le scénario Data/mesures/<niveau>.json :
 * chaque point de vue (préchauffage, mesure, capture), puis le parcours éventuel. Tampons alloués une fois au départ ;
 * aucune allocation par image. Le code de sortie ne porte que le fonctionnement ; le diagnostic est dans rapport.json.
 */
UCLASS()
class IBNKHALDOUN_API AIbnProbe final : public AActor
{
    GENERATED_BODY()

public:
    AIbnProbe();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;

private:
    enum class EPhase : uint8 { WaitStreaming, Warmup, Measure, Shot, Flush };

    struct FBudget
    {
        int32 Schema = 0;
        double FrameP99 = 0.0, FrameMax = 0.0, GpuP99 = 0.0, DrawCalls = 0.0, Primitives = 0.0, RamMiB = 0.0, GpuMemoryMiB = 0.0;
        int32 CollisionMisses = 0;
    };

    static constexpr int32 MaxSamples = 131072;
    static constexpr int32 MaxSegments = 17;

    UPROPERTY()
    TObjectPtr<UCameraComponent> Camera;

    FIbnMeasureScenario Scenario;
    FBudget Budget;
    TArray<FIbnFrameSample> Samples;
    TArray<double> Scratch;
    TArray<FIbnSegmentStats> Stats;
    int32 SampleCount = 0;
    int32 SegmentStart = 0;
    int32 Segment = 0;
    EPhase Phase = EPhase::WaitStreaming;
    double PhaseStartedAt = 0.0;
    double LastFrameAt = 0.0;
    double StreamingStartedAt = 0.0;
    double NextCollisionAt = 0.0;
    double NextMemoryAt = 0.0;
    int32 ShotFrames = 0;
    int32 CollisionChecks = 0;
    int32 CollisionMisses = 0;
    int32 DisplayModeLostFrames = 0;
    double RouteDistance = 0.0;
    double RouteMeasuredDistance = 0.0;
    double CameraZ = 0.0;
    int32 RouteHint = 0;
    uint64 PeakRamBytes = 0;
    uint64 PeakGpuMemoryBytes = 0;
    bool bGpuMemoryValid = true;
    FIntPoint OutputResolution = FIntPoint::ZeroValue;
    float ScreenPercentage = 0.0f;
    double WarmupOverride = 0.0;
    double DurationOverride = 0.0;
    FString ReportDirectory;
    FString LevelId;

    bool TraceGround(double XM, double YM, double& OutZCm) const;
    void BeginSegment();
    void PlaceViewpoint(const FIbnViewpoint& View);
    void UpdateRouteCamera(float DeltaSeconds);
    void EndSegment();
    void SampleMemory();
    void Finish();
    bool LoadBudget(const FString& Path, FString& OutError);
    int32 SegmentCount() const { return Scenario.Viewpoints.Num() + (Scenario.bHasRoute ? 1 : 0); }
    bool IsRouteSegment() const { return Segment >= Scenario.Viewpoints.Num(); }
};
