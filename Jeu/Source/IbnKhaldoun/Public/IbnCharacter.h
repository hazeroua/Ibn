#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "IbnPlayerConfig.h"
#include "IbnCharacter.generated.h"

class UCameraComponent;
class USpringArmComponent;
class UInputAction;
class UInputMappingContext;
class UEnhancedInputLocalPlayerSubsystem;
class UBlendSpace;
class UAnimSequence;
struct FInputActionValue;

UCLASS()
class IBNKHALDOUN_API AIbnCharacter final : public ACharacter
{
    GENERATED_BODY()

public:
    explicit AIbnCharacter(const FObjectInitializer& ObjectInitializer);
    virtual void PostInitializeComponents() override;
    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;
    virtual void Tick(float DeltaSeconds) override;
    virtual void UnPossessed() override;
    virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;
    UCameraComponent* GetFollowCamera() const { return FollowCamera; }
    USpringArmComponent* GetCameraBoom() const { return CameraBoom; }
    double GetLastActorTickMs() const { return LastActorTickMs; }
    void StartRunning();
    void StopRunning();
    void StartJump();
    void StopJump();

private:
    void MoveForward(const FInputActionValue& Value);
    void MoveRight(const FInputActionValue& Value);
    void MouseYaw(const FInputActionValue& Value);
    void MousePitch(const FInputActionValue& Value);
    void PadYaw(const FInputActionValue& Value);
    void PadPitch(const FInputActionValue& Value);
    void Zoom(const FInputActionValue& Value);
    void UpdateAnimation();

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<USpringArmComponent> CameraBoom;
    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UCameraComponent> FollowCamera;
    UPROPERTY(Transient)
    TObjectPtr<UInputMappingContext> InputContext;
    UPROPERTY(Transient)
    TObjectPtr<UEnhancedInputLocalPlayerSubsystem> InputSubsystem;
    UPROPERTY(Transient)
    TArray<TObjectPtr<UInputAction>> InputActions;
    UPROPERTY(Transient)
    TObjectPtr<UBlendSpace> LocomotionAnimation;
    UPROPERTY(Transient)
    TObjectPtr<UAnimSequence> JumpAnimation;
    UPROPERTY(Transient)
    TObjectPtr<UAnimSequence> FallAnimation;

    FIBNPlayerConfig Config;
    float WantedCameraDistance = 350.0f;
    bool bAnimationInAir = false;
    bool bMeasureTick = false;
    double LastActorTickMs = 0.0;
};
