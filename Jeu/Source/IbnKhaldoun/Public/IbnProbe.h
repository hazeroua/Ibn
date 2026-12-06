#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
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

UCLASS()
class IBNKHALDOUN_API AIbnProbe final : public AActor
{
    GENERATED_BODY()

public:
    AIbnProbe();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;

private:
    static constexpr int32 MaxSamples = 65536;
    UPROPERTY()
    TObjectPtr<UCameraComponent> Camera;
    TArray<FIbnFrameSample> Samples;
    int32 SampleCount = 0;
    int32 CollisionMisses = 0;
    int32 DisplayModeLostFrames = 0;
    double StartedAt = 0.0;
    double LastFrameAt = 0.0;
    double NextCollisionAt = 0.0;
    double WarmupSeconds = 5.0;
    double DurationSeconds = 30.0;
    uint64 PeakRamBytes = 0;
    uint64 PeakTextureBytes = 0;
    FIntPoint OutputResolution = FIntPoint::ZeroValue;
    float ScreenPercentage = 0.0f;
    FString ReportDirectory;
    FString LevelId;
    bool bScreenshotRequested = false;
    bool bPassed = false;

    void Finish();
};
