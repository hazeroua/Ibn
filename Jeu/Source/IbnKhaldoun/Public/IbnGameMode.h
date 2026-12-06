#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "IbnGameMode.generated.h"

UCLASS()
class IBNKHALDOUN_API AIbnGameMode final : public AGameModeBase
{
    GENERATED_BODY()

public:
    virtual void StartPlay() override;
};
