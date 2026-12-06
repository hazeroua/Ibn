#include "ValidationBuilderLibrary.h"

#include "AssetRegistry/AssetRegistryModule.h"
#include "Components/HierarchicalInstancedStaticMeshComponent.h"
#include "DesertRelief.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Engine/World.h"
#include "Landscape.h"
#include "LandscapeDataAccess.h"
#include "LandscapeEdit.h"
#include "LandscapeComponent.h"
#include "LandscapeInfo.h"
#include "LandscapeProxy.h"
#include "LandscapeSubsystem.h"
#include "Materials/MaterialInterface.h"
#include "Math/RandomStream.h"
#include "MeshDescription.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "StaticMeshAttributes.h"
#include "UObject/Package.h"
#include "UObject/UnrealType.h"
#include "WorldPartition/WorldPartition.h"

DEFINE_LOG_CATEGORY_STATIC(LogValidationBuilder, Log, All);

namespace
{
	TSharedPtr<FJsonObject> ReadMonde(const FString& Path)
	{
		FString Text;
		TSharedPtr<FJsonObject> Root;
		if (!FFileHelper::LoadFileToString(Text, *Path))
		{
			UE_LOG(LogValidationBuilder, Error, TEXT("monde.json illisible : %s"), *Path);
			return nullptr;
		}
		const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Text);
		if (!FJsonSerializer::Deserialize(Reader, Root) || !Root.IsValid())
		{
			UE_LOG(LogValidationBuilder, Error, TEXT("monde.json invalide : %s"), *Path);
			return nullptr;
		}
		return Root;
	}

	bool GetNumber(const TSharedPtr<FJsonObject>& Parent, const TCHAR* Section, const TCHAR* Field, double& Out)
	{
		const TSharedPtr<FJsonObject>* Object = nullptr;
		if (!Parent.IsValid() || !Parent->TryGetObjectField(Section, Object) || Object == nullptr || !(*Object)->TryGetNumberField(Field, Out))
		{
			UE_LOG(LogValidationBuilder, Error, TEXT("champ manquant : %s.%s"), Section, Field);
			return false;
		}
		return true;
	}

	UPackage* MakePackage(const FString& PackagePath)
	{
		UPackage* Package = CreatePackage(*PackagePath);
		if (Package != nullptr)
		{
			Package->FullyLoad();
		}
		return Package;
	}

	/** Bruit de valeur périodique (période Period cases) : la texture se raccorde sans couture. */
	double PeriodicNoise(double X, double Y, int32 Period, uint32 Seed)
	{
		auto Hash = [Seed, Period](int32 IX, int32 IY) -> double
		{
			IX = ((IX % Period) + Period) % Period;
			IY = ((IY % Period) + Period) % Period;
			uint32 H = static_cast<uint32>(IX) * 0x8da6b343u ^ static_cast<uint32>(IY) * 0xd8163841u ^ Seed * 0xcb1ab31fu;
			H ^= H >> 13;
			H *= 0x5bd1e995u;
			H ^= H >> 15;
			return (H & 0xffffu) / 65535.0;
		};
		const int32 IX = FMath::FloorToInt32(X);
		const int32 IY = FMath::FloorToInt32(Y);
		const double TX = X - IX, TY = Y - IY;
		const double SX = TX * TX * (3.0 - 2.0 * TX), SY = TY * TY * (3.0 - 2.0 * TY);
		return FMath::Lerp(FMath::Lerp(Hash(IX, IY), Hash(IX + 1, IY), SX), FMath::Lerp(Hash(IX, IY + 1), Hash(IX + 1, IY + 1), SX), SY);
	}

	double PeriodicFbm(double U, double V, int32 BasePeriod, int32 Octaves, uint32 Seed)
	{
		double Sum = 0.0, Amplitude = 0.5, Norm = 0.0;
		int32 Period = BasePeriod;
		for (int32 Octave = 0; Octave < Octaves; ++Octave)
		{
			Sum += Amplitude * PeriodicNoise(U * Period, V * Period, Period, Seed + static_cast<uint32>(Octave) * 977u);
			Norm += Amplitude;
			Amplitude *= 0.5;
			Period *= 2;
		}
		return Sum / Norm;
	}
}

