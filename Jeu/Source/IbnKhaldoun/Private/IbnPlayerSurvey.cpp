#include "IbnPlayerSurvey.h"

#include "Camera/CameraComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SceneComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/PlayerInput.h"
#include "InputKeyEventArgs.h"
#include "GameFramework/SpringArmComponent.h"
#include "IbnCharacter.h"
#include "IbnCharacterMovement.h"
#include "IbnLog.h"
#include "Kismet/GameplayStatics.h"
#include "HAL/IConsoleManager.h"
#include "HAL/PlatformTime.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/Parse.h"
#include "UnrealClient.h"

AIbnPlayerSurvey::AIbnPlayerSurvey()
{
    PrimaryActorTick.bCanEverTick = true;
    PrimaryActorTick.TickGroup = TG_PostPhysics;
    USceneComponent* Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
    SetRootComponent(Root);
    Obstacles = CreateDefaultSubobject<UInstancedStaticMeshComponent>(TEXT("Obstacles"));
    Obstacles->SetupAttachment(Root);
    Obstacles->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
    Obstacles->SetCollisionResponseToAllChannels(ECR_Block);
}

void AIbnPlayerSurvey::BeginPlay()
{
    Super::BeginPlay();
    if (!FParse::Value(FCommandLine::Get(), TEXT("ReportDir="), ReportDirectory) || ReportDirectory.IsEmpty())
    {
        UE_LOG(LogIbn, Fatal, TEXT("-ReportDir est obligatoire pour le relevé U4."));
        return;
    }
    Player = GetWorld()->GetFirstPlayerController();
    if (Player != nullptr)
    {
        Character = Cast<AIbnCharacter>(Player->GetPawn());
    }
    if (Character == nullptr)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Personnage U4 absent du jeu empaqueté."));
    }
    PlayerTickSamplesMs.Reserve(2048);
}

void AIbnPlayerSurvey::SendKey(const FKey& Key, EInputEvent Event, double Value)
{
    Player->InputKey(FInputKeyEventArgs(nullptr, INPUTDEVICEID_NONE, Key, Event, static_cast<float>(Value), false, FPlatformTime::Cycles64()));
}

