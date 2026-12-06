#pragma once

#include "CoreMinimal.h"

struct FIBNLevelEntry
{
    FString Id;
    FString Map;
};

// Le catalogue est lu au démarrage, jamais sur le chemin par image.
class IBNKHALDOUN_API FIBNLevelCatalog
{
public:
    static bool Load(const FString& FilePath, TArray<FIBNLevelEntry>& OutLevels, FString& OutDefaultLevel, FString& OutError);
    static const FIBNLevelEntry* Find(const TArray<FIBNLevelEntry>& Levels, const FString& Id);
};
