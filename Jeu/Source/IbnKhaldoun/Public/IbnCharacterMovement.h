#pragma once

#include "CoreMinimal.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "IbnCharacterMovement.generated.h"

UCLASS()
class IBNKHALDOUN_API UIbnCharacterMovement final : public UCharacterMovementComponent
{
    GENERATED_BODY()

public:
    virtual void BeginPlay() override;
    virtual void TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction) override;
    double GetLastTickMs() const { return LastTickMs; }

private:
    double LastTickMs = 0.0;
    bool bMeasureTick = false;
};
