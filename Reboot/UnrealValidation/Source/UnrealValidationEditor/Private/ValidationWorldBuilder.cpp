#include "ValidationWorldBuilder.h"

#include "AssetRegistry/AssetRegistryModule.h"
#include "Components/HierarchicalInstancedStaticMeshComponent.h"
#include "Components/SkyLightComponent.h"
#include "EditorLoadingAndSavingUtils.h"
#include "Engine/DirectionalLight.h"
#include "Engine/ExponentialHeightFog.h"
#include "Engine/SkyAtmosphere.h"
#include "Engine/SkyLight.h"
#include "Engine/StaticMesh.h"
#include "Engine/StaticMeshSourceData.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Editor.h"
#include "FileHelpers.h"
#include "Landscape.h"
#include "LandscapeInfo.h"
#include "Materials/MaterialInterface.h"
#include "NiagaraActor.h"
#include "NiagaraComponent.h"
#include "NiagaraSystem.h"
#include "UObject/Package.h"
#include "WorldPartition/WorldPartition.h"

DEFINE_LOG_CATEGORY_STATIC(LogValidationBuilder, Log, All);

namespace
{
constexpr int32 VertexCount = 2017;
constexpr int32 ComponentCountPerAxis = 16;
constexpr int32 QuadsPerSection = 63;
constexpr int32 SectionsPerComponent = 2;
constexpr double VertexSpacingCm = 200.0;
constexpr double LandscapeSideMetres = 4032.0;
constexpr int32 RockCount = 1000;

uint16 ProceduralHeight(int32 X, int32 Y)
{
    const double WorldX = (static_cast<double>(X) - 1008.0) * 2.0;
    const double WorldY = (static_cast<double>(Y) - 1008.0) * 2.0;
    const double Dunes = FMath::Sin(WorldX * 0.018 + FMath::Sin(WorldY * 0.006) * 1.7) * 280.0;
    const double RidgeDistance = FMath::Sqrt(FMath::Square(WorldX - 650.0) + FMath::Square(WorldY + 500.0));
    const double Ridge = FMath::Max(0.0, 1.0 - RidgeDistance / 650.0) * 1100.0;
    return static_cast<uint16>(FMath::Clamp(32768.0 + Dunes + Ridge, 0.0, 65535.0));
}

ALandscape* BuildLandscape(UWorld* World, UMaterialInterface* Material)
{
    TArray<uint16> Heights;
    Heights.SetNumUninitialized(VertexCount * VertexCount);
    for (int32 Y = 0; Y < VertexCount; ++Y)
    {
        for (int32 X = 0; X < VertexCount; ++X) { Heights[Y * VertexCount + X] = ProceduralHeight(X, Y); }
    }
    TMap<FGuid, TArray<uint16>> HeightDataPerLayers;
    HeightDataPerLayers.Add(FGuid(), MoveTemp(Heights));
    TMap<FGuid, TArray<FLandscapeImportLayerInfo>> MaterialLayerDataPerLayers;

    ALandscape* Landscape = World->SpawnActor<ALandscape>();
    if (Landscape == nullptr) { UE_LOG(LogValidationBuilder, Error, TEXT("Impossible de créer le Landscape.")); return nullptr; }
    Landscape->SetActorLocation(FVector(-LandscapeSideMetres * 50.0, -LandscapeSideMetres * 50.0, 0.0));
    Landscape->SetActorScale3D(FVector(VertexSpacingCm, VertexSpacingCm, 100.0));
    Landscape->LandscapeMaterial = Material;
    Landscape->Import(
        FGuid::NewGuid(), 0, 0, VertexCount - 1, VertexCount - 1,
        SectionsPerComponent, QuadsPerSection, HeightDataPerLayers, nullptr,
        MaterialLayerDataPerLayers, ELandscapeImportAlphamapType::Additive);
    ULandscapeInfo::RecreateLandscapeInfo(World, true);
    Landscape->RegisterAllComponents();
    return Landscape;
}

bool BuildRockInstances(UWorld* World, UMaterialInterface* Material)
{
    UStaticMesh* BaseMesh = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Cube.Cube"));
    if (BaseMesh == nullptr) { UE_LOG(LogValidationBuilder, Error, TEXT("Maillage moteur Cube absent.")); return false; }
    UPackage* MeshPackage = CreatePackage(TEXT("/Game/Generated/SM_ProceduralRock"));
    UStaticMesh* RockMesh = DuplicateObject<UStaticMesh>(BaseMesh, MeshPackage, TEXT("SM_ProceduralRock"));
    if (RockMesh == nullptr) { UE_LOG(LogValidationBuilder, Error, TEXT("Duplication du rocher procédural impossible.")); return false; }
    RockMesh->GetNaniteSettings().bEnabled = true;
    if (RockMesh->GetNumSourceModels() < 2)
    {
        FStaticMeshSourceModel& Lod = RockMesh->AddSourceModel();
        Lod.ReductionSettings.PercentTriangles = 0.5f;
    }
    RockMesh->Build(false);
    RockMesh->MarkPackageDirty();
    FAssetRegistryModule::AssetCreated(RockMesh);
    AActor* Container = World->SpawnActor<AActor>();
    Container->SetActorLabel(TEXT("U1_Rocks_1000_HISM"));
    UHierarchicalInstancedStaticMeshComponent* Instances = NewObject<UHierarchicalInstancedStaticMeshComponent>(Container, TEXT("RockInstances"));
    Container->SetRootComponent(Instances);
    Container->AddInstanceComponent(Instances);
    Instances->SetStaticMesh(RockMesh);
    Instances->SetMaterial(0, Material);
    Instances->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Instances->RegisterComponent();
    Instances->PreAllocateInstancesMemory(RockCount);
    FRandomStream Random(109);
    for (int32 Index = 0; Index < RockCount; ++Index)
    {
        const double Radius = FMath::Sqrt(Random.GetFraction()) * 190000.0;
        const double Angle = Random.GetFraction() * 2.0 * PI;
        const FVector Location(Radius * FMath::Cos(Angle), Radius * FMath::Sin(Angle), 400.0);
        const FRotator Rotation(0.0, Random.FRandRange(0.0f, 360.0f), 0.0);
        const float Scale = Random.FRandRange(0.7f, 3.5f);
        Instances->AddInstance(FTransform(Rotation, Location, FVector(Scale, Scale * 0.75f, Scale * 0.55f)), true);
    }
    return Instances->GetInstanceCount() == RockCount;
}

bool BuildNiagara(UWorld* World)
{
    const TCHAR* Candidates[] = {
        TEXT("/Niagara/DefaultAssets/Templates/Systems/NS_Fountain.NS_Fountain"),
        TEXT("/Niagara/DefaultAssets/Templates/SystemFountain.SystemFountain"),
        TEXT("/Niagara/DefaultAssets/DefaultSystem.DefaultSystem")
    };
    UNiagaraSystem* System = nullptr;
    for (const TCHAR* Candidate : Candidates)
    {
        System = LoadObject<UNiagaraSystem>(nullptr, Candidate);
        if (System != nullptr) { break; }
    }
    if (System == nullptr)
    {
        UE_LOG(LogValidationBuilder, Error, TEXT("Aucun système Niagara moteur utilisable. Le prototype refuse une fausse couche de particules."));
        return false;
    }
    ANiagaraActor* NiagaraActor = World->SpawnActor<ANiagaraActor>(FVector(0.0, 0.0, 3000.0), FRotator::ZeroRotator);
    NiagaraActor->SetActorLabel(TEXT("U1_Deterministic_Dust_Layer"));
    NiagaraActor->GetNiagaraComponent()->SetAsset(System);
    NiagaraActor->GetNiagaraComponent()->SetRandomSeedOffset(109);
    NiagaraActor->GetNiagaraComponent()->Activate(true);
    return true;
}

void BuildAtmosphere(UWorld* World)
{
    ADirectionalLight* Sun = World->SpawnActor<ADirectionalLight>(FVector::ZeroVector, FRotator(-35.0, -25.0, 0.0));
    Sun->SetActorLabel(TEXT("U1_Sun"));
    Sun->GetLightComponent()->SetIntensity(9.0f);
    AExponentialHeightFog* Fog = World->SpawnActor<AExponentialHeightFog>();
    Fog->SetActorLabel(TEXT("U1_Dry_Height_Fog"));
    Fog->GetComponent()->SetFogDensity(0.006f);
    ASkyAtmosphere* Sky = World->SpawnActor<ASkyAtmosphere>();
    Sky->SetActorLabel(TEXT("U1_Sky_Atmosphere"));
    ASkyLight* SkyLight = World->SpawnActor<ASkyLight>();
    SkyLight->SetActorLabel(TEXT("U1_SkyLight"));
    SkyLight->GetLightComponent()->SetMobility(EComponentMobility::Movable);
    SkyLight->GetLightComponent()->SetIntensity(0.7f);
}
}

