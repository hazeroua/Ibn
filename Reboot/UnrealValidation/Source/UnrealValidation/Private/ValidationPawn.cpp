#include "ValidationPawn.h"

#include "Camera/CameraComponent.h"
#include "CollisionQueryParams.h"
#include "Engine/World.h"
#include "NiagaraComponent.h"
#include "NiagaraFunctionLibrary.h"
#include "NiagaraSystem.h"
#include "ValidationLog.h"

AValidationPawn::AValidationPawn()
{
	PrimaryActorTick.bCanEverTick = true;
	PrimaryActorTick.TickGroup = TG_PrePhysics;
	Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
	RootComponent = Camera;
	Camera->SetFieldOfView(75.0f);
	Camera->bConstrainAspectRatio = false;
	AutoPossessPlayer = EAutoReceiveInput::Disabled;
}

void AValidationPawn::BeginPlay()
{
	Super::BeginPlay();
	PlaceAtAngle(0.0, 0.0f);
}

void AValidationPawn::ConfigurePath(double InSpeedCmPerSecond, double InRadiusCm, double InHeightAboveGroundCm, double InPitchDegrees)
{
	SpeedCmPerSecond = InSpeedCmPerSecond;
	RadiusCm = InRadiusCm;
	HeightAboveGroundCm = InHeightAboveGroundCm;
	PitchDegrees = InPitchDegrees;
	PlaceAtAngle(Angle, 0.0f);
}

void AValidationPawn::SpawnParticles(const FString& SystemPath, int32 Count, double DistanceCm)
{
	if (Count <= 0 || Emitters.Num() > 0)
	{
		return;
	}
	UNiagaraSystem* System = LoadObject<UNiagaraSystem>(nullptr, *SystemPath);
	if (System == nullptr)
	{
		UE_LOG(LogValidation, Error, TEXT("Système Niagara introuvable : %s"), *SystemPath);
		return;
	}
	Emitters.Reserve(Count);
	for (int32 Index = 0; Index < Count; ++Index)
	{
		const double Around = (2.0 * PI * Index) / Count;
		const FVector Offset(DistanceCm * FMath::Cos(Around), DistanceCm * FMath::Sin(Around), -HeightAboveGroundCm * 0.8);
		UNiagaraComponent* Component = UNiagaraFunctionLibrary::SpawnSystemAttached(System, Camera, NAME_None, Offset, FRotator::ZeroRotator,
			EAttachLocation::KeepRelativeOffset, false, true, ENCPoolMethod::None, true);
		if (Component != nullptr)
		{
			Emitters.Add(Component);
		}
	}
}

bool AValidationPawn::TraceGround(const FVector2D& XY, double& OutZ) const
{
	const UWorld* World = GetWorld();
	if (World == nullptr)
	{
		return false;
	}
	FHitResult Hit;
	FCollisionQueryParams Params(SCENE_QUERY_STAT(ValidationGround), false, this);
	const FVector Start(XY.X, XY.Y, 1000000.0);
	const FVector End(XY.X, XY.Y, -1000000.0);
	if (World->LineTraceSingleByChannel(Hit, Start, End, ECC_WorldStatic, Params))
	{
		OutZ = Hit.ImpactPoint.Z;
		return true;
	}
	return false;
}

void AValidationPawn::PlaceAtAngle(double InAngle, float DeltaSeconds)
{
	const FVector2D XY(RadiusCm * FMath::Cos(InAngle), RadiusCm * FMath::Sin(InAngle));
	double GroundZ = 0.0;
	if (TraceGround(XY, GroundZ))
	{
		const double Target = GroundZ + HeightAboveGroundCm;
		if (!bHasGround || DeltaSeconds <= 0.0f)
		{
			CurrentZ = Target;
		}
		else
		{
			// Lissage exponentiel indépendant du pas de temps : la caméra ne saute pas sur chaque crête.
			const double Alpha = 1.0 - FMath::Exp(-4.0 * DeltaSeconds);
			CurrentZ = FMath::Max(Target - HeightAboveGroundCm * 0.5, CurrentZ + (Target - CurrentZ) * Alpha);
		}
		bHasGround = true;
	}
	const FVector Tangent(-FMath::Sin(InAngle), FMath::Cos(InAngle), 0.0);
	FRotator Rotation = Tangent.Rotation();
	Rotation.Pitch = PitchDegrees;
	SetActorLocationAndRotation(FVector(XY.X, XY.Y, CurrentZ), Rotation);
}

void AValidationPawn::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	if (!bMoving || RadiusCm <= 0.0)
	{
		PlaceAtAngle(Angle, DeltaSeconds);
		return;
	}
	const double Step = SpeedCmPerSecond * DeltaSeconds;
	Angle = FMath::Fmod(Angle + Step / RadiusCm, 2.0 * PI);
	TravelledCm += Step;
	PlaceAtAngle(Angle, DeltaSeconds);
}