void AIbnPlayerSurvey::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if (Character == nullptr || bFinished) { return; }
    MinDeltaMs = FMath::Min(MinDeltaMs, static_cast<double>(DeltaSeconds) * 1000.0);
    MaxDeltaMs = FMath::Max(MaxDeltaMs, static_cast<double>(DeltaSeconds) * 1000.0);
    Elapsed += FMath::Min(static_cast<double>(DeltaSeconds), 0.1);
    if (!bStarted)
    {
        if (Elapsed < 0.7) { return; }
        InitialX = Character->GetActorLocation().X;
        InitialZ = Character->GetActorLocation().Z;
        SendKey(EKeys::W, IE_Pressed, 1.0);
        SendKey(EKeys::LeftShift, IE_Pressed, 1.0);
        bStarted = true;
        FScreenshotRequest::RequestScreenshot(FPaths::Combine(ReportDirectory, TEXT("joueur_depart.png")), false, false);
    }
    if (Elapsed < 5.2)
    {
        if (Elapsed >= 1.5 && !bRunCaptured)
        {
            FScreenshotRequest::RequestScreenshot(FPaths::Combine(ReportDirectory, TEXT("joueur_course.png")), false, false);
            bRunCaptured = true;
        }
        if (Elapsed > 2.0 && !bJumped)
        {
            SendKey(EKeys::SpaceBar, IE_Pressed, 1.0);
            bJumped = true;
        }
        if (Elapsed >= 2.1 && !bJumpCaptured)
        {
            FScreenshotRequest::RequestScreenshot(FPaths::Combine(ReportDirectory, TEXT("joueur_saut.png")), false, false);
            bJumpCaptured = true;
        }
        if (Elapsed > 2.2 && bJumped && !bJumpReleased)
        {
            SendKey(EKeys::SpaceBar, IE_Released, 0.0);
            bJumpReleased = true;
        }
        ApexZ = FMath::Max(ApexZ, Character->GetActorLocation().Z);
    }
    else if (Elapsed < 6.4)
    {
        if (!bStopRecorded)
        {
            StopX = Character->GetActorLocation().X;
            SendKey(EKeys::W, IE_Released, 0.0);
            SendKey(EKeys::LeftShift, IE_Released, 0.0);
            bStopRecorded = true;
        }
        StoppedDistanceCm = FMath::Abs(Character->GetActorLocation().X - StopX);
        if (Elapsed >= 5.5 && !bZoomInputSent)
        {
            ZoomBeforeCm = Character->GetCameraBoom()->TargetArmLength;
            LookBeforeYaw = Player->GetControlRotation().Yaw;
            SendKey(EKeys::MouseWheelAxis, IE_Axis, 1.0);
            SendKey(EKeys::MouseX, IE_Axis, 10.0);
            bZoomInputSent = true;
        }
        if (Elapsed >= 5.9 && bZoomInputSent && !bZoomChecked)
        {
            ZoomAfterCm = Character->GetCameraBoom()->TargetArmLength;
            LookAfterYaw = Player->GetControlRotation().Yaw;
            SendKey(EKeys::MouseWheelAxis, IE_Axis, -1.0);
            bZoomChecked = true;
        }
    }
    else if (Elapsed < 8.5)
    {
        if (!bObstaclesInstalled) { InstallObstacles(); }
        if (!bSlowMotion)
        {
            UGameplayStatics::SetGlobalTimeDilation(GetWorld(), 0.125f);
            bSlowMotion = true;
        }
        if (Elapsed >= 6.6 && !bNormalMotion)
        {
            UGameplayStatics::SetGlobalTimeDilation(GetWorld(), 1.0f);
            bNormalMotion = true;
        }
        StressMinDeltaMs = FMath::Min(StressMinDeltaMs, static_cast<double>(DeltaSeconds) * 1000.0);
        StressMaxDeltaMs = FMath::Max(StressMaxDeltaMs, static_cast<double>(DeltaSeconds) * 1000.0);
        const double Axis = ((StressFrames++ & 1) == 0) ? 1.0 : -1.0;
        SendKey(EKeys::Gamepad_LeftX, IE_Axis, Axis);
        const double AccelerationY = Character->GetCharacterMovement()->GetCurrentAcceleration().Y;
        const int32 Sign = (AccelerationY > 1.0) ? 1 : ((AccelerationY < -1.0) ? -1 : 0);
        if (Sign != 0 && PreviousAccelerationSign != 0 && Sign != PreviousAccelerationSign) { ++DirectionSwitches; }
        if (Sign != 0) { PreviousAccelerationSign = Sign; }
        if (Elapsed >= 7.4 && !bSlowFrames)
        {
            if (IConsoleVariable* MaxFps = IConsoleManager::Get().FindConsoleVariable(TEXT("t.MaxFPS")))
            {
                MaxFps->Set(10.0f, ECVF_SetByCode);
                bSlowFrames = true;
            }
        }
        if (bObstaclesInstalled && PlayerTickSamplesMs.Num() < 2048)
        {
            const UIbnCharacterMovement* Movement = Cast<UIbnCharacterMovement>(Character->GetCharacterMovement());
            if (Movement != nullptr)
            {
                PlayerTickSamplesMs.Add(static_cast<float>(Character->GetLastActorTickMs() + Movement->GetLastTickMs()));
            }
        }
        const FVector Boom = Character->GetCameraBoom()->GetComponentLocation();
        const FVector Camera = Character->GetFollowCamera()->GetComponentLocation();
        ClosestCameraCm = FMath::Min(ClosestCameraCm, FVector::Distance(Boom, Camera));
        FCollisionQueryParams Params(SCENE_QUERY_STAT(IbnCameraSurvey), false, Character);
        if (GetWorld()->OverlapBlockingTestByChannel(Camera, FQuat::Identity, ECC_Camera, FCollisionShape::MakeSphere(2.0f), Params))
        {
            bCameraClear = false;
        }
        if (Elapsed >= 7.8 && !bEndCaptureRequested)
        {
            FScreenshotRequest::RequestScreenshot(FPaths::Combine(ReportDirectory, TEXT("joueur_obstacles.png")), false, false);
            bEndCaptureRequested = true;
        }
    }
    else if (Elapsed < 11.5)
    {
        if (!bRampStarted)
        {
            SendKey(EKeys::Gamepad_LeftX, IE_Axis, 0.0);
            if (bSlowFrames)
            {
                if (IConsoleVariable* MaxFps = IConsoleManager::Get().FindConsoleVariable(TEXT("t.MaxFPS")))
                {
                    MaxFps->Set(0.0f, ECVF_SetByCode);
                }
            }
            UGameplayStatics::SetGlobalTimeDilation(GetWorld(), 1.0f);
            Obstacles->ClearInstances();
            Character->GetCharacterMovement()->StopMovementImmediately();
            Character->SetActorLocation(FVector(300.0, 1300.0, 96.0), false, nullptr, ETeleportType::TeleportPhysics);
            Character->StartRunning();
            bRampStarted = true;
        }
        if (Elapsed >= 8.8)
        {
            Character->AddMovementInput(FVector::ForwardVector, 1.0f);
            RampApexZ = FMath::Max(RampApexZ, Character->GetActorLocation().Z);
        }
        if (Elapsed >= 10.8 && !bRampCaptured)
        {
            FScreenshotRequest::RequestScreenshot(FPaths::Combine(ReportDirectory, TEXT("joueur_pente.png")), false, false);
            bRampCaptured = true;
        }
    }
    else
    {
        if (!bStairsStarted)
        {
            Character->GetCharacterMovement()->StopMovementImmediately();
            Character->SetActorLocation(FVector(0.0, 300.0, 96.0), false, nullptr, ETeleportType::TeleportPhysics);
            bStairsStarted = true;
        }
        if (Elapsed >= 11.8 && Elapsed < 14.5)
        {
            Character->AddMovementInput(FVector::RightVector, 1.0f);
            StairApexZ = FMath::Max(StairApexZ, Character->GetActorLocation().Z);
        }
        if (Elapsed >= 13.8 && !bStairsCaptured)
        {
            FScreenshotRequest::RequestScreenshot(FPaths::Combine(ReportDirectory, TEXT("joueur_marches.png")), false, false);
            bStairsCaptured = true;
        }
        if (Elapsed >= 15.0) { Finish(); }
    }
}

