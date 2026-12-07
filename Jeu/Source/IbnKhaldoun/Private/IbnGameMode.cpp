#include "IbnGameMode.h"

#include "IbnCollisionSurvey.h"
#include "IbnLevelCatalog.h"
#include "IbnLog.h"
#include "IbnProbe.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"

void AIbnGameMode::StartPlay()
{
    Super::StartPlay();
    TArray<FIBNLevelEntry> Levels;
    FString DefaultLevel;
    FString Error;
    const FString CatalogPath = FPaths::Combine(FPaths::ProjectContentDir(), TEXT("Data/config/niveaux.json"));
    if (!FIBNLevelCatalog::Load(CatalogPath, Levels, DefaultLevel, Error))
    {
        UE_LOG(LogIbn, Fatal, TEXT("%s"), *Error);
        return;
    }
    FString RequestedLevel;
    if (!FParse::Value(FCommandLine::Get(), TEXT("Level="), RequestedLevel))
    {
        RequestedLevel = DefaultLevel;
    }
    const FIBNLevelEntry* Entry = FIBNLevelCatalog::Find(Levels, RequestedLevel);
    if (Entry == nullptr)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Niveau inconnu : %s"), *RequestedLevel);
        return;
    }
    const FString CurrentMap = GetWorld()->GetMapName();
    if (CurrentMap.EndsWith(TEXT("Bootstrap")))
    {
        UGameplayStatics::OpenLevel(this, FName(*Entry->Map));
        return;
    }
    if (!CurrentMap.EndsWith(FPaths::GetBaseFilename(Entry->Map)))
    {
        UE_LOG(LogIbn, Fatal, TEXT("Carte chargée %s différente du niveau demandé %s"), *CurrentMap, *Entry->Map);
        return;
    }
    UE_LOG(LogIbn, Display, TEXT("Niveau %s chargé depuis %s"), *Entry->Id, *Entry->Map);
    const bool bMeasure = FParse::Param(FCommandLine::Get(), TEXT("Measure"));
    const bool bSurvey = FParse::Param(FCommandLine::Get(), TEXT("CollisionSurvey"));
    if (bMeasure && bSurvey)
    {
        UE_LOG(LogIbn, Fatal, TEXT("-Measure et -CollisionSurvey sont exclusifs : un relevé de collisions fausserait les temps d'image."));
        return;
    }
    if (bMeasure)
    {
        GetWorld()->SpawnActor<AIbnProbe>(AIbnProbe::StaticClass(), FVector::ZeroVector, FRotator::ZeroRotator);
    }
    else if (bSurvey)
    {
        GetWorld()->SpawnActor<AIbnCollisionSurvey>(AIbnCollisionSurvey::StaticClass(), FVector::ZeroVector, FRotator::ZeroRotator);
    }
}
