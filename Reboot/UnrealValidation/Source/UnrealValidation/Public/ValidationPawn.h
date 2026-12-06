#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "ValidationPawn.generated.h"

class UCameraComponent;
class UNiagaraComponent;

/** Caméra automatique : cercle à vitesse constante au-dessus du relief, avec une couche de particules qui la suit. */
UCLASS()
class UNREALVALIDATION_API AValidationPawn : public APawn
{
	GENERATED_BODY()

public:
	AValidationPawn();

	/** Configure le trajet (appelé par le mode de jeu avant le premier déplacement). */
	void ConfigurePath(double InSpeedCmPerSecond, double InRadiusCm, double InHeightAboveGroundCm, double InPitchDegrees);

	/** Crée les émetteurs de particules autour de la caméra (nombre borné, créés une seule fois). */
	void SpawnParticles(const FString& SystemPath, int32 Count, double DistanceCm);

	/** Démarre ou arrête le déplacement. */
	void SetMoving(bool bInMoving) { bMoving = bInMoving; }

	/** Altitude du sol sous la caméra trouvée par la dernière recherche ; faux si aucun sol n'a encore été touché. */
	bool HasGround() const { return bHasGround; }

	/** Distance parcourue depuis le début du déplacement (cm). */
	double GetTravelledCm() const { return TravelledCm; }

	virtual void Tick(float DeltaSeconds) override;

protected:
	virtual void BeginPlay() override;

private:
	bool TraceGround(const FVector2D& XY, double& OutZ) const;
	void PlaceAtAngle(double Angle, float DeltaSeconds);

	UPROPERTY(VisibleAnywhere)
	TObjectPtr<UCameraComponent> Camera;

	UPROPERTY(Transient)
	TArray<TObjectPtr<UNiagaraComponent>> Emitters;

	double SpeedCmPerSecond = 7000.0;
	double RadiusCm = 175000.0;
	double HeightAboveGroundCm = 3000.0;
	double PitchDegrees = -12.0;
	double Angle = 0.0;
	double CurrentZ = 0.0;
	double TravelledCm = 0.0;
	bool bMoving = false;
	bool bHasGround = false;
};