bool UValidationWorldBuilder::BuildValidationWorld()
{
    static_assert(ComponentCountPerAxis * SectionsPerComponent * QuadsPerSection + 1 == VertexCount);
    UWorld* World = UEditorLoadingAndSavingUtils::NewBlankMap(false);
    if (World == nullptr) { UE_LOG(LogValidationBuilder, Error, TEXT("Création du monde vide impossible.")); return false; }
    UMaterialInterface* Material = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Generated/M_ProceduralSand.M_ProceduralSand"));
    if (Material == nullptr) { UE_LOG(LogValidationBuilder, Error, TEXT("Matériau 2K procédural absent.")); return false; }
    ALandscape* Landscape = BuildLandscape(World, Material);
    if (Landscape == nullptr || !BuildRockInstances(World, Material) || !BuildNiagara(World)) { return false; }
    BuildAtmosphere(World);
    const FString MapPath = TEXT("/Game/Generated/U1Validation");
    if (!UEditorLoadingAndSavingUtils::SaveMap(World, MapPath))
    {
        UE_LOG(LogValidationBuilder, Error, TEXT("Sauvegarde de %s impossible."), *MapPath);
        return false;
    }
    UE_LOG(LogValidationBuilder, Display, TEXT("Monde U1 construit : %.0f m, 2 m/sommet, %d composants, %d rochers."), LandscapeSideMetres, ComponentCountPerAxis * ComponentCountPerAxis, RockCount);
    return true;
}

bool UValidationWorldBuilder::ValidateWorldPartition()
{
    UWorld* World = GEditor != nullptr ? GEditor->GetEditorWorldContext().World() : nullptr;
    if (World == nullptr)
    {
        UE_LOG(LogValidationBuilder, Error, TEXT("Monde éditeur absent pendant la validation World Partition."));
        return false;
    }
    if (World->GetWorldPartition() == nullptr)
    {
        UE_LOG(LogValidationBuilder, Error, TEXT("World Partition n'est pas actif sur la carte U1 convertie."));
        return false;
    }
    UE_LOG(LogValidationBuilder, Display, TEXT("World Partition confirmé sur la carte U1."));
    return true;
}
