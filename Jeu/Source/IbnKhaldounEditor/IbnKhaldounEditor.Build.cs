using UnrealBuildTool;

public class IbnKhaldounEditor : ModuleRules
{
    public IbnKhaldounEditor(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        bWarningsAsErrors = true;
        PrivateDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "UnrealEd", "AssetRegistry", "Json", "Landscape", "Foliage", "MaterialEditor", "IbnKhaldoun" });
    }
}