ALandscape* UValidationBuilderLibrary::CreateDesertLandscape(UWorld* World, const FString& MondeJsonPath, UMaterialInterface* Material)
{
	if (World == nullptr)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateDesertLandscape : monde absent"));
		return nullptr;
	}
	FDesertReliefSettings ReliefSettings;
	FString Error;
	if (!FDesertRelief::Load(MondeJsonPath, ReliefSettings, Error))
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateDesertLandscape : %s"), *Error);
		return nullptr;
	}
	const TSharedPtr<FJsonObject> Root = ReadMonde(MondeJsonPath);
	double Components = 0.0, Quads = 0.0, Sections = 0.0, SideM = 0.0, ScaleZPercent = 0.0, PerProxy = 0.0;
	if (!GetNumber(Root, TEXT("paysage"), TEXT("composants_par_cote"), Components) || !GetNumber(Root, TEXT("paysage"), TEXT("quads_par_section"), Quads)
		|| !GetNumber(Root, TEXT("paysage"), TEXT("sections_par_composant"), Sections) || !GetNumber(Root, TEXT("paysage"), TEXT("cote_m"), SideM)
		|| !GetNumber(Root, TEXT("paysage"), TEXT("echelle_z_pourcent"), ScaleZPercent) || !GetNumber(Root, TEXT("paysage"), TEXT("composants_par_proxy"), PerProxy))
	{
		return nullptr;
	}
	const int32 QuadsPerSection = static_cast<int32>(Quads);
	const int32 SectionsPerComponent = static_cast<int32>(Sections);
	const int32 ComponentCount = static_cast<int32>(Components);
	const bool bValidSection = QuadsPerSection == 7 || QuadsPerSection == 15 || QuadsPerSection == 31 || QuadsPerSection == 63 || QuadsPerSection == 127 || QuadsPerSection == 255;
	if (!bValidSection || (SectionsPerComponent != 1 && SectionsPerComponent != 2) || ComponentCount < 1 || ComponentCount * ComponentCount > 1024 || SideM <= 0.0
		|| ScaleZPercent <= 0.0 || PerProxy < 1.0 || PerProxy > 16.0)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateDesertLandscape : configuration du paysage invalide"));
		return nullptr;
	}

	const int32 QuadsPerSide = ComponentCount * QuadsPerSection * SectionsPerComponent;
	const int32 Size = QuadsPerSide + 1;
	const double QuadCm = SideM * 100.0 / QuadsPerSide;
	const double HalfCm = SideM * 50.0;
	const double ScaleZ = ScaleZPercent;

	FDesertRelief Relief(ReliefSettings);
	TArray<uint16> Heights;
	Heights.SetNumUninitialized(Size * Size);
	double MinM = TNumericLimits<double>::Max(), MaxM = TNumericLimits<double>::Lowest();
	for (int32 J = 0; J < Size; ++J)
	{
		for (int32 I = 0; I < Size; ++I)
		{
			const double XM = (I * QuadCm - HalfCm) / 100.0;
			const double YM = (J * QuadCm - HalfCm) / 100.0;
			const double HM = Relief.HeightM(XM, YM);
			MinM = FMath::Min(MinM, HM);
			MaxM = FMath::Max(MaxM, HM);
			const double Local = (HM * 100.0) / ScaleZ;
			Heights[J * Size + I] = static_cast<uint16>(FMath::Clamp(FMath::RoundToInt(Local / LANDSCAPE_ZSCALE + LandscapeDataAccess::MidValue), 0, 65535));
		}
	}
	const double LimitM = 256.0 * ScaleZ / 100.0;
	if (MinM < -LimitM || MaxM > LimitM)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("Relief hors de la plage du Landscape : %.1f à %.1f m pour ±%.1f m"), MinM, MaxM, LimitM);
		return nullptr;
	}

	ALandscape* Landscape = World->SpawnActor<ALandscape>(FVector(-HalfCm, -HalfCm, 0.0), FRotator::ZeroRotator);
	if (Landscape == nullptr)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateDesertLandscape : création de l'acteur impossible"));
		return nullptr;
	}
	Landscape->SetActorRelativeScale3D(FVector(QuadCm, QuadCm, ScaleZ));
	Landscape->SetActorLabel(TEXT("Sahara_Validation"));
	if (Material != nullptr)
	{
		Landscape->LandscapeMaterial = Material;
	}

	const TArray<uint16> FinalHeights = Heights;
	TMap<FGuid, TArray<uint16>> HeightData;
	HeightData.Add(FGuid(), MoveTemp(Heights));
	TMap<FGuid, TArray<FLandscapeImportLayerInfo>> LayerData;
	LayerData.Add(FGuid(), TArray<FLandscapeImportLayerInfo>());
	Landscape->Import(FGuid::NewGuid(), 0, 0, Size - 1, Size - 1, SectionsPerComponent, QuadsPerSection, HeightData, TEXT(""), LayerData,
		ELandscapeImportAlphamapType::Layered, TArrayView<const FLandscapeLayer>());

	ULandscapeInfo* Info = Landscape->GetLandscapeInfo();
	if (Info == nullptr)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateDesertLandscape : ULandscapeInfo absent après l'import"));
		return nullptr;
	}
	Info->UpdateLayerInfoMap(Landscape);
	ULandscapeSubsystem* Subsystem = World->GetSubsystem<ULandscapeSubsystem>();
	if (Subsystem == nullptr || !Subsystem->IsGridBased())
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateDesertLandscape : le niveau n'est pas en World Partition"));
		return nullptr;
	}
	Subsystem->ChangeGridSize(Info, static_cast<uint32>(PerProxy));

	// Hauteurs finales écrites sur le processeur, directement dans les textures affichées de chaque composant : sans cela, un import
	// fait sans rendu laisse ces textures à zéro (seules les collisions sont justes) jusqu'à une fusion des couches sur le GPU.
	{
		FLandscapeEditDataInterface Edit(Info);
		Edit.SetHeightData(0, 0, Size - 1, Size - 1, FinalHeights.GetData(), 0, true);
		Edit.Flush();
	}
	double CheckMin = TNumericLimits<double>::Max(), CheckMax = TNumericLimits<double>::Lowest();
	Info->ForEachLandscapeProxy([&CheckMin, &CheckMax](ALandscapeProxy* Proxy)
	{
		for (ULandscapeComponent* Component : Proxy->LandscapeComponents)
		{
			if (Component != nullptr)
			{
				Component->UpdateCachedBounds();
				Component->UpdateBounds();
				const FBox Box = Component->Bounds.GetBox();
				CheckMin = FMath::Min(CheckMin, Box.Min.Z);
				CheckMax = FMath::Max(CheckMax, Box.Max.Z);
			}
		}
		return true;
	});
	if (CheckMax - CheckMin < (MaxM - MinM) * 50.0)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("Hauteurs affichées incohérentes : boîtes des composants de %.1f à %.1f m pour un relief de %.1f à %.1f m"),
			CheckMin / 100.0, CheckMax / 100.0, MinM, MaxM);
		return nullptr;
	}
	UE_LOG(LogValidationBuilder, Display, TEXT("Hauteurs affichées vérifiées : composants de %.1f à %.1f m"), CheckMin / 100.0, CheckMax / 100.0);
	UE_LOG(LogValidationBuilder, Display, TEXT("Landscape %d x %d sommets, quad %.2f cm, relief %.1f à %.1f m, %d composants par proxy"), Size, Size,
		QuadCm, MinM, MaxM, static_cast<int32>(PerProxy));
	return Landscape;
}

