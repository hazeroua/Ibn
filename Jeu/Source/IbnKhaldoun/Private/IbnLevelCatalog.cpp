#include "IbnLevelCatalog.h"

#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
bool RequiredString(const TSharedPtr<FJsonObject>& Object, const TCHAR* Key, FString& OutValue)
{
    return Object.IsValid() && Object->TryGetStringField(Key, OutValue) && !OutValue.IsEmpty();
}
}

bool FIBNLevelCatalog::Load(const FString& FilePath, TArray<FIBNLevelEntry>& OutLevels, FString& OutDefaultLevel, FString& OutError)
{
    OutLevels.Reset();
    OutDefaultLevel.Reset();
    OutError.Reset();
    FString Source;
    if (!FFileHelper::LoadFileToString(Source, *FilePath))
    {
        OutError = FString::Printf(TEXT("Catalogue illisible : %s"), *FilePath);
        return false;
    }
    TSharedPtr<FJsonObject> Root;
    if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Source), Root) || !Root.IsValid())
    {
        OutError = TEXT("Catalogue JSON invalide.");
        return false;
    }
    int32 SchemaVersion = 0;
    if (!Root->TryGetNumberField(TEXT("schema_version"), SchemaVersion) || SchemaVersion != 1)
    {
        OutError = TEXT("Version du catalogue absente ou inconnue.");
        return false;
    }
    if (!RequiredString(Root, TEXT("default_level"), OutDefaultLevel))
    {
        OutError = TEXT("default_level est obligatoire.");
        return false;
    }
    const TArray<TSharedPtr<FJsonValue>>* Items = nullptr;
    if (!Root->TryGetArrayField(TEXT("levels"), Items) || Items == nullptr || Items->IsEmpty())
    {
        OutError = TEXT("levels doit être un tableau non vide.");
        return false;
    }
    OutLevels.Reserve(Items->Num());
    TSet<FString> SeenIds;
    for (const TSharedPtr<FJsonValue>& Item : *Items)
    {
        const TSharedPtr<FJsonObject> Object = Item.IsValid() ? Item->AsObject() : nullptr;
        FIBNLevelEntry Entry;
        if (!RequiredString(Object, TEXT("id"), Entry.Id) || !RequiredString(Object, TEXT("map"), Entry.Map))
        {
            OutError = TEXT("Chaque niveau exige id et map non vides.");
            OutLevels.Reset();
            return false;
        }
        if (SeenIds.Contains(Entry.Id) || !(Entry.Map.StartsWith(TEXT("/Game/Maps/")) || Entry.Map.StartsWith(TEXT("/Game/Niveaux/"))))
        {
            OutError = FString::Printf(TEXT("Niveau dupliqué ou chemin de carte interdit : %s"), *Entry.Id);
            OutLevels.Reset();
            return false;
        }
        SeenIds.Add(Entry.Id);
        OutLevels.Add(MoveTemp(Entry));
    }
    if (Find(OutLevels, OutDefaultLevel) == nullptr)
    {
        OutError = TEXT("default_level ne correspond à aucun niveau.");
        OutLevels.Reset();
        return false;
    }
    return true;
}

const FIBNLevelEntry* FIBNLevelCatalog::Find(const TArray<FIBNLevelEntry>& Levels, const FString& Id)
{
    return Levels.FindByPredicate([&Id](const FIBNLevelEntry& Entry) { return Entry.Id == Id; });
}
