#include "IbnPlayerConfig.h"

#include "Misc/AutomationTest.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FIbnPlayerConfigTest, "IbnKhaldoun.Player.Config", EAutomationTestFlags::EditorContext | EAutomationTestFlags::CommandletContext | EAutomationTestFlags::EngineFilter)

bool FIbnPlayerConfigTest::RunTest(const FString& Parameters)
{
    const FString Source = FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/joueur/parametres.json"));
    FString Text;
    TestTrue(TEXT("Paramètres joueur lisibles"), FFileHelper::LoadFileToString(Text, *Source));
    if (Text.IsEmpty()) { return false; }
    const FString Path = FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("PlayerConfigTest.json"));
    TestTrue(TEXT("Copie pour test"), FFileHelper::SaveStringToFile(Text, *Path));
    FIBNPlayerConfig Config;
    FString Error;
    TestTrue(TEXT("Contrat U4 accepté"), FIBNPlayerConfig::Load(Path, Config, Error));
    TestEqual(TEXT("Quinze entrées"), Config.Bindings.Num(), 15);
    TestTrue(TEXT("Course supérieure à la marche"), Config.RunSpeed > Config.WalkSpeed);
    TestTrue(TEXT("Pas de caméra hors limites"), Config.CameraMin <= Config.CameraDistance && Config.CameraDistance <= Config.CameraMax);
    const FString Bad = Text.Replace(TEXT("\"course_cm_s\": 520"), TEXT("\"course_cm_s\": 20"));
    TestTrue(TEXT("Cas hors bornes écrit"), FFileHelper::SaveStringToFile(Bad, *Path));
    TestFalse(TEXT("Vitesse incohérente rejetée"), FIBNPlayerConfig::Load(Path, Config, Error));
    TestTrue(TEXT("Erreur explicite"), !Error.IsEmpty());
    IFileManager::Get().Delete(*Path);
    return true;
}