namespace
{
	/** Pose LoadingRange partout où la configuration de streaming le déclare (grilles du hachage spatial ou partitions du HashSet). */
	int32 SetLoadingRangeRecursive(void* Container, const UStruct* Struct, double RangeCm, UObject* Root, TSet<const void*>& Visited, int32 Depth)
	{
		if (Container == nullptr || Struct == nullptr || Depth > 8 || Visited.Contains(Container))
		{
			return 0;
		}
		Visited.Add(Container);
		int32 Changed = 0;
		for (TFieldIterator<FProperty> It(Struct); It; ++It)
		{
			FProperty* Property = *It;
			void* Value = Property->ContainerPtrToValuePtr<void>(Container);
			if (Property->GetFName() == TEXT("LoadingRange"))
			{
				if (FFloatProperty* F = CastField<FFloatProperty>(Property)) { F->SetPropertyValue(Value, static_cast<float>(RangeCm)); ++Changed; }
				else if (FDoubleProperty* D = CastField<FDoubleProperty>(Property)) { D->SetPropertyValue(Value, RangeCm); ++Changed; }
				else if (FIntProperty* I = CastField<FIntProperty>(Property)) { I->SetPropertyValue(Value, static_cast<int32>(RangeCm)); ++Changed; }
			}
			else if (FStructProperty* StructProperty = CastField<FStructProperty>(Property))
			{
				Changed += SetLoadingRangeRecursive(Value, StructProperty->Struct, RangeCm, Root, Visited, Depth + 1);
			}
			else if (FArrayProperty* Array = CastField<FArrayProperty>(Property))
			{
				FScriptArrayHelper Helper(Array, Value);
				for (int32 Index = 0; Index < Helper.Num(); ++Index)
				{
					void* Element = Helper.GetRawPtr(Index);
					if (FStructProperty* Inner = CastField<FStructProperty>(Array->Inner))
					{
						Changed += SetLoadingRangeRecursive(Element, Inner->Struct, RangeCm, Root, Visited, Depth + 1);
					}
					else if (FObjectPropertyBase* InnerObject = CastField<FObjectPropertyBase>(Array->Inner))
					{
						UObject* Object = InnerObject->GetObjectPropertyValue(Element);
						if (Object != nullptr && Object->IsIn(Root))
						{
							Object->Modify();
							Changed += SetLoadingRangeRecursive(Object, Object->GetClass(), RangeCm, Root, Visited, Depth + 1);
						}
					}
				}
			}
			else if (FObjectPropertyBase* ObjectProperty = CastField<FObjectPropertyBase>(Property))
			{
				UObject* Object = ObjectProperty->GetObjectPropertyValue(Value);
				if (Object != nullptr && Object->IsIn(Root))
				{
					Object->Modify();
					Changed += SetLoadingRangeRecursive(Object, Object->GetClass(), RangeCm, Root, Visited, Depth + 1);
				}
			}
		}
		return Changed;
	}
}

