#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "ValidationBuilderLibrary.generated.h"

class ALandscape;
class UMaterialInterface;
class UStaticMesh;
class UTexture2D;
class UWorld;

/** Fonctions C++ du constructeur de la porte U1, appelées depuis Python (unreal.ValidationBuilderLibrary). */
UCLASS()
class UValidationBuilderLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	/**
	 * Crée le Landscape saharien à partir de monde.json : relief déterministe, centré sur l'origine, découpé en proxies
	 * World Partition de « composants_par_proxy » composants de côté. Renvoie null (et journalise une erreur) si une donnée est invalide.
	 */
	UFUNCTION(BlueprintCallable, Category = "Validation")
	static ALandscape* CreateDesertLandscape(UWorld* World, const FString& MondeJsonPath, UMaterialInterface* Material);

	/** Pose la portée de chargement de toutes les grilles de streaming du niveau (cm). Renvoie le nombre de grilles modifiées. */
	UFUNCTION(BlueprintCallable, Category = "Validation")
	static int32 SetStreamingLoadingRange(UWorld* World, float RangeCm);

	/** Hauteur du relief généré (cm, repère du monde) au point (X, Y) en cm : sert aux tests de cohérence. */
	UFUNCTION(BlueprintCallable, Category = "Validation")
	static float GetDesertHeightCm(const FString& MondeJsonPath, float XCm, float YCm);

	/** Crée un maillage de rocher (icosphère déformée par du bruit), Nanite activé, enregistré dans PackagePath. */
	UFUNCTION(BlueprintCallable, Category = "Validation")
	static UStaticMesh* CreateRockMesh(const FString& PackagePath, int32 Seed, int32 Subdivisions, UMaterialInterface* Material);

	/** Répartit les rochers de monde.json en groupes d'instances, un acteur World Partition par case de la grille. Renvoie le nombre d'instances. */
	UFUNCTION(BlueprintCallable, Category = "Validation")
	static int32 PlaceRockGroups(UWorld* World, const FString& MondeJsonPath, UStaticMesh* Mesh);

	/**
	 * Crée une texture procédurale raccordable enregistrée dans PackagePath.
	 * Kind : 0 = couleur du sable, 1 = normale du sable, 2 = couleur de la roche.
	 */
	UFUNCTION(BlueprintCallable, Category = "Validation")
	static UTexture2D* CreateNoiseTexture(const FString& PackagePath, int32 Resolution, int32 Seed, int32 Kind);
};
