using UnrealBuildTool;

public class UnrealValidationEditorTarget : TargetRules
{
    public UnrealValidationEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.AddRange(new[] { "UnrealValidation", "UnrealValidationEditor" });
    }
}
