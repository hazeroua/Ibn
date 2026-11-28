using UnrealBuildTool;

public class UnrealValidationEditor : ModuleRules
{
    public UnrealValidationEditor(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        bWarningsAsErrors = true;
        PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "UnrealValidation" });
        PrivateDependencyModuleNames.AddRange(new[] {
            "UnrealEd", "Landscape", "LandscapeEditor", "Niagara", "AssetRegistry",
            "Json", "JsonUtilities", "RenderCore", "RHI"
        });
    }
}
