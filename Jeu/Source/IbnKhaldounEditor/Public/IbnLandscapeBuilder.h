#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "IbnLandscapeBuilder.generated.h"

class ALandscape;
class ULandscapeLayerInfoObject;
class UMaterial;
class UMaterialInterface;
class UWorld;

/** Fonctions C++ des constructeurs de terrain, appelées depuis Python (unreal.IbnLandscapeBuilder). Aucune logique de jeu. */
UCLASS()
class UIbnLandscapeBuilder : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()

public:
    /** Crée (ou recharge) l'objet de couche de poids LayerName dans PackagePath. */
    UFUNCTION(BlueprintCallable, Category = "Ibn|Terrain")
    static ULandscapeLayerInfoObject* CreateLayerInfo(const FString& PackagePath, const FString& LayerName);

    /**
     * Construit le matériau du sol à partir de Data/sahara/sols.json : un mélange de couches de poids par sol,
     * texture proche et texture lointaine pour casser la répétition, échantillonneurs partagés.
     */
    UFUNCTION(BlueprintCallable, Category = "Ibn|Terrain")
    static UMaterial* CreateGroundMaterial(const FString& PackagePath, const FString& SolsJsonPath);

    /**
     * Construit le Landscape du Sahara : relief et poids générés par FSaharaRelief, contrôle de qualité bloquant,
     * import, découpage en proxies World Partition, écriture des hauteurs et des poids affichés, vérifications.
     * Renvoie null (et journalise une erreur) au moindre écart. OutReport reçoit un rapport JSON.
     */
    UFUNCTION(BlueprintCallable, Category = "Ibn|Terrain")
    static ALandscape* BuildSaharaLandscape(UWorld* World, const FString& ReliefJsonPath, UMaterialInterface* Material,
        const TArray<ULandscapeLayerInfoObject*>& LayerInfos, FString& OutReport);

    /** Hauteur du relief généré (cm, repère du monde) au point (X, Y) en cm. */
    UFUNCTION(BlueprintCallable, Category = "Ibn|Terrain")
    static float GetSaharaHeightCm(const FString& ReliefJsonPath, float XCm, float YCm);
};
