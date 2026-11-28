#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "ValidationProbe.generated.h"

class UCameraComponent;

USTRUCT()
struct FValidationFrameSample
{
    GENERATED_BODY()
    double FrameMs = 0.0;
    double GameThreadMs = 0.0;
    double RenderThreadMs = 0.0;
    double GpuMs = 0.0;
    int32 DrawCalls = 0;
    int32 Primitives = 0;
};

USTRUCT()
struct FValidationMemorySample
{
    GENERATED_BODY()
    double AtSeconds = 0.0;
    uint64 RamUsedBytes = 0;
    uint64 VramUsedBytes = 0;
};

UCLASS()
class UNREALVALIDATION_API AValidationProbe final : public AActor
{
    GENERATED_BODY()

public:
    AValidationProbe();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;

private:
    static constexpr int32 MaxFrameSamples = 32768;
    static constexpr int32 MaxMemorySamples = 128;
    static constexpr double WarmupSeconds = 5.0;
    static constexpr double MeasureSeconds = 30.0;
    static constexpr double CameraRadiusCm = 175000.0;
    static constexpr double CameraSpeedCmPerSecond = 7000.0;

    UPROPERTY()
    TObjectPtr<UCameraComponent> Camera;

    TArray<FValidationFrameSample> FrameSamples;
    TArray<FValidationMemorySample> MemorySamples;
    int32 FrameSampleCount = 0;
    int32 MemorySampleCount = 0;
    int32 CollisionAttempts = 0;
    int32 CollisionMisses = 0;
    int32 TrajectoryGridTransitions = 0;
    FIntPoint LastStreamingCell = FIntPoint::ZeroValue;
    bool bHasStreamingCell = false;
    double StartSeconds = 0.0;
    double LastFrameSeconds = 0.0;
    double NextCollisionSeconds = 0.0;
    double NextMemorySeconds = 0.0;
    bool bScreenshotRequested = false;
    bool bFinished = false;

    void MoveCamera(double ElapsedSeconds);
    void SampleFrame(double NowSeconds, double ElapsedSeconds);
    void SampleMemory(double ElapsedSeconds);
    void CheckCollision();
    void FinishRun();
    void WriteReports() const;
};
