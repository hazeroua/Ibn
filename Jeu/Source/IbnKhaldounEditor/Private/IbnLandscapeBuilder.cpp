#include "IbnLandscapeBuilder.h"

#include "AssetRegistry/AssetRegistryModule.h"
#include "Dom/JsonObject.h"
#include "Engine/Texture2D.h"
#include "Engine/World.h"
#include "HAL/PlatformTime.h"
#include "Landscape.h"
#include "LandscapeComponent.h"
#include "LandscapeDataAccess.h"
#include "LandscapeEdit.h"
#include "LandscapeInfo.h"
#include "LandscapeLayerInfoObject.h"
#include "LandscapeProxy.h"
#include "LandscapeStreamingProxy.h"
#include "LandscapeSubsystem.h"
#include "MaterialEditingLibrary.h"
#include "Materials/Material.h"
#include "Materials/MaterialExpressionComponentMask.h"
#include "Materials/MaterialExpressionConstant.h"
#include "Materials/MaterialExpressionConstant3Vector.h"
#include "Materials/MaterialExpressionDivide.h"
#include "Materials/MaterialExpressionLandscapeLayerBlend.h"
#include "Materials/MaterialExpressionLinearInterpolate.h"
#include "Materials/MaterialExpressionMultiply.h"
#include "Materials/MaterialExpressionPixelDepth.h"
#include "Materials/MaterialExpressionSaturate.h"
#include "Materials/MaterialExpressionSubtract.h"
#include "Materials/MaterialExpressionTextureSample.h"
#include "Materials/MaterialExpressionWorldPosition.h"
#include "Misc/FileHelper.h"
#include "SaharaRelief.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"
#include "UObject/Package.h"

DEFINE_LOG_CATEGORY_STATIC(LogIbnTerrain, Log, All);

namespace
{
UPackage* NewAssetPackage(const FString& PackagePath)
{
    if (FindPackage(nullptr, *PackagePath) != nullptr || FPackageName::DoesPackageExist(PackagePath))
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("Asset déjà présent : %s (le constructeur doit partir d'un dossier vide)"), *PackagePath);
        return nullptr;
    }
    UPackage* Package = CreatePackage(*PackagePath);
    if (Package != nullptr)
    {
        Package->FullyLoad();
    }
    return Package;
}

TSharedPtr<FJsonObject> ReadJson(const FString& Path)
{
    FString Text;
    TSharedPtr<FJsonObject> Root;
    if (!FFileHelper::LoadFileToString(Text, *Path) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid())
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("JSON illisible ou invalide : %s"), *Path);
        return nullptr;
    }
    return Root;
}

template <typename T>
T* Expression(UMaterial* Material, int32 X, int32 Y)
{
    return Cast<T>(UMaterialEditingLibrary::CreateMaterialExpression(Material, T::StaticClass(), X, Y));
}

bool Connect(UMaterialExpression* From, const TCHAR* Output, UMaterialExpression* To, const TCHAR* Input)
{
    if (!UMaterialEditingLibrary::ConnectMaterialExpressions(From, Output, To, Input))
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("Liaison de matériau impossible vers l'entrée %s"), Input);
        return false;
    }
    return true;
}

FNameProperty* LayerNameProperty()
{
    return CastField<FNameProperty>(ULandscapeLayerInfoObject::StaticClass()->FindPropertyByName(TEXT("LayerName")));
}

FName LayerNameOf(const ULandscapeLayerInfoObject* Info)
{
    const FNameProperty* Property = LayerNameProperty();
    return Property != nullptr && Info != nullptr ? Property->GetPropertyValue_InContainer(Info) : NAME_None;
}

FString ObjectPath(const FString& PackagePath)
{
    return PackagePath + TEXT(".") + FPackageName::GetShortName(PackagePath);
}

struct FGroundLayer
{
    FString Name;
    UTexture2D* Color = nullptr;
    UTexture2D* Normal = nullptr;
    double TileM = 0.0;
    double FarTileM = 0.0;
    FLinearColor Tint;
    double Roughness = 0.0;
};
}

