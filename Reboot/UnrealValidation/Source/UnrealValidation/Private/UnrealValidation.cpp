#include "Modules/ModuleManager.h"

#include "HAL/IConsoleManager.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"

DEFINE_LOG_CATEGORY_STATIC(LogValidation, Log, All);

namespace
{
void SetConsoleVariable(const TCHAR* Name, const TCHAR* Value)
{
    IConsoleVariable* Variable = IConsoleManager::Get().FindConsoleVariable(Name);
    if (Variable == nullptr)
    {
        UE_LOG(LogValidation, Fatal, TEXT("CVar requise absente : %s"), Name);
    }
    Variable->Set(Value, ECVF_SetByCommandline);
}

void ApplyProfileFromCommandLine()
{
    FString Profile;
    FString Upscaler;
    int32 ScreenPercentage = 0;
    FParse::Value(FCommandLine::Get(), TEXT("ValidationProfile="), Profile);
    FParse::Value(FCommandLine::Get(), TEXT("ValidationUpscaler="), Upscaler);
    FParse::Value(FCommandLine::Get(), TEXT("ValidationScreenPercentage="), ScreenPercentage);
    if (Profile.IsEmpty() || Upscaler.IsEmpty() || (ScreenPercentage != 50 && ScreenPercentage != 67))
    {
        UE_LOG(LogValidation, Fatal, TEXT("Arguments requis : -ValidationProfile=A|B|C -ValidationUpscaler=TSR|XeSS|FSR -ValidationScreenPercentage=50|67"));
    }

    SetConsoleVariable(TEXT("r.VSync"), TEXT("0"));
    SetConsoleVariable(TEXT("r.ScreenPercentage"), *FString::FromInt(ScreenPercentage));
    if (Profile == TEXT("A"))
    {
        SetConsoleVariable(TEXT("r.DynamicGlobalIlluminationMethod"), TEXT("1"));
        SetConsoleVariable(TEXT("r.ReflectionMethod"), TEXT("1"));
        SetConsoleVariable(TEXT("r.Shadow.Virtual.Enable"), TEXT("1"));
        SetConsoleVariable(TEXT("r.Nanite"), TEXT("1"));
        SetConsoleVariable(TEXT("r.Lumen.ScreenProbeGather.Quality"), TEXT("1"));
        SetConsoleVariable(TEXT("r.DistanceFieldAO"), TEXT("0"));
    }
    else if (Profile == TEXT("B"))
    {
        SetConsoleVariable(TEXT("r.DynamicGlobalIlluminationMethod"), TEXT("0"));
        SetConsoleVariable(TEXT("r.ReflectionMethod"), TEXT("0"));
        SetConsoleVariable(TEXT("r.Shadow.Virtual.Enable"), TEXT("0"));
        SetConsoleVariable(TEXT("r.Nanite"), TEXT("1"));
        SetConsoleVariable(TEXT("r.Lumen.ScreenProbeGather.Quality"), TEXT("0"));
        SetConsoleVariable(TEXT("r.DistanceFieldAO"), TEXT("1"));
    }
    else if (Profile == TEXT("C"))
    {
        SetConsoleVariable(TEXT("r.DynamicGlobalIlluminationMethod"), TEXT("0"));
        SetConsoleVariable(TEXT("r.ReflectionMethod"), TEXT("0"));
        SetConsoleVariable(TEXT("r.Shadow.Virtual.Enable"), TEXT("0"));
        SetConsoleVariable(TEXT("r.Nanite"), TEXT("0"));
        SetConsoleVariable(TEXT("r.Lumen.ScreenProbeGather.Quality"), TEXT("0"));
        SetConsoleVariable(TEXT("r.DistanceFieldAO"), TEXT("0"));
    }
    else
    {
        UE_LOG(LogValidation, Fatal, TEXT("Profil inconnu : %s"), *Profile);
    }

    SetConsoleVariable(TEXT("r.AntiAliasingMethod"), TEXT("4"));
    if (Upscaler != TEXT("TSR"))
    {
        UE_LOG(LogValidation, Fatal, TEXT("Upscaler %s non admis : U1 exige un plugin approuvé et une sonde de l'interface ITemporalUpscaler active."), *Upscaler);
    }
    UE_LOG(LogValidation, Display, TEXT("Profil appliqué avant chargement du monde : %s / %s / %d%%"), *Profile, *Upscaler, ScreenPercentage);
}
}

class FUnrealValidationModule final : public IModuleInterface
{
public:
    virtual void StartupModule() override
    {
        if (!IsRunningCommandlet()) { ApplyProfileFromCommandLine(); }
    }
};

IMPLEMENT_PRIMARY_GAME_MODULE(FUnrealValidationModule, UnrealValidation, "UnrealValidation");