int32 UValidationBuilderLibrary::SetStreamingLoadingRange(UWorld* World, float RangeCm)
{
	UWorldPartition* Partition = World != nullptr ? World->GetWorldPartition() : nullptr;
	if (Partition == nullptr || RangeCm <= 0.0f)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("SetStreamingLoadingRange : niveau sans World Partition ou portée invalide"));
		return 0;
	}
	Partition->Modify();
	TSet<const void*> Visited;
	const int32 Changed = SetLoadingRangeRecursive(Partition, Partition->GetClass(), RangeCm, Partition, Visited, 0);
	if (Changed == 0)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("SetStreamingLoadingRange : aucune portée de chargement trouvée dans la configuration du niveau"));
		return 0;
	}
	if (AWorldSettings* Settings = World->GetWorldSettings())
	{
		Settings->MarkPackageDirty();
	}
	UE_LOG(LogValidationBuilder, Display, TEXT("Portée de chargement %.0f m posée sur %d grille(s)"), RangeCm / 100.0f, Changed);
	return Changed;
}

float UValidationBuilderLibrary::GetDesertHeightCm(const FString& MondeJsonPath, float XCm, float YCm)
{
	FDesertReliefSettings ReliefSettings;
	FString Error;
	if (!FDesertRelief::Load(MondeJsonPath, ReliefSettings, Error))
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("GetDesertHeightCm : %s"), *Error);
		return 0.0f;
	}
	const FDesertRelief Relief(ReliefSettings);
	return static_cast<float>(Relief.HeightM(XCm / 100.0, YCm / 100.0) * 100.0);
}

