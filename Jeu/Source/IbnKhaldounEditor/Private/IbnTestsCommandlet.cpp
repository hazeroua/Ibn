#include "IbnTestsCommandlet.h"

#include "Misc/AutomationTest.h"
#include "Modules/ModuleManager.h"

int32 UIbnTestsCommandlet::Main(const FString& Params)
{
    (void)Params;
    FModuleManager::Get().LoadModuleChecked<IModuleInterface>(TEXT("IbnKhaldounTests"));
    FAutomationTestFramework& Framework = FAutomationTestFramework::Get();
    Framework.SetRequestedTestFilter(EAutomationTestFlags::EngineFilter);
    Framework.LoadTestModules();
    TArray<FAutomationTestInfo> Tests;
    Framework.GetValidTestNames(Tests);
    FString TestName;
    for (const FAutomationTestInfo& Test : Tests)
    {
        if (Test.GetFullTestPath() == TEXT("IbnKhaldoun.Data.LevelCatalog"))
        {
            TestName = Test.GetTestName();
            break;
        }
    }
    if (TestName.IsEmpty())
    {
        UE_LOG(LogTemp, Error, TEXT("Test absent : IbnKhaldoun.Data.LevelCatalog (%d tests découverts)"), Tests.Num());
        return 1;
    }
    Framework.StartTestByName(TestName, 0);
    while (!Framework.ExecuteLatentCommands()) {}
    FAutomationTestExecutionInfo Info;
    if (!Framework.StopTest(Info))
    {
        UE_LOG(LogTemp, Error, TEXT("Test échoué : %s"), *TestName);
        return 1;
    }
    UE_LOG(LogTemp, Display, TEXT("Test réussi : %s"), *TestName);
    return 0;
}
