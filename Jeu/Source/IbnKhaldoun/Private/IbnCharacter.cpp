#include "IbnCharacter.h"

#include "Animation/AnimSequence.h"
#include "Animation/AnimSingleNodeInstance.h"
#include "Animation/BlendSpace.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/LocalPlayer.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/SpringArmComponent.h"
#include "IbnLog.h"
#include "IbnCharacterMovement.h"
#include "InputAction.h"
#include "InputActionValue.h"
#include "InputMappingContext.h"
#include "InputModifiers.h"
#include "Misc/Paths.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "HAL/PlatformTime.h"

namespace
{
constexpr const TCHAR* PlayerData = TEXT("Data/joueur/parametres.json");
constexpr const TCHAR* MeshPath = TEXT("/Game/Characters/Mannequins/Meshes/SKM_Manny_Simple.SKM_Manny_Simple");
constexpr const TCHAR* LocomotionPath = TEXT("/Game/Characters/Mannequins/Anims/Unarmed/BS_Idle_Walk_Run.BS_Idle_Walk_Run");
constexpr const TCHAR* JumpPath = TEXT("/Game/Characters/Mannequins/Anims/Unarmed/Jump/MM_Jump.MM_Jump");
constexpr const TCHAR* FallPath = TEXT("/Game/Characters/Mannequins/Anims/Unarmed/Jump/MM_Fall_Loop.MM_Fall_Loop");

const FName ActionNames[] = {
    TEXT("avancer"), TEXT("droite"), TEXT("regard_souris_x"), TEXT("regard_souris_y"),
    TEXT("regard_manette_x"), TEXT("regard_manette_y"), TEXT("courir"), TEXT("sauter"), TEXT("zoom")
};
}

AIbnCharacter::AIbnCharacter(const FObjectInitializer& ObjectInitializer)
    : Super(ObjectInitializer.SetDefaultSubobjectClass<UIbnCharacterMovement>(ACharacter::CharacterMovementComponentName))
{
    PrimaryActorTick.bCanEverTick = true;
    PrimaryActorTick.TickGroup = TG_PrePhysics;
    bUseControllerRotationPitch = false;
    bUseControllerRotationYaw = false;
    bUseControllerRotationRoll = false;
    GetCharacterMovement()->bOrientRotationToMovement = true;
    CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
    CameraBoom->SetupAttachment(RootComponent);
    CameraBoom->bUsePawnControlRotation = true;
    CameraBoom->bDoCollisionTest = true;
    CameraBoom->bEnableCameraLag = true;
    CameraBoom->bEnableCameraRotationLag = true;
    CameraBoom->SocketOffset = FVector(0.0, 0.0, 55.0);
    FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
    FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
    FollowCamera->bUsePawnControlRotation = false;
}

void AIbnCharacter::PostInitializeComponents()
{
    Super::PostInitializeComponents();
    FString Error;
    if (!FIBNPlayerConfig::Load(FPaths::Combine(FPaths::ProjectContentDir(), PlayerData), Config, Error))
    {
        UE_LOG(LogIbn, Fatal, TEXT("%s"), *Error);
        return;
    }
    bMeasureTick = FParse::Param(FCommandLine::Get(), TEXT("PlayerSurvey"));
    UCapsuleComponent* Capsule = GetCapsuleComponent();
    Capsule->SetCapsuleSize(Config.CapsuleRadius, Config.CapsuleHalfHeight);
    UCharacterMovementComponent* Movement = GetCharacterMovement();
    Movement->MaxWalkSpeed = Config.WalkSpeed;
    Movement->MaxAcceleration = Config.Acceleration;
    Movement->BrakingDecelerationWalking = Config.Braking;
    Movement->BrakingDecelerationFalling = Config.Braking;
    Movement->RotationRate = FRotator(0.0f, Config.RotationRate, 0.0f);
    Movement->JumpZVelocity = Config.JumpSpeed;
    Movement->AirControl = Config.AirControl;
    Movement->SetWalkableFloorAngle(Config.MaxSlope);
    Movement->MaxStepHeight = Config.MaxStep;
    Movement->MaxSimulationTimeStep = 0.025f;
    Movement->MaxSimulationIterations = 8;
    WantedCameraDistance = Config.CameraDistance;
    CameraBoom->TargetArmLength = Config.CameraDistance;
    CameraBoom->CameraLagSpeed = Config.CameraLag;
    CameraBoom->CameraRotationLagSpeed = Config.RotationLag;
    CameraBoom->ProbeSize = Config.CameraProbe;

    USkeletalMesh* CharacterMesh = LoadObject<USkeletalMesh>(nullptr, MeshPath);
    LocomotionAnimation = LoadObject<UBlendSpace>(nullptr, LocomotionPath);
    JumpAnimation = LoadObject<UAnimSequence>(nullptr, JumpPath);
    FallAnimation = LoadObject<UAnimSequence>(nullptr, FallPath);
    if (CharacterMesh == nullptr || LocomotionAnimation == nullptr || JumpAnimation == nullptr || FallAnimation == nullptr)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Ressources du mannequin U4 absentes ou incompatibles."));
        return;
    }
    GetMesh()->SetSkeletalMeshAsset(CharacterMesh);
    GetMesh()->SetRelativeLocation(FVector(0.0, 0.0, -Config.CapsuleHalfHeight));
    GetMesh()->SetRelativeRotation(FRotator(0.0, -90.0, 0.0));
    GetMesh()->SetAnimationMode(EAnimationMode::AnimationSingleNode);
    GetMesh()->PlayAnimation(LocomotionAnimation, true);
}

void AIbnCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
    Super::SetupPlayerInputComponent(PlayerInputComponent);
    UEnhancedInputComponent* Enhanced = Cast<UEnhancedInputComponent>(PlayerInputComponent);
    APlayerController* Player = Cast<APlayerController>(GetController());
    if (Enhanced == nullptr || Player == nullptr || Player->GetLocalPlayer() == nullptr)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Enhanced Input ou joueur local absent."));
        return;
    }
    if (InputSubsystem != nullptr && InputContext != nullptr)
    {
        InputSubsystem->RemoveMappingContext(InputContext);
        InputSubsystem = nullptr;
    }
    InputActions.Reset();
    InputContext = NewObject<UInputMappingContext>(this);
    InputActions.Reserve(UE_ARRAY_COUNT(ActionNames));
    for (const FName& Name : ActionNames)
    {
        UInputAction* Action = NewObject<UInputAction>(this, Name);
        Action->ValueType = (Name == TEXT("courir") || Name == TEXT("sauter")) ? EInputActionValueType::Boolean : EInputActionValueType::Axis1D;
        InputActions.Add(Action);
    }
    for (const FIBNInputBinding& Binding : Config.Bindings)
    {
        int32 Index = INDEX_NONE;
        for (int32 I = 0; I < UE_ARRAY_COUNT(ActionNames); ++I)
        {
            if (Binding.Action == ActionNames[I]) { Index = I; break; }
        }
        if (Index == INDEX_NONE) { UE_LOG(LogIbn, Fatal, TEXT("Action U4 inconnue.")); return; }
        FEnhancedActionKeyMapping& Mapping = InputContext->MapKey(InputActions[Index], Binding.Key);
        if (!FMath::IsNearlyEqual(Binding.Scale, 1.0f))
        {
            UInputModifierScalar* Modifier = NewObject<UInputModifierScalar>(InputContext);
            Modifier->Scalar = FVector(Binding.Scale);
            Mapping.Modifiers.Add(Modifier);
        }
    }
    Enhanced->BindAction(InputActions[0], ETriggerEvent::Triggered, this, &AIbnCharacter::MoveForward);
    Enhanced->BindAction(InputActions[1], ETriggerEvent::Triggered, this, &AIbnCharacter::MoveRight);
    Enhanced->BindAction(InputActions[2], ETriggerEvent::Triggered, this, &AIbnCharacter::MouseYaw);
    Enhanced->BindAction(InputActions[3], ETriggerEvent::Triggered, this, &AIbnCharacter::MousePitch);
    Enhanced->BindAction(InputActions[4], ETriggerEvent::Triggered, this, &AIbnCharacter::PadYaw);
    Enhanced->BindAction(InputActions[5], ETriggerEvent::Triggered, this, &AIbnCharacter::PadPitch);
    Enhanced->BindAction(InputActions[6], ETriggerEvent::Started, this, &AIbnCharacter::StartRunning);
    Enhanced->BindAction(InputActions[6], ETriggerEvent::Completed, this, &AIbnCharacter::StopRunning);
    Enhanced->BindAction(InputActions[7], ETriggerEvent::Started, this, &AIbnCharacter::StartJump);
    Enhanced->BindAction(InputActions[7], ETriggerEvent::Completed, this, &AIbnCharacter::StopJump);
    Enhanced->BindAction(InputActions[8], ETriggerEvent::Triggered, this, &AIbnCharacter::Zoom);
    InputSubsystem = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(Player->GetLocalPlayer());
    if (InputSubsystem == nullptr) { UE_LOG(LogIbn, Fatal, TEXT("Sous-système Enhanced Input absent.")); return; }
    InputSubsystem->AddMappingContext(InputContext, 0);
}