UStaticMesh* UValidationBuilderLibrary::CreateRockMesh(const FString& PackagePath, int32 Seed, int32 Subdivisions, UMaterialInterface* Material)
{
	if (Subdivisions < 1 || Subdivisions > 6)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateRockMesh : subdivisions hors bornes (1 à 6)"));
		return nullptr;
	}
	// Icosaèdre subdivisé : sommets partagés grâce à une table des milieux d'arêtes.
	TArray<FVector3d> Points;
	TArray<FIntVector3> Faces;
	const double T = (1.0 + FMath::Sqrt(5.0)) * 0.5;
	const FVector3d Base[12] = { {-1, T, 0}, {1, T, 0}, {-1, -T, 0}, {1, -T, 0}, {0, -1, T}, {0, 1, T}, {0, -1, -T}, {0, 1, -T}, {T, 0, -1}, {T, 0, 1}, {-T, 0, -1}, {-T, 0, 1} };
	for (const FVector3d& P : Base)
	{
		Points.Add(P.GetSafeNormal());
	}
	const int32 BaseFaces[20][3] = { {0, 11, 5}, {0, 5, 1}, {0, 1, 7}, {0, 7, 10}, {0, 10, 11}, {1, 5, 9}, {5, 11, 4}, {11, 10, 2}, {10, 7, 6}, {7, 1, 8},
		{3, 9, 4}, {3, 4, 2}, {3, 2, 6}, {3, 6, 8}, {3, 8, 9}, {4, 9, 5}, {2, 4, 11}, {6, 2, 10}, {8, 6, 7}, {9, 8, 1} };
	for (const auto& F : BaseFaces)
	{
		Faces.Emplace(F[0], F[1], F[2]);
	}
	for (int32 Level = 0; Level < Subdivisions; ++Level)
	{
		TMap<uint64, int32> Midpoints;
		Midpoints.Reserve(Faces.Num() * 3 / 2);
		auto Mid = [&Points, &Midpoints](int32 A, int32 B) -> int32
		{
			const uint64 Key = (static_cast<uint64>(FMath::Min(A, B)) << 32) | static_cast<uint32>(FMath::Max(A, B));
			if (const int32* Found = Midpoints.Find(Key))
			{
				return *Found;
			}
			const int32 Index = Points.Add(((Points[A] + Points[B]) * 0.5).GetSafeNormal());
			Midpoints.Add(Key, Index);
			return Index;
		};
		TArray<FIntVector3> Next;
		Next.Reserve(Faces.Num() * 4);
		for (const FIntVector3& F : Faces)
		{
			const int32 AB = Mid(F.X, F.Y), BC = Mid(F.Y, F.Z), CA = Mid(F.Z, F.X);
			Next.Emplace(F.X, AB, CA);
			Next.Emplace(F.Y, BC, AB);
			Next.Emplace(F.Z, CA, BC);
			Next.Emplace(AB, BC, CA);
		}
		Faces = MoveTemp(Next);
	}

	// Déformation : aplatissement, gros blocs et facettes, rayon de 50 cm avant mise à l'échelle des instances.
	FRandomStream Random(Seed);
	const FVector3d Squash(Random.FRandRange(0.9, 1.3), Random.FRandRange(0.8, 1.1), Random.FRandRange(0.45, 0.7));
	for (FVector3d& P : Points)
	{
		const double N1 = PeriodicFbm(P.X * 0.5 + 0.5, P.Y * 0.5 + 0.5 + P.Z * 0.25, 2, 4, static_cast<uint32>(Seed));
		const double N2 = PeriodicFbm(P.Z * 0.5 + 0.5, P.X * 0.5 + 0.5, 4, 3, static_cast<uint32>(Seed) + 17u);
		const double Radius = 50.0 * (0.75 + 0.45 * N1 + 0.15 * N2);
		P = FVector3d(P.X * Squash.X, P.Y * Squash.Y, P.Z * Squash.Z) * Radius;
		P.Z = FMath::Max(P.Z, -18.0);
	}
	TArray<FVector3d> Normals;
	Normals.SetNumZeroed(Points.Num());
	for (const FIntVector3& F : Faces)
	{
		const FVector3d N = FVector3d::CrossProduct(Points[F.Z] - Points[F.X], Points[F.Y] - Points[F.X]);
		Normals[F.X] += N;
		Normals[F.Y] += N;
		Normals[F.Z] += N;
	}

	FMeshDescription Mesh;
	FStaticMeshAttributes Attributes(Mesh);
	Attributes.Register();
	TVertexAttributesRef<FVector3f> Positions = Attributes.GetVertexPositions();
	TVertexInstanceAttributesRef<FVector3f> InstanceNormals = Attributes.GetVertexInstanceNormals();
	TVertexInstanceAttributesRef<FVector2f> UVs = Attributes.GetVertexInstanceUVs();
	UVs.SetNumChannels(1);
	Mesh.ReserveNewVertices(Points.Num());
	Mesh.ReserveNewVertexInstances(Points.Num());
	Mesh.ReserveNewTriangles(Faces.Num());
	TArray<FVertexInstanceID> Instances;
	Instances.Reserve(Points.Num());
	for (int32 Index = 0; Index < Points.Num(); ++Index)
	{
		const FVertexID Vertex = Mesh.CreateVertex();
		Positions[Vertex] = FVector3f(Points[Index]);
		const FVertexInstanceID Instance = Mesh.CreateVertexInstance(Vertex);
		const FVector3d N = Normals[Index].GetSafeNormal();
		InstanceNormals[Instance] = FVector3f(N);
		UVs.Set(Instance, 0, FVector2f(static_cast<float>(Points[Index].X / 100.0 + 0.5), static_cast<float>(Points[Index].Y / 100.0 + Points[Index].Z / 200.0 + 0.5)));
		Instances.Add(Instance);
	}
	const FPolygonGroupID Group = Mesh.CreatePolygonGroup();
	Attributes.GetPolygonGroupMaterialSlotNames()[Group] = FName(TEXT("Roche"));
	for (const FIntVector3& F : Faces)
	{
		const FVertexInstanceID Triangle[3] = { Instances[F.X], Instances[F.Z], Instances[F.Y] };
		Mesh.CreateTriangle(Group, Triangle);
	}

	UPackage* Package = MakePackage(PackagePath);
	if (Package == nullptr)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateRockMesh : paquet impossible : %s"), *PackagePath);
		return nullptr;
	}
	const FString AssetName = FPackageName::GetShortName(PackagePath);
	UStaticMesh* StaticMesh = NewObject<UStaticMesh>(Package, FName(*AssetName), RF_Public | RF_Standalone);
	StaticMesh->GetStaticMaterials().Add(FStaticMaterial(Material, FName(TEXT("Roche")), FName(TEXT("Roche"))));
	FStaticMeshSourceModel& Source = StaticMesh->AddSourceModel();
	Source.BuildSettings.bRecomputeNormals = false;
	Source.BuildSettings.bRecomputeTangents = true;
	Source.BuildSettings.bGenerateLightmapUVs = false;
	Source.BuildSettings.bUseMikkTSpace = true;
	FMeshDescription* Target = StaticMesh->CreateMeshDescription(0);
	*Target = MoveTemp(Mesh);
	StaticMesh->CommitMeshDescription(0);
	FMeshNaniteSettings Nanite = StaticMesh->GetNaniteSettings();
	Nanite.bEnabled = true;
	StaticMesh->SetNaniteSettings(Nanite);
	StaticMesh->Build(false);
	StaticMesh->PostEditChange();
	FAssetRegistryModule::AssetCreated(StaticMesh);
	Package->MarkPackageDirty();
	UE_LOG(LogValidationBuilder, Display, TEXT("Rocher %s : %d triangles"), *PackagePath, Faces.Num());
	return StaticMesh;
}

