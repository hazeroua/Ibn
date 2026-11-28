#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "ValidationWorldBuilder.generated.h"

UCLASS()
class UNREALVALIDATIONEDITOR_API UValidationWorldBuilder final : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()

public:
    UFUNCTION(BlueprintCallable, Category = "Ibn Validation")
    static bool BuildValidationWorld();

    UFUNCTION(BlueprintCallable, Category = "Ibn Validation")
    static bool ValidateWorldPartition();
};
