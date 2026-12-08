#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "IbnPlayerSurvey.generated.h"

class AIbnCharacter;
class APlayerController;
class UInstancedStaticMeshComponent;

UCLASS()
class IBNKHALDOUN_API AIbnPlayerSurvey final : public AActor
{
    GENERATED_BODY()

public:
    AIbnPlayerSurvey();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;

private:
    void InstallObstacles();
    void Finish();
    void SendKey(const FKey& Key, EInputEvent Event, double Value);

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UInstancedStaticMeshComponent> Obstacles;
    UPROPERTY(Transient)
    TObjectPtr<AIbnCharacter> Character;
    UPROPERTY(Transient)
    TObjectPtr<APlayerController> Player;
    FString ReportDirectory;
    double Elapsed = 0.0;
    double InitialX = 0.0;
    double InitialZ = 0.0;
    double ApexZ = -1.0e9;
    double StopX = 0.0;
    double StoppedDistanceCm = 0.0;
    double ZoomBeforeCm = 0.0;
    double ZoomAfterCm = 0.0;
    double LookBeforeYaw = 0.0;
    double LookAfterYaw = 0.0;
    double ClosestCameraCm = 1.0e9;
    double MinDeltaMs = 1.0e9;
    double MaxDeltaMs = 0.0;
    double StressMinDeltaMs = 1.0e9;
    double StressMaxDeltaMs = 0.0;
    double RampApexZ = -1.0e9;
    double StairApexZ = -1.0e9;
    int32 ObstacleCount = 0;
    int32 DirectionSwitches = 0;
    int32 StressFrames = 0;
    int32 PreviousAccelerationSign = 0;
    TArray<float> PlayerTickSamplesMs;
    bool bStarted = false;
    bool bJumped = false;
    bool bJumpReleased = false;
    bool bRunCaptured = false;
    bool bJumpCaptured = false;
    bool bStopRecorded = false;
    bool bZoomInputSent = false;
    bool bZoomChecked = false;
    bool bObstaclesInstalled = false;
    bool bEndCaptureRequested = false;
    bool bRampStarted = false;
    bool bStairsStarted = false;
    bool bRampCaptured = false;
    bool bStairsCaptured = false;
    bool bSlowFrames = false;
    bool bSlowMotion = false;
    bool bNormalMotion = false;
    bool bFinished = false;
    bool bCameraClear = true;
};
