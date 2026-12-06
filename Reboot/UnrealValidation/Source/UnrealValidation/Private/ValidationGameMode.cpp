#include "ValidationGameMode.h"

#include "GameFramework/HUD.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/SpectatorPawn.h"
#include "ValidationPawn.h"

AValidationGameMode::AValidationGameMode()
{
	DefaultPawnClass = AValidationPawn::StaticClass();
	PlayerControllerClass = APlayerController::StaticClass();
	HUDClass = AHUD::StaticClass();
	SpectatorClass = ASpectatorPawn::StaticClass();
}