ULandscapeLayerInfoObject* UIbnLandscapeBuilder::CreateLayerInfo(const FString& PackagePath, const FString& LayerName)
{
    FNameProperty* NameProperty = LayerNameProperty();
    if (NameProperty == nullptr || LayerName.IsEmpty())
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("CreateLayerInfo : nom de couche vide ou propriété LayerName introuvable"));
        return nullptr;
    }
    UPackage* Package = NewAssetPackage(PackagePath);
    if (Package == nullptr)
    {
        return nullptr;
    }
    ULandscapeLayerInfoObject* Info = NewObject<ULandscapeLayerInfoObject>(Package, FName(*FPackageName::GetShortName(PackagePath)), RF_Public | RF_Standalone | RF_Transactional);
    NameProperty->SetPropertyValue_InContainer(Info, FName(*LayerName));
    Info->SetBlendMethod(ELandscapeTargetLayerBlendMethod::FinalWeightBlending, false);
    FAssetRegistryModule::AssetCreated(Info);
    Package->MarkPackageDirty();
    return Info;
}

UMaterial* UIbnLandscapeBuilder::CreateGroundMaterial(const FString& PackagePath, const FString& SolsJsonPath)
{
    const TSharedPtr<FJsonObject> Root = ReadJson(SolsJsonPath);
    if (!Root.IsValid())
    {
        return nullptr;
    }
    FString Folder;
    const TArray<TSharedPtr<FJsonValue>>* Fade = nullptr;
    const TArray<TSharedPtr<FJsonValue>>* LayerValues = nullptr;
    double Flattening = 0.0;
    int32 Schema = 0;
    if (!Root->TryGetNumberField(TEXT("schema_version"), Schema) || Schema != 1 || !Root->TryGetStringField(TEXT("dossier_textures"), Folder)
        || !Root->TryGetArrayField(TEXT("distance_fondu_m"), Fade) || Fade == nullptr || Fade->Num() != 2
        || !Root->TryGetNumberField(TEXT("aplatissement_normale_lointaine"), Flattening) || Flattening < 0.0 || Flattening > 1.0
        || !Root->TryGetArrayField(TEXT("couches"), LayerValues) || LayerValues == nullptr || LayerValues->Num() != static_cast<int32>(ESaharaLayer::Count))
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("sols.json incomplet : schema_version, dossier_textures, distance_fondu_m, aplatissement_normale_lointaine, 4 couches"));
        return nullptr;
    }
    const double FadeNearM = (*Fade)[0]->AsNumber();
    const double FadeFarM = (*Fade)[1]->AsNumber();
    if (FadeNearM < 0.0 || FadeFarM <= FadeNearM)
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("sols.json : distance_fondu_m doit être croissante"));
        return nullptr;
    }
    TArray<FGroundLayer> Layers;
    for (const TSharedPtr<FJsonValue>& Value : *LayerValues)
    {
        const TSharedPtr<FJsonObject> Item = Value.IsValid() ? Value->AsObject() : nullptr;
        FGroundLayer& L = Layers.AddDefaulted_GetRef();
        const TArray<TSharedPtr<FJsonValue>>* Tint = nullptr;
        if (!Item.IsValid() || !Item->TryGetStringField(TEXT("nom"), L.Name) || !Item->TryGetNumberField(TEXT("taille_motif_m"), L.TileM)
            || !Item->TryGetNumberField(TEXT("taille_lointaine_m"), L.FarTileM) || !Item->TryGetNumberField(TEXT("rugosite"), L.Roughness)
            || !Item->TryGetArrayField(TEXT("teinte"), Tint) || Tint == nullptr || Tint->Num() != 3 || L.TileM <= 0.0 || L.FarTileM <= L.TileM
            || L.Roughness < 0.0 || L.Roughness > 1.0)
        {
            UE_LOG(LogIbnTerrain, Error, TEXT("sols.json : couche incomplète ou hors bornes"));
            return nullptr;
        }
        L.Tint = FLinearColor(static_cast<float>((*Tint)[0]->AsNumber()), static_cast<float>((*Tint)[1]->AsNumber()), static_cast<float>((*Tint)[2]->AsNumber()));
        const FString Base = Folder / TEXT("T_") + L.Name;
        L.Color = LoadObject<UTexture2D>(nullptr, *ObjectPath(Base + TEXT("_C")));
        L.Normal = LoadObject<UTexture2D>(nullptr, *ObjectPath(Base + TEXT("_N")));
        if (L.Color == nullptr || L.Normal == nullptr)
        {
            UE_LOG(LogIbnTerrain, Error, TEXT("Textures absentes pour la couche %s (%s_C, %s_N) : lancer l'import des ressources"), *L.Name, *Base, *Base);
            return nullptr;
        }
    }

    UPackage* Package = NewAssetPackage(PackagePath);
    if (Package == nullptr)
    {
        return nullptr;
    }
    UMaterial* Material = NewObject<UMaterial>(Package, FName(*FPackageName::GetShortName(PackagePath)), RF_Public | RF_Standalone | RF_Transactional);
    FAssetRegistryModule::AssetCreated(Material);

    // Coordonnées partagées : position horizontale du monde et facteur d'éloignement (0 près, 1 loin).
    UMaterialExpressionWorldPosition* Position = Expression<UMaterialExpressionWorldPosition>(Material, -2400, 0);
    UMaterialExpressionComponentMask* XY = Expression<UMaterialExpressionComponentMask>(Material, -2200, 0);
    XY->R = 1;
    XY->G = 1;
    XY->B = 0;
    XY->A = 0;
    UMaterialExpressionPixelDepth* Depth = Expression<UMaterialExpressionPixelDepth>(Material, -2400, -300);
    UMaterialExpressionSubtract* DepthOffset = Expression<UMaterialExpressionSubtract>(Material, -2200, -300);
    DepthOffset->ConstB = static_cast<float>(FadeNearM * 100.0);
    UMaterialExpressionDivide* DepthScale = Expression<UMaterialExpressionDivide>(Material, -2000, -300);
    DepthScale->ConstB = static_cast<float>((FadeFarM - FadeNearM) * 100.0);
    UMaterialExpressionSaturate* Far = Expression<UMaterialExpressionSaturate>(Material, -1800, -300);
    if (!Connect(Position, TEXT(""), XY, TEXT("")) || !Connect(Depth, TEXT(""), DepthOffset, TEXT("A")) || !Connect(DepthOffset, TEXT(""), DepthScale, TEXT("A"))
        || !Connect(DepthScale, TEXT(""), Far, TEXT("")))
    {
        return nullptr;
    }

    UMaterialExpressionLandscapeLayerBlend* ColorBlend = Expression<UMaterialExpressionLandscapeLayerBlend>(Material, 400, -200);
    UMaterialExpressionLandscapeLayerBlend* NormalBlend = Expression<UMaterialExpressionLandscapeLayerBlend>(Material, 400, 400);
    UMaterialExpressionLandscapeLayerBlend* RoughBlend = Expression<UMaterialExpressionLandscapeLayerBlend>(Material, 400, 1000);
    for (int32 Index = 0; Index < Layers.Num(); ++Index)
    {
        const FGroundLayer& L = Layers[Index];
        const int32 Row = Index * 600 - 900;
        UMaterialExpressionDivide* NearUV = Expression<UMaterialExpressionDivide>(Material, -1600, Row);
        NearUV->ConstB = static_cast<float>(L.TileM * 100.0);
        UMaterialExpressionDivide* FarUV = Expression<UMaterialExpressionDivide>(Material, -1600, Row + 200);
        FarUV->ConstB = static_cast<float>(L.FarTileM * 100.0);
        UMaterialExpressionTextureSample* NearColor = Expression<UMaterialExpressionTextureSample>(Material, -1300, Row);
        UMaterialExpressionTextureSample* FarColor = Expression<UMaterialExpressionTextureSample>(Material, -1300, Row + 200);
        UMaterialExpressionTextureSample* Normal = Expression<UMaterialExpressionTextureSample>(Material, -1300, Row + 400);
        for (UMaterialExpressionTextureSample* Sample : { NearColor, FarColor, Normal })
        {
            Sample->SamplerSource = SSM_Wrap_WorldGroupSettings;
        }
        NearColor->Texture = L.Color;
        FarColor->Texture = L.Color;
        NearColor->SamplerType = SAMPLERTYPE_Color;
        FarColor->SamplerType = SAMPLERTYPE_Color;
        Normal->Texture = L.Normal;
        Normal->SamplerType = SAMPLERTYPE_Normal;
        UMaterialExpressionLinearInterpolate* Mix = Expression<UMaterialExpressionLinearInterpolate>(Material, -1000, Row);
        UMaterialExpressionMultiply* Tinted = Expression<UMaterialExpressionMultiply>(Material, -800, Row);
        UMaterialExpressionConstant3Vector* Tint = Expression<UMaterialExpressionConstant3Vector>(Material, -1000, Row + 150);
        Tint->Constant = L.Tint;
        UMaterialExpressionConstant* Rough = Expression<UMaterialExpressionConstant>(Material, -800, Row + 400);
        Rough->R = static_cast<float>(L.Roughness);
        if (!Connect(XY, TEXT(""), NearUV, TEXT("A")) || !Connect(XY, TEXT(""), FarUV, TEXT("A")) || !Connect(NearUV, TEXT(""), NearColor, TEXT("UVs"))
            || !Connect(FarUV, TEXT(""), FarColor, TEXT("UVs")) || !Connect(NearUV, TEXT(""), Normal, TEXT("UVs")) || !Connect(NearColor, TEXT("RGB"), Mix, TEXT("A"))
            || !Connect(FarColor, TEXT("RGB"), Mix, TEXT("B")) || !Connect(Far, TEXT(""), Mix, TEXT("Alpha")) || !Connect(Mix, TEXT(""), Tinted, TEXT("A"))
            || !Connect(Tint, TEXT(""), Tinted, TEXT("B")))
        {
            return nullptr;
        }
        const FName LayerName(*L.Name);
        FLayerBlendInput& ColorInput = ColorBlend->Layers.AddDefaulted_GetRef();
        ColorInput.LayerName = LayerName;
        ColorInput.BlendType = LB_WeightBlend;
        ColorInput.LayerInput.Connect(0, Tinted);
        FLayerBlendInput& NormalInput = NormalBlend->Layers.AddDefaulted_GetRef();
        NormalInput.LayerName = LayerName;
        NormalInput.BlendType = LB_WeightBlend;
        NormalInput.LayerInput.Connect(0, Normal);
        FLayerBlendInput& RoughInput = RoughBlend->Layers.AddDefaulted_GetRef();
        RoughInput.LayerName = LayerName;
        RoughInput.BlendType = LB_WeightBlend;
        RoughInput.LayerInput.Connect(0, Rough);
    }

    // Au loin, la normale détaillée s'aplatit : moins de scintillement et aucune répétition visible.
    UMaterialExpressionMultiply* FarFlatten = Expression<UMaterialExpressionMultiply>(Material, 700, 600);
    FarFlatten->ConstB = static_cast<float>(Flattening);
    UMaterialExpressionConstant3Vector* Up = Expression<UMaterialExpressionConstant3Vector>(Material, 700, 750);
    Up->Constant = FLinearColor(0.0f, 0.0f, 1.0f);
    UMaterialExpressionLinearInterpolate* NormalFade = Expression<UMaterialExpressionLinearInterpolate>(Material, 900, 400);
    if (!Connect(Far, TEXT(""), FarFlatten, TEXT("A")) || !Connect(NormalBlend, TEXT(""), NormalFade, TEXT("A")) || !Connect(Up, TEXT(""), NormalFade, TEXT("B"))
        || !Connect(FarFlatten, TEXT(""), NormalFade, TEXT("Alpha")))
    {
        return nullptr;
    }
    if (!UMaterialEditingLibrary::ConnectMaterialProperty(ColorBlend, TEXT(""), MP_BaseColor) || !UMaterialEditingLibrary::ConnectMaterialProperty(NormalFade, TEXT(""), MP_Normal)
        || !UMaterialEditingLibrary::ConnectMaterialProperty(RoughBlend, TEXT(""), MP_Roughness))
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("Sorties du matériau du sol non reliées"));
        return nullptr;
    }
    UMaterialEditingLibrary::RecompileMaterial(Material);
    Package->MarkPackageDirty();
    return Material;
}

