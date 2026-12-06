using UnrealBuildTool;

// Module éditeur : fonctions C++ appelées par les constructeurs Python (Constructeurs/*.py).
public class UnrealValidationEditor : ModuleRules
{
	public UnrealValidationEditor(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine" });
		PrivateDependencyModuleNames.AddRange(new string[]
		{
			"Json", "Landscape", "Foliage", "UnrealEd", "AssetRegistry", "MeshDescription", "StaticMeshDescription", "UnrealValidation"
		});
	}
}
