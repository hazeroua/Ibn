#include "IbnPlayerConfig.h"

#include "Dom/JsonObject.h"
#include "InputCoreTypes.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
bool Number(const TSharedPtr<FJsonObject>& Object, const TCHAR* Key, double Min, double Max, float& Out)
{
    double Value = 0.0;
    if (!Object.IsValid() || !Object->TryGetNumberField(Key, Value) || !FMath::IsFinite(Value) || Value < Min || Value > Max)
    {
        return false;
    }
    Out = static_cast<float>(Value);
    return true;
}
}

bool FIBNPlayerConfig::Load(const FString& Path, FIBNPlayerConfig& Out, FString& Error)
{
    Out = FIBNPlayerConfig();
    Error.Reset();
    FString Source;
    if (!FFileHelper::LoadFileToString(Source, *Path))
    {
        Error = FString::Printf(TEXT("Paramètres joueur illisibles : %s"), *Path);
        return false;
    }
    TSharedPtr<FJsonObject> Root;
    if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Source), Root) || !Root.IsValid())
    {
        Error = TEXT("JSON du joueur invalide.");
        return false;
    }
    int32 Schema = 0;
    const TSharedPtr<FJsonObject>* Movement = nullptr;
    const TSharedPtr<FJsonObject>* Camera = nullptr;
    const TArray<TSharedPtr<FJsonValue>>* Inputs = nullptr;
    if (!Root->TryGetNumberField(TEXT("schema_version"), Schema) || Schema != 1
        || !Root->TryGetObjectField(TEXT("locomotion"), Movement) || Movement == nullptr
        || !Root->TryGetObjectField(TEXT("camera"), Camera) || Camera == nullptr
        || !Root->TryGetArrayField(TEXT("entrees"), Inputs) || Inputs == nullptr || Inputs->IsEmpty() || Inputs->Num() > 32)
    {
        Error = TEXT("Schéma du joueur incomplet ou inconnu.");
        return false;
    }
    if (!Number(*Movement, TEXT("marche_cm_s"), 50, 1000, Out.WalkSpeed)
        || !Number(*Movement, TEXT("course_cm_s"), 50, 2000, Out.RunSpeed)
        || !Number(*Movement, TEXT("acceleration_cm_s2"), 100, 10000, Out.Acceleration)
        || !Number(*Movement, TEXT("freinage_cm_s2"), 100, 10000, Out.Braking)
        || !Number(*Movement, TEXT("rotation_deg_s"), 30, 1440, Out.RotationRate)
        || !Number(*Movement, TEXT("saut_cm_s"), 100, 1500, Out.JumpSpeed)
        || !Number(*Movement, TEXT("controle_aerien"), 0, 1, Out.AirControl)
        || !Number(*Movement, TEXT("pente_max_deg"), 0, 60, Out.MaxSlope)
        || !Number(*Movement, TEXT("marche_max_cm"), 0, 75, Out.MaxStep)
        || !Number(*Movement, TEXT("capsule_rayon_cm"), 20, 100, Out.CapsuleRadius)
        || !Number(*Movement, TEXT("capsule_demi_hauteur_cm"), 60, 200, Out.CapsuleHalfHeight)
        || !Number(*Camera, TEXT("distance_cm"), 100, 1000, Out.CameraDistance)
        || !Number(*Camera, TEXT("distance_min_cm"), 50, 1000, Out.CameraMin)
        || !Number(*Camera, TEXT("distance_max_cm"), 100, 1500, Out.CameraMax)
        || !Number(*Camera, TEXT("pas_zoom_cm"), 1, 200, Out.ZoomStep)
        || !Number(*Camera, TEXT("lissage_position"), 1, 50, Out.CameraLag)
        || !Number(*Camera, TEXT("lissage_rotation"), 1, 50, Out.RotationLag)
        || !Number(*Camera, TEXT("lissage_zoom"), 1, 50, Out.ZoomLag)
        || !Number(*Camera, TEXT("sonde_cm"), 4, 50, Out.CameraProbe)
        || !Number(Root, TEXT("sensibilite_souris"), 0.001, 2, Out.MouseSensitivity)
        || !Number(Root, TEXT("vitesse_regard_manette_deg_s"), 10, 720, Out.GamepadLookRate)
        || Out.RunSpeed < Out.WalkSpeed || Out.CameraMin > Out.CameraDistance || Out.CameraDistance > Out.CameraMax
        || Out.CapsuleHalfHeight < Out.CapsuleRadius)
    {
        Error = TEXT("Valeurs de locomotion ou caméra absentes ou incohérentes.");
        return false;
    }
    static const TSet<FName> AllowedActions = {
        TEXT("avancer"), TEXT("droite"), TEXT("regard_souris_x"), TEXT("regard_souris_y"),
        TEXT("regard_manette_x"), TEXT("regard_manette_y"), TEXT("courir"), TEXT("sauter"), TEXT("zoom")
    };
    TSet<FName> SeenActions;
    TSet<FKey> SeenKeys;
    Out.Bindings.Reserve(Inputs->Num());
    for (const TSharedPtr<FJsonValue>& Item : *Inputs)
    {
        const TSharedPtr<FJsonObject> Entry = Item.IsValid() ? Item->AsObject() : nullptr;
        FString ActionName;
        FString KeyName;
        float Scale = 0.0f;
        if (!Entry.IsValid() || !Entry->TryGetStringField(TEXT("action"), ActionName)
            || !Entry->TryGetStringField(TEXT("touche"), KeyName)
            || !Number(Entry, TEXT("echelle"), -2, 2, Scale) || FMath::IsNearlyZero(Scale))
        {
            Error = TEXT("Entrée joueur invalide.");
            return false;
        }
        const FName Action(*ActionName);
        const FKey Key{FName(*KeyName)};
        if (!AllowedActions.Contains(Action) || !Key.IsValid() || SeenKeys.Contains(Key))
        {
            Error = FString::Printf(TEXT("Action ou touche inconnue ou dupliquée : %s / %s"), *ActionName, *KeyName);
            return false;
        }
        SeenActions.Add(Action);
        SeenKeys.Add(Key);
        Out.Bindings.Add({ Action, Key, Scale });
    }
    if (SeenActions.Num() != AllowedActions.Num())
    {
        Error = TEXT("Actions obligatoires manquantes.");
        return false;
    }
    return true;
}
