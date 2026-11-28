#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "ValidationGameMode.generated.h"

UCLASS()
class UNREALVALIDATION_API AValidationGameMode final : public AGameModeBase
{
    GENERATED_BODY()

public:
    virtual void StartPlay() override;
};