void AIbnPlayerSurvey::InstallObstacles()
{
    UStaticMesh* Cube = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Cube.Cube"));
    if (Cube == nullptr) { UE_LOG(LogIbn, Fatal, TEXT("Cube du relevé U4 absent.")); return; }
    Obstacles->SetStaticMesh(Cube);
    const FVector Origin = Character->GetActorLocation();
    for (int32 Index = 0; Index < 1000; ++Index)
    {
        const double Angle = (2.0 * UE_DOUBLE_PI * static_cast<double>(Index)) / 1000.0;
        const double Radius = 650.0 + static_cast<double>(Index % 10) * 150.0;
        const FVector Position = Origin + FVector(FMath::Cos(Angle) * Radius, FMath::Sin(Angle) * Radius, 75.0);
        Obstacles->AddInstance(FTransform(FRotator::ZeroRotator, Position, FVector(0.5, 0.5, 1.5)), true);
        ++ObstacleCount;
    }
    // Une paroi à mi-distance du bras force le raccourcissement de la caméra.
    const FVector Behind = Character->GetCameraBoom()->GetComponentLocation()
        - Character->GetCameraBoom()->GetForwardVector() * 200.0;
    Obstacles->AddInstance(FTransform(FRotator::ZeroRotator, Behind, FVector(0.4, 4.0, 3.0)), true);
    ++ObstacleCount;
    bObstaclesInstalled = true;
}

