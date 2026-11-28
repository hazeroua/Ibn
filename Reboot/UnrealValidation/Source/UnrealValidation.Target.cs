using UnrealBuildTool;

public class UnrealValidationTarget : TargetRules
{
    public UnrealValidationTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("UnrealValidation");
    }
}
