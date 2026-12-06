using UnrealBuildTool;
using System.Collections.Generic;

public class IbnKhaldounEditorTarget : TargetRules
{
    public IbnKhaldounEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V7;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_8;
        ExtraModuleNames.AddRange(new[] { "IbnKhaldoun", "IbnKhaldounEditor", "IbnKhaldounTests" });
    }
}
