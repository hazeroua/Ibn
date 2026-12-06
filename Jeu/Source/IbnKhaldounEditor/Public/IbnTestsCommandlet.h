#pragma once

#include "CoreMinimal.h"
#include "Commandlets/Commandlet.h"
#include "IbnTestsCommandlet.generated.h"

UCLASS()
class UIbnTestsCommandlet final : public UCommandlet
{
    GENERATED_BODY()

public:
    virtual int32 Main(const FString& Params) override;
};