void AIbnPlayerSurvey::Finish()
{
    bFinished = true;
    const double DistanceCm = StopX - InitialX;
    PlayerTickSamplesMs.Sort();
    double AveragePlayerMs = 0.0;
    for (const float Sample : PlayerTickSamplesMs) { AveragePlayerMs += Sample; }
    AveragePlayerMs /= FMath::Max(1, PlayerTickSamplesMs.Num());
    const int32 P95Index = FMath::Clamp(FMath::CeilToInt(static_cast<double>(PlayerTickSamplesMs.Num()) * 0.95) - 1, 0, FMath::Max(0, PlayerTickSamplesMs.Num() - 1));
    const double P95PlayerMs = PlayerTickSamplesMs.IsEmpty() ? 0.0 : PlayerTickSamplesMs[P95Index];
    const bool bPassed = DistanceCm >= 1500.0 && ApexZ >= InitialZ + 30.0 && StoppedDistanceCm <= 150.0
        && ObstacleCount == 1001 && bCameraClear && ClosestCameraCm < 300.0
        && RampApexZ >= 180.0 && StairApexZ >= 140.0 && PlayerTickSamplesMs.Num() >= 20
        && DirectionSwitches >= 10 && StressMinDeltaMs <= 5.0 && StressMaxDeltaMs >= 80.0
        && ZoomBeforeCm - ZoomAfterCm >= 20.0
        && FMath::Abs(FMath::FindDeltaAngleDegrees(LookBeforeYaw, LookAfterYaw)) >= 0.1;
    const FString Report = FString::Printf(
        TEXT("{\"reussi\":%s,\"distance_m\":%.3f,\"saut_cm\":%.1f,\"arret_cm\":%.1f,\"obstacles\":%d,\"camera_min_cm\":%.1f,\"camera_libre\":%s,\"rampe_z_cm\":%.1f,\"marches_z_cm\":%.1f,\"echantillons\":%d,\"joueur_moyenne_ms\":%.4f,\"joueur_p95_ms\":%.4f,\"directions_inversees\":%d,\"delta_min_ms\":%.2f,\"delta_max_ms\":%.2f,\"stress_delta_min_ms\":%.2f,\"stress_delta_max_ms\":%.2f,\"zoom_cm\":%.1f,\"regard_deg\":%.2f}"),
        bPassed ? TEXT("true") : TEXT("false"), DistanceCm / 100.0, ApexZ - InitialZ, StoppedDistanceCm,
        ObstacleCount, ClosestCameraCm, bCameraClear ? TEXT("true") : TEXT("false"), RampApexZ, StairApexZ,
        PlayerTickSamplesMs.Num(), AveragePlayerMs, P95PlayerMs, DirectionSwitches, MinDeltaMs, MaxDeltaMs,
        StressMinDeltaMs, StressMaxDeltaMs, ZoomBeforeCm - ZoomAfterCm,
        FMath::FindDeltaAngleDegrees(LookBeforeYaw, LookAfterYaw));
    const FString Path = FPaths::Combine(ReportDirectory, TEXT("joueur.json"));
    if (!FFileHelper::SaveStringToFile(Report, *Path))
    {
        UE_LOG(LogIbn, Fatal, TEXT("Rapport U4 impossible à écrire : %s"), *Path);
        return;
    }
    if (!bPassed)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Relevé U4 en échec : %s"), *Report);
        return;
    }
    UE_LOG(LogIbn, Display, TEXT("Relevé U4 réussi : %s"), *Report);
    FPlatformMisc::RequestExit(false);
}