void AIbnCharacter::UnPossessed()
{
    if (InputSubsystem != nullptr && InputContext != nullptr)
    {
        InputSubsystem->RemoveMappingContext(InputContext);
        InputSubsystem = nullptr;
    }
    Super::UnPossessed();
}

void AIbnCharacter::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
    if (InputSubsystem != nullptr && InputContext != nullptr)
    {
        InputSubsystem->RemoveMappingContext(InputContext);
        InputSubsystem = nullptr;
    }
    Super::EndPlay(EndPlayReason);
}

void AIbnCharacter::MoveForward(const FInputActionValue& Value)
{
    if (Controller != nullptr)
    {
        AddMovementInput(FRotationMatrix(FRotator(0.0f, Controller->GetControlRotation().Yaw, 0.0f)).GetUnitAxis(EAxis::X), Value.Get<float>());
    }
}

void AIbnCharacter::MoveRight(const FInputActionValue& Value)
{
    if (Controller != nullptr)
    {
        AddMovementInput(FRotationMatrix(FRotator(0.0f, Controller->GetControlRotation().Yaw, 0.0f)).GetUnitAxis(EAxis::Y), Value.Get<float>());
    }
}

void AIbnCharacter::MouseYaw(const FInputActionValue& Value) { AddControllerYawInput(Value.Get<float>() * Config.MouseSensitivity); }
void AIbnCharacter::MousePitch(const FInputActionValue& Value) { AddControllerPitchInput(Value.Get<float>() * Config.MouseSensitivity); }
void AIbnCharacter::PadYaw(const FInputActionValue& Value) { AddControllerYawInput(Value.Get<float>() * Config.GamepadLookRate * GetWorld()->GetDeltaSeconds()); }
void AIbnCharacter::PadPitch(const FInputActionValue& Value) { AddControllerPitchInput(Value.Get<float>() * Config.GamepadLookRate * GetWorld()->GetDeltaSeconds()); }
void AIbnCharacter::Zoom(const FInputActionValue& Value)
{
    WantedCameraDistance = FMath::Clamp(WantedCameraDistance - Value.Get<float>() * Config.ZoomStep, Config.CameraMin, Config.CameraMax);
}
void AIbnCharacter::StartRunning() { GetCharacterMovement()->MaxWalkSpeed = Config.RunSpeed; }
void AIbnCharacter::StopRunning() { GetCharacterMovement()->MaxWalkSpeed = Config.WalkSpeed; }
void AIbnCharacter::StartJump() { Jump(); }
void AIbnCharacter::StopJump() { StopJumping(); }

void AIbnCharacter::Tick(float DeltaSeconds)
{
    if (!bMeasureTick)
    {
        Super::Tick(DeltaSeconds);
        CameraBoom->TargetArmLength = FMath::FInterpTo(CameraBoom->TargetArmLength, WantedCameraDistance, DeltaSeconds, Config.ZoomLag);
        UpdateAnimation();
        return;
    }
    const uint64 StartedAt = FPlatformTime::Cycles64();
    Super::Tick(DeltaSeconds);
    CameraBoom->TargetArmLength = FMath::FInterpTo(CameraBoom->TargetArmLength, WantedCameraDistance, DeltaSeconds, Config.ZoomLag);
    UpdateAnimation();
    LastActorTickMs = FPlatformTime::ToMilliseconds64(FPlatformTime::Cycles64() - StartedAt);
}

void AIbnCharacter::UpdateAnimation()
{
    UAnimSingleNodeInstance* Anim = GetMesh()->GetSingleNodeInstance();
    if (Anim == nullptr) { return; }
    const bool bFalling = GetCharacterMovement()->IsFalling();
    if (bFalling && !bAnimationInAir)
    {
        GetMesh()->PlayAnimation(JumpAnimation, false);
        bAnimationInAir = true;
    }
    else if (bFalling && !Anim->IsPlaying())
    {
        GetMesh()->PlayAnimation(FallAnimation, true);
    }
    else if (!bFalling && bAnimationInAir)
    {
        GetMesh()->PlayAnimation(LocomotionAnimation, true);
        bAnimationInAir = false;
    }
    if (!bFalling && Anim->GetAnimationAsset() == LocomotionAnimation)
    {
        const FVector LocalVelocity = GetActorTransform().InverseTransformVectorNoScale(GetVelocity());
        const float Speed = static_cast<float>(GetVelocity().Size2D());
        const float Direction = FMath::RadiansToDegrees(FMath::Atan2(static_cast<float>(LocalVelocity.Y), static_cast<float>(LocalVelocity.X)));
        Anim->SetBlendSpacePosition(FVector(Direction, Speed, 0.0f));
    }
}
