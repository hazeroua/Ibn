using UnrealBuildTool;

public class UnrealValidationEditorTarget : TargetRules
{
	public UnrealValidationEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.V7;
		IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_8;
		ExtraModuleNames.AddRange(new string[] { "UnrealValidation", "UnrealValidationEditor" });
	}
}
