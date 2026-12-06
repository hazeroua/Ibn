#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "ValidationGameMode.generated.h"

/** Mode de jeu de la porte U1 : caméra automatique et sonde de mesure, aucun contrôle joueur. */
UCLASS()
class UNREALVALIDATION_API AValidationGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	AValidationGameMode();
};
