using UnrealBuildTool;

public class IbnKhaldounTests : ModuleRules
{
    public IbnKhaldounTests(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        bWarningsAsErrors = true;
        PrivateDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "Json", "IbnKhaldoun" });
    }
}