int32 UValidationBuilderLibrary::PlaceRockGroups(UWorld* World, const FString& MondeJsonPath, UStaticMesh* Mesh)
{
	if (World == nullptr || Mesh == nullptr)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("PlaceRockGroups : monde ou maillage absent"));
		return 0;
	}
	FDesertReliefSettings ReliefSettings;
	FString Error;
	if (!FDesertRelief::Load(MondeJsonPath, ReliefSettings, Error))
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("PlaceRockGroups : %s"), *Error);
		return 0;
	}
	const TSharedPtr<FJsonObject> Root = ReadMonde(MondeJsonPath);
	double GroupsPerSide = 0.0, Total = 0.0, ScaleMin = 0.0, ScaleMax = 0.0;
	if (!GetNumber(Root, TEXT("rochers"), TEXT("groupes_par_cote"), GroupsPerSide) || !GetNumber(Root, TEXT("rochers"), TEXT("instances_total"), Total)
		|| !GetNumber(Root, TEXT("rochers"), TEXT("echelle_min"), ScaleMin) || !GetNumber(Root, TEXT("rochers"), TEXT("echelle_max"), ScaleMax))
	{
		return 0;
	}
	const int32 Side = static_cast<int32>(GroupsPerSide);
	const int32 Count = static_cast<int32>(Total);
	if (Side < 1 || Side > 16 || Count < 0 || Count > 100000 || ScaleMin <= 0.0 || ScaleMax < ScaleMin)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("PlaceRockGroups : paramètres hors bornes"));
		return 0;
	}
	const FDesertRelief Relief(ReliefSettings);
	const double HalfCm = ReliefSettings.HalfSizeM * 100.0;
	const double CellCm = 2.0 * HalfCm / Side;
	FRandomStream Random(ReliefSettings.Seed + 4242);
	const int32 Groups = Side * Side;
	int32 Placed = 0;
	for (int32 G = 0; G < Groups; ++G)
	{
		const int32 GX = G % Side, GY = G / Side;
		const int32 InGroup = Count / Groups + (G < Count % Groups ? 1 : 0);
		const FVector Center(-HalfCm + (GX + 0.5) * CellCm, -HalfCm + (GY + 0.5) * CellCm, 0.0);
		AActor* Actor = World->SpawnActor<AActor>(AActor::StaticClass(), FTransform(Center));
		if (Actor == nullptr)
		{
			UE_LOG(LogValidationBuilder, Error, TEXT("PlaceRockGroups : acteur impossible"));
			return Placed;
		}
		Actor->SetActorLabel(FString::Printf(TEXT("Rochers_%02d_%02d"), GX, GY));
		UHierarchicalInstancedStaticMeshComponent* Component = NewObject<UHierarchicalInstancedStaticMeshComponent>(Actor, TEXT("Rochers"));
		Component->SetMobility(EComponentMobility::Static);
		Component->SetStaticMesh(Mesh);
		Component->SetCollisionEnabled(ECollisionEnabled::NoCollision);
		Component->SetWorldTransform(FTransform(Center));
		Actor->SetRootComponent(Component);
		Actor->AddInstanceComponent(Component);
		Component->RegisterComponent();
		TArray<FTransform> Transforms;
		Transforms.Reserve(InGroup);
		for (int32 I = 0; I < InGroup; ++I)
		{
			const double X = Center.X + Random.FRandRange(-0.5, 0.5) * CellCm;
			const double Y = Center.Y + Random.FRandRange(-0.5, 0.5) * CellCm;
			const double Scale = FMath::Lerp(ScaleMin, ScaleMax, FMath::Pow(Random.FRand(), 2.2));
			const double Z = Relief.HeightM(X / 100.0, Y / 100.0) * 100.0 - 12.0 * Scale;
			const FRotator Rotation(Random.FRandRange(-8.0, 8.0), Random.FRandRange(0.0, 360.0), Random.FRandRange(-8.0, 8.0));
			Transforms.Emplace(Rotation, FVector(X, Y, Z), FVector(Scale, Scale * Random.FRandRange(0.8, 1.2), Scale * Random.FRandRange(0.7, 1.1)));
		}
		Component->AddInstances(Transforms, false, true);
		Placed += InGroup;
	}
	UE_LOG(LogValidationBuilder, Display, TEXT("%d rochers en %d groupes"), Placed, Groups);
	return Placed;
}

