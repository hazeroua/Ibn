#include "Dom/JsonObject.h"
#include "HAL/FileManager.h"
#include "Misc/AutomationTest.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "SaharaRelief.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"

namespace
{
FString ReliefPath()
{
    return FPaths::Combine(FPaths::ProjectDir(), TEXT("Data"), TEXT("sahara"), TEXT("relief.json"));
}

/** Copie relief.json en remplaçant un champ de premier niveau (ou en le supprimant si Value est nul). */
bool WriteVariant(const FString& Destination, const TCHAR* Field, const TSharedPtr<FJsonValue>& Value)
{
    FString Text;
    TSharedPtr<FJsonObject> Root;
    if (!FFileHelper::LoadFileToString(Text, *ReliefPath()) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid())
    {
        return false;
    }
    if (Value.IsValid())
    {
        Root->SetField(Field, Value);
    }
    else
    {
        Root->RemoveField(Field);
    }
    FString Out;
    return FJsonSerializer::Serialize(Root.ToSharedRef(), TJsonWriterFactory<>::Create(&Out)) && FFileHelper::SaveStringToFile(Out, *Destination);
}
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FIbnSaharaReliefTest, "IbnKhaldoun.Sahara.Relief",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::CommandletContext | EAutomationTestFlags::EngineFilter)

bool FIbnSaharaReliefTest::RunTest(const FString& Parameters)
{
    FSaharaRelief Relief;
    FString Error;
    if (!TestTrue(FString::Printf(TEXT("relief.json chargé (%s)"), *Error), Relief.Load(ReliefPath(), Error)))
    {
        return false;
    }

    // Déterminisme : deux générations complètes identiques au millimètre et à l'octet de poids près.
    FSaharaGrid First, Second;
    Relief.Generate(First);
    Relief.Generate(Second);
    const uint64 Print = FSaharaRelief::Fingerprint(First);
    TestEqual(TEXT("Même graine, même terrain"), FSaharaRelief::Fingerprint(Second), Print);
    TestEqual(TEXT("Grille complète"), First.Heights.Num(), Relief.GetVertexCount() * Relief.GetVertexCount());

    // Une autre graine change le terrain.
    const FString Variant = FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("SaharaReliefTest.json"));
    TestTrue(TEXT("Écriture de la variante de graine"), WriteVariant(Variant, TEXT("graine"), MakeShared<FJsonValueNumber>(1353)));
    FSaharaRelief Other;
    TestTrue(TEXT("Variante chargée"), Other.Load(Variant, Error));
    FSaharaGrid OtherGrid;
    Other.Generate(OtherGrid);
    TestNotEqual(TEXT("Autre graine, autre terrain"), FSaharaRelief::Fingerprint(OtherGrid), Print);

    // Contrôle de qualité bloquant du constructeur.
    const FSaharaQuality Quality = Relief.Analyze(First);
    AddInfo(FString::Printf(TEXT("Relief %.1f à %.1f m, pente max %.1f°, torsion max %.3f m, %d arêtes fines, %.1f %% praticable"), Quality.MinHeightM,
        Quality.MaxHeightM, Quality.MaxSlopeDeg, Quality.MaxWalkableTwistM, Quality.ThinEdges, Quality.WalkableFraction * 100.0));
    TestTrue(TEXT("Qualité du relief respectée"), Quality.bPassed);
    TestEqual(TEXT("Aucune arête plus fine qu'une cellule"), Quality.ThinEdges, 0);
    TestEqual(TEXT("Aucune cellule praticable trop tordue"), Quality.TwistedWalkableCells, 0);
    TestEqual(TEXT("Aucune cellule plus raide que la limite"), Quality.SteepCells, 0);
    TestTrue(TEXT("Au moins 80 % du terrain praticable"), Quality.WalkableFraction >= 0.8);

    // Poids : somme 255 partout, chaque couche présente sur chaque sommet (une seule variante de matériau), chaque sol dominant quelque part.
    int32 Dominant[static_cast<int32>(ESaharaLayer::Count)] = {};
    int32 BadSums = 0, Missing = 0;
    for (int32 Index = 0; Index < First.Heights.Num(); ++Index)
    {
        int32 Sum = 0, Best = 0;
        for (int32 Layer = 0; Layer < static_cast<int32>(ESaharaLayer::Count); ++Layer)
        {
            const uint8 W = First.Weights[Layer][Index];
            Sum += W;
            Missing += W == 0 ? 1 : 0;
            Best = W > First.Weights[Best][Index] ? Layer : Best;
        }
        BadSums += Sum != 255 ? 1 : 0;
        ++Dominant[Best];
    }
    TestEqual(TEXT("Somme des poids = 255"), BadSums, 0);
    TestEqual(TEXT("Chaque couche présente partout"), Missing, 0);
    for (int32 Layer = 0; Layer < static_cast<int32>(ESaharaLayer::Count); ++Layer)
    {
        TestTrue(FString::Printf(TEXT("Couche %d dominante sur au moins 1 %% du terrain"), Layer), Dominant[Layer] > First.Heights.Num() / 100);
    }

    // Le camp est une aire plane, praticable au départ de la boucle U7.
    const FVector2D Camp = Relief.GetCampM();
    double CampMin = TNumericLimits<double>::Max(), CampMax = TNumericLimits<double>::Lowest();
    for (int32 Step = 0; Step < 64; ++Step)
    {
        const double Angle = 2.0 * PI * Step / 64.0;
        for (const double Radius : { 0.0, 20.0, 40.0 })
        {
            const double H = Relief.HeightM(Camp.X + Radius * FMath::Cos(Angle), Camp.Y + Radius * FMath::Sin(Angle));
            CampMin = FMath::Min(CampMin, H);
            CampMax = FMath::Max(CampMax, H);
        }
    }
    TestTrue(FString::Printf(TEXT("Camp plat à 1,5 m près (écart %.2f m)"), CampMax - CampMin), CampMax - CampMin <= 1.5);

    // Données invalides refusées avec un message qui nomme le champ.
    TestTrue(TEXT("Écriture de la variante incomplète"), WriteVariant(Variant, TEXT("erg"), nullptr));
    FSaharaRelief Broken;
    TestFalse(TEXT("Relief sans erg refusé"), Broken.Load(Variant, Error));
    TestTrue(TEXT("Message explicite"), Error.Contains(TEXT("erg")));
    TestTrue(TEXT("Écriture de la variante hors bornes"), WriteVariant(Variant, TEXT("graine"), MakeShared<FJsonValueNumber>(-4)));
    TestFalse(TEXT("Graine négative refusée"), Broken.Load(Variant, Error));
    IFileManager::Get().Delete(*Variant);
    return true;
}
