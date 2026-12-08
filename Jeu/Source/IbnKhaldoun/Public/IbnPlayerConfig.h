#pragma once

#include "CoreMinimal.h"
#include "InputCoreTypes.h"

struct FIBNInputBinding
{
    FName Action;
    FKey Key;
    float Scale = 1.0f;
};

struct IBNKHALDOUN_API FIBNPlayerConfig
{
    float WalkSpeed = 0.0f;
    float RunSpeed = 0.0f;
    float Acceleration = 0.0f;
    float Braking = 0.0f;
    float RotationRate = 0.0f;
    float JumpSpeed = 0.0f;
    float AirControl = 0.0f;
    float MaxSlope = 0.0f;
    float MaxStep = 0.0f;
    float CapsuleRadius = 0.0f;
    float CapsuleHalfHeight = 0.0f;
    float CameraDistance = 0.0f;
    float CameraMin = 0.0f;
    float CameraMax = 0.0f;
    float ZoomStep = 0.0f;
    float CameraLag = 0.0f;
    float RotationLag = 0.0f;
    float ZoomLag = 0.0f;
    float CameraProbe = 0.0f;
    float MouseSensitivity = 0.0f;
    float GamepadLookRate = 0.0f;
    TArray<FIBNInputBinding> Bindings;

    static bool Load(const FString& Path, FIBNPlayerConfig& Out, FString& Error);
};