UTexture2D* UValidationBuilderLibrary::CreateNoiseTexture(const FString& PackagePath, int32 Resolution, int32 Seed, int32 Kind)
{
	if (Resolution < 64 || Resolution > 4096 || !FMath::IsPowerOfTwo(Resolution) || Kind < 0 || Kind > 2)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateNoiseTexture : résolution (puissance de 2, 64 à 4096) ou type invalide"));
		return nullptr;
	}
	TArray<uint8> Pixels;
	Pixels.SetNumUninitialized(Resolution * Resolution * 4);
	const uint32 S = static_cast<uint32>(Seed);
	auto HeightAt = [S](double U, double V) -> double
	{
		const double Macro = PeriodicFbm(U, V, 4, 5, S);
		const double Grain = PeriodicFbm(U, V, 64, 3, S + 5u);
		const double Ripple = 0.5 + 0.5 * FMath::Sin((U + 0.15 * Macro) * 2.0 * PI * 24.0);
		return 0.55 * Macro + 0.25 * Grain + 0.2 * Ripple;
	};
	for (int32 Y = 0; Y < Resolution; ++Y)
	{
		for (int32 X = 0; X < Resolution; ++X)
		{
			const double U = static_cast<double>(X) / Resolution, V = static_cast<double>(Y) / Resolution;
			uint8* Pixel = &Pixels[(Y * Resolution + X) * 4];
			if (Kind == 1)
			{
				const double E = 1.0 / Resolution;
				const double DX = (HeightAt(U + E, V) - HeightAt(U - E, V)) * Resolution * 0.02;
				const double DY = (HeightAt(U, V + E) - HeightAt(U, V - E)) * Resolution * 0.02;
				const FVector3d N = FVector3d(-DX, -DY, 1.0).GetSafeNormal();
				Pixel[0] = static_cast<uint8>(FMath::Clamp((N.Z * 0.5 + 0.5) * 255.0, 0.0, 255.0)); // B
				Pixel[1] = static_cast<uint8>(FMath::Clamp((N.Y * 0.5 + 0.5) * 255.0, 0.0, 255.0)); // G
				Pixel[2] = static_cast<uint8>(FMath::Clamp((N.X * 0.5 + 0.5) * 255.0, 0.0, 255.0)); // R
			}
			else
			{
				const double H = HeightAt(U, V);
				const FLinearColor Low = Kind == 0 ? FLinearColor(0.56f, 0.38f, 0.24f) : FLinearColor(0.30f, 0.17f, 0.12f);
				const FLinearColor High = Kind == 0 ? FLinearColor(0.80f, 0.62f, 0.43f) : FLinearColor(0.52f, 0.36f, 0.26f);
				const double Speck = PeriodicNoise(U * 512.0, V * 512.0, 512, S + 99u);
				const FLinearColor C = FLinearColor::LerpUsingHSV(Low, High, static_cast<float>(FMath::Clamp(H + 0.15 * (Speck - 0.5), 0.0, 1.0)));
				const FColor SRGB = C.ToFColor(true);
				Pixel[0] = SRGB.B;
				Pixel[1] = SRGB.G;
				Pixel[2] = SRGB.R;
			}
			Pixel[3] = 255;
		}
	}
	UPackage* Package = MakePackage(PackagePath);
	if (Package == nullptr)
	{
		UE_LOG(LogValidationBuilder, Error, TEXT("CreateNoiseTexture : paquet impossible : %s"), *PackagePath);
		return nullptr;
	}
	UTexture2D* Texture = NewObject<UTexture2D>(Package, FName(*FPackageName::GetShortName(PackagePath)), RF_Public | RF_Standalone);
	Texture->Source.Init(Resolution, Resolution, 1, 1, TSF_BGRA8, Pixels.GetData());
	Texture->SRGB = Kind != 1;
	Texture->CompressionSettings = Kind == 1 ? TC_Normalmap : TC_Default;
	Texture->LODGroup = Kind == 1 ? TEXTUREGROUP_WorldNormalMap : TEXTUREGROUP_World;
	Texture->PostEditChange();
	FAssetRegistryModule::AssetCreated(Texture);
	Package->MarkPackageDirty();
	return Texture;
}
