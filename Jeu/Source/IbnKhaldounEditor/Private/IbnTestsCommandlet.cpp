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
    // Tous les tests du jeu (préfixe IbnKhaldoun.), dans l'ordre alphabétique pour un journal stable.
    TArray<FString> Selected;
    for (const FAutomationTestInfo& Test : Tests)
    {
        if (Test.GetFullTestPath().StartsWith(TEXT("IbnKhaldoun.")))
        {
            Selected.Add(Test.GetTestName());
        }
    }
    Selected.Sort();
    if (Selected.IsEmpty())
    {
        UE_LOG(LogTemp, Error, TEXT("Aucun test IbnKhaldoun.* découvert (%d tests au total)"), Tests.Num());
        return 1;
    }
    int32 Failed = 0;
    for (const FString& TestName : Selected)
    {
        Framework.StartTestByName(TestName, 0);
        while (!Framework.ExecuteLatentCommands()) {}
        FAutomationTestExecutionInfo Info;
        if (!Framework.StopTest(Info))
        {
            ++Failed;
            for (const FAutomationExecutionEntry& Entry : Info.GetEntries())
            {
                if (Entry.Event.Type == EAutomationEventType::Error)
                {
                    UE_LOG(LogTemp, Error, TEXT("%s : %s"), *TestName, *Entry.Event.Message);
                }
            }
            UE_LOG(LogTemp, Error, TEXT("Test échoué : %s"), *TestName);
            continue;
        }
        for (const FAutomationExecutionEntry& Entry : Info.GetEntries())
        {
            if (Entry.Event.Type == EAutomationEventType::Info)
            {
                UE_LOG(LogTemp, Display, TEXT("%s : %s"), *TestName, *Entry.Event.Message);
            }
        }
        UE_LOG(LogTemp, Display, TEXT("Test réussi : %s"), *TestName);
    }
    UE_LOG(LogTemp, Display, TEXT("%d test(s) exécuté(s), %d échec(s)."), Selected.Num(), Failed);
    return Failed == 0 ? 0 : 1;
}
