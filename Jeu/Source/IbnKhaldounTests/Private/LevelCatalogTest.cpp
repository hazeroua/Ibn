#include "IbnLevelCatalog.h"

#include "Misc/AutomationTest.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FIbnLevelCatalogTest, "IbnKhaldoun.Data.LevelCatalog", EAutomationTestFlags::EditorContext | EAutomationTestFlags::CommandletContext | EAutomationTestFlags::EngineFilter)

bool FIbnLevelCatalogTest::RunTest(const FString& Parameters)
{
    const FString Path = FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("LevelCatalogTest.json"));
    TArray<FIBNLevelEntry> Levels;
    FString DefaultLevel;
    FString Error;
    const FString Valid = TEXT("{\"schema_version\":1,\"default_level\":\"test\",\"levels\":[{\"id\":\"test\",\"map\":\"/Game/Maps/Test\"}]}");
    TestTrue(TEXT("Écriture du cas valide"), FFileHelper::SaveStringToFile(Valid, *Path));
    TestTrue(TEXT("Catalogue valide accepté"), FIBNLevelCatalog::Load(Path, Levels, DefaultLevel, Error));
    TestEqual(TEXT("Un seul niveau"), Levels.Num(), 1);
    TestEqual(TEXT("Défaut attendu"), DefaultLevel, FString(TEXT("test")));

    const FString Duplicate = TEXT("{\"schema_version\":1,\"default_level\":\"test\",\"levels\":[{\"id\":\"test\",\"map\":\"/Game/Maps/Test\"},{\"id\":\"test\",\"map\":\"/Game/Maps/Other\"}]}");
    TestTrue(TEXT("Écriture du doublon"), FFileHelper::SaveStringToFile(Duplicate, *Path));
    TestFalse(TEXT("Doublon rejeté"), FIBNLevelCatalog::Load(Path, Levels, DefaultLevel, Error));
    TestTrue(TEXT("Erreur explicite"), !Error.IsEmpty());

    TestTrue(TEXT("Écriture du JSON corrompu"), FFileHelper::SaveStringToFile(TEXT("{"), *Path));
    TestFalse(TEXT("JSON corrompu rejeté"), FIBNLevelCatalog::Load(Path, Levels, DefaultLevel, Error));
    TestTrue(TEXT("Erreur JSON explicite"), !Error.IsEmpty());
    IFileManager::Get().Delete(*Path);
    return true;
}