ALandscape* UIbnLandscapeBuilder::BuildSaharaLandscape(UWorld* World, const FString& ReliefJsonPath, UMaterialInterface* Material,
    const TArray<ULandscapeLayerInfoObject*>& LayerInfos, FString& OutReport)
{
    OutReport.Reset();
    static const TCHAR* ExpectedLayers[] = { TEXT("sable"), TEXT("reg"), TEXT("oued"), TEXT("roche") };
    bool bLayersValid = LayerInfos.Num() == static_cast<int32>(ESaharaLayer::Count);
    for (int32 Layer = 0; bLayersValid && Layer < LayerInfos.Num(); ++Layer)
    {
        bLayersValid = LayerNameOf(LayerInfos[Layer]) == FName(ExpectedLayers[Layer]);
    }
    if (World == nullptr || Material == nullptr || !bLayersValid)
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("BuildSaharaLandscape : monde ou matériau absent, ou couches de poids différentes de sable, reg, oued, roche"));
        return nullptr;
    }
    FSaharaRelief Relief;
    FString Error;
    if (!Relief.Load(ReliefJsonPath, Error))
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("%s"), *Error);
        return nullptr;
    }

    const double GenerateStart = FPlatformTime::Seconds();
    FSaharaGrid Grid;
    Relief.Generate(Grid);
    const double GenerateSeconds = FPlatformTime::Seconds() - GenerateStart;
    const FSaharaQuality Quality = Relief.Analyze(Grid);
    const uint64 Fingerprint = FSaharaRelief::Fingerprint(Grid);

    TSharedRef<FJsonObject> Report = MakeShared<FJsonObject>();
    Report->SetNumberField(TEXT("sommets_par_cote"), Grid.Size);
    Report->SetNumberField(TEXT("espacement_m"), Relief.GetSpacingM());
    Report->SetNumberField(TEXT("cote_m"), 2.0 * Relief.GetHalfSizeM());
    Report->SetNumberField(TEXT("generation_s"), GenerateSeconds);
    Report->SetStringField(TEXT("empreinte"), FString::Printf(TEXT("%016llx"), Fingerprint));
    Report->SetNumberField(TEXT("hauteur_min_m"), Quality.MinHeightM);
    Report->SetNumberField(TEXT("hauteur_max_m"), Quality.MaxHeightM);
    Report->SetNumberField(TEXT("pente_max_deg"), Quality.MaxSlopeDeg);
    Report->SetNumberField(TEXT("cellules_trop_raides"), Quality.SteepCells);
    Report->SetNumberField(TEXT("torsion_max_praticable_m"), Quality.MaxWalkableTwistM);
    Report->SetNumberField(TEXT("cellules_praticables_tordues"), Quality.TwistedWalkableCells);
    Report->SetNumberField(TEXT("aretes_fines"), Quality.ThinEdges);
    Report->SetNumberField(TEXT("part_praticable"), Quality.WalkableFraction);
    Report->SetBoolField(TEXT("qualite_respectee"), Quality.bPassed);
    TSharedRef<TJsonWriter<>> Writer = TJsonWriterFactory<>::Create(&OutReport);
    FJsonSerializer::Serialize(Report, Writer);
    UE_LOG(LogIbnTerrain, Display, TEXT("Relief %d² généré en %.1f s : %.1f à %.1f m, pente max %.1f°, torsion max %.3f m, %d arêtes fines, empreinte %016llx"),
        Grid.Size, GenerateSeconds, Quality.MinHeightM, Quality.MaxHeightM, Quality.MaxSlopeDeg, Quality.MaxWalkableTwistM, Quality.ThinEdges, Fingerprint);
    if (!Quality.bPassed)
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("Contrôle de qualité du relief échoué : %d cellules trop raides, %d cellules praticables tordues, %d arêtes fines, hauteurs %.1f à %.1f m"),
            Quality.SteepCells, Quality.TwistedWalkableCells, Quality.ThinEdges, Quality.MinHeightM, Quality.MaxHeightM);
        return nullptr;
    }

    const int32 Size = Grid.Size;
    const double ScaleZ = Relief.GetScaleZPercent();
    const double QuadCm = Relief.GetSpacingM() * 100.0;
    const double HalfCm = Relief.GetHalfSizeM() * 100.0;
    TArray<uint16> Heights;
    Heights.SetNumUninitialized(Size * Size);
    for (int32 Index = 0; Index < Size * Size; ++Index)
    {
        const double Local = (static_cast<double>(Grid.Heights[Index]) * 100.0) / ScaleZ;
        Heights[Index] = static_cast<uint16>(FMath::Clamp(FMath::RoundToInt32(Local / LANDSCAPE_ZSCALE + LandscapeDataAccess::MidValue), 0, 65535));
    }

    ALandscape* Landscape = World->SpawnActor<ALandscape>(FVector(-HalfCm, -HalfCm, 0.0), FRotator::ZeroRotator);
    if (Landscape == nullptr)
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("BuildSaharaLandscape : création de l'acteur impossible"));
        return nullptr;
    }
    Landscape->SetActorRelativeScale3D(FVector(QuadCm, QuadCm, ScaleZ));
    Landscape->SetActorLabel(TEXT("Sahara_Terrain"));
    Landscape->LandscapeMaterial = Material;

    TMap<FGuid, TArray<uint16>> HeightData;
    HeightData.Add(FGuid(), Heights);
    TArray<FLandscapeImportLayerInfo> ImportLayers;
    for (int32 Layer = 0; Layer < static_cast<int32>(ESaharaLayer::Count); ++Layer)
    {
        FLandscapeImportLayerInfo& Import = ImportLayers.AddDefaulted_GetRef();
        Import.LayerName = LayerNameOf(LayerInfos[Layer]);
        Import.LayerInfo = LayerInfos[Layer];
        Import.LayerData = Grid.Weights[Layer];
    }
    TMap<FGuid, TArray<FLandscapeImportLayerInfo>> LayerData;
    LayerData.Add(FGuid(), ImportLayers);
    Landscape->Import(FGuid::NewGuid(), 0, 0, Size - 1, Size - 1, Relief.GetSectionsPerComponent(), Relief.GetQuadsPerSection(), HeightData, TEXT(""), LayerData,
        ELandscapeImportAlphamapType::Additive, TArrayView<const FLandscapeLayer>());

    ULandscapeInfo* Info = Landscape->GetLandscapeInfo();
    if (Info == nullptr)
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("BuildSaharaLandscape : ULandscapeInfo absent après l'import"));
        return nullptr;
    }
    Info->UpdateLayerInfoMap(Landscape);
    ULandscapeSubsystem* Subsystem = World->GetSubsystem<ULandscapeSubsystem>();
    if (Subsystem == nullptr || !Subsystem->IsGridBased())
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("BuildSaharaLandscape : le niveau n'est pas en World Partition"));
        return nullptr;
    }
    Subsystem->ChangeGridSize(Info, static_cast<uint32>(Relief.GetComponentsPerProxy()));

    // Hauteurs et poids finaux écrits sur le processeur dans les textures affichées : un import fait sans rendu
    // laisse sinon les textures de hauteur à zéro (constaté en U1), seules les collisions étant justes.
    {
        FLandscapeEditDataInterface Edit(Info);
        Edit.SetHeightData(0, 0, Size - 1, Size - 1, Heights.GetData(), 0, true);
        for (int32 Layer = 0; Layer < static_cast<int32>(ESaharaLayer::Count); ++Layer)
        {
            Edit.SetAlphaData(LayerInfos[Layer], 0, 0, Size - 1, Size - 1, Grid.Weights[Layer].GetData(), 0, ELandscapeLayerPaintingRestriction::None);
        }
        Edit.Flush();
    }

    // Vérifications : chaque proxy porte le matériau ; hauteurs affichées cohérentes ; poids relus identiques.
    double BoxMin = TNumericLimits<double>::Max(), BoxMax = TNumericLimits<double>::Lowest();
    int32 Proxies = 0, Components = 0;
    Info->ForEachLandscapeProxy([Material, &BoxMin, &BoxMax, &Proxies, &Components](ALandscapeProxy* Proxy)
    {
        ++Proxies;
        if (Proxy->LandscapeMaterial != Material)
        {
            Proxy->Modify();
            Proxy->LandscapeMaterial = Material;
        }
        // Les allocations de couches sont créées par SetAlphaData après l'import. Sans cette mise à jour,
        // les instances de matériau conservent leurs commutateurs de couches vides dans le jeu empaqueté.
        Proxy->UpdateAllComponentMaterialInstances(true);
        for (ULandscapeComponent* Component : Proxy->LandscapeComponents)
        {
            if (Component != nullptr)
            {
                ++Components;
                Component->UpdateCachedBounds();
                Component->UpdateBounds();
                const FBox Box = Component->Bounds.GetBox();
                BoxMin = FMath::Min(BoxMin, Box.Min.Z);
                BoxMax = FMath::Max(BoxMax, Box.Max.Z);
            }
        }
        return true;
    });
    const int32 ExpectedComponents = Relief.GetComponentCount() * Relief.GetComponentCount();
    if (Components != ExpectedComponents || BoxMax - BoxMin < (Quality.MaxHeightM - Quality.MinHeightM) * 50.0)
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("Landscape incohérent : %d composants sur %d, boîtes de %.1f à %.1f m pour un relief de %.1f à %.1f m"),
            Components, ExpectedComponents, BoxMin / 100.0, BoxMax / 100.0, Quality.MinHeightM, Quality.MaxHeightM);
        return nullptr;
    }
    {
        FLandscapeEditDataInterface Read(Info);
        TArray<uint8> Back;
        Back.SetNumUninitialized(Size * Size);
        for (int32 Layer = 0; Layer < static_cast<int32>(ESaharaLayer::Count); ++Layer)
        {
            Read.GetWeightDataFast(LayerInfos[Layer], 0, 0, Size - 1, Size - 1, Back.GetData(), 0);
            int32 Different = 0;
            for (int32 Index = 0; Index < Size * Size; ++Index)
            {
                Different += Back[Index] != Grid.Weights[Layer][Index] ? 1 : 0;
            }
            if (Different != 0)
            {
                UE_LOG(LogIbnTerrain, Error, TEXT("Poids relus différents pour la couche %s : %d sommets"), *LayerNameOf(LayerInfos[Layer]).ToString(), Different);
                return nullptr;
            }
        }
    }
    Report->SetNumberField(TEXT("proxies"), Proxies);
    Report->SetNumberField(TEXT("composants"), Components);
    OutReport.Reset();
    TSharedRef<TJsonWriter<>> FinalWriter = TJsonWriterFactory<>::Create(&OutReport);
    FJsonSerializer::Serialize(Report, FinalWriter);
    UE_LOG(LogIbnTerrain, Display, TEXT("Landscape %d x %d sommets, %d composants en %d proxies, boîtes de %.1f à %.1f m, poids relus identiques"),
        Size, Size, Components, Proxies, BoxMin / 100.0, BoxMax / 100.0);
    return Landscape;
}

float UIbnLandscapeBuilder::GetSaharaHeightCm(const FString& ReliefJsonPath, float XCm, float YCm)
{
    FSaharaRelief Relief;
    FString Error;
    if (!Relief.Load(ReliefJsonPath, Error))
    {
        UE_LOG(LogIbnTerrain, Error, TEXT("%s"), *Error);
        return 0.0f;
    }
    return static_cast<float>(Relief.HeightM(XCm / 100.0, YCm / 100.0) * 100.0);
}
