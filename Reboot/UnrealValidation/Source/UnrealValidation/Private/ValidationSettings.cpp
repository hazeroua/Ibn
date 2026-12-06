#include "ValidationSettings.h"

#include "Dom/JsonObject.h"
#include "HAL/IConsoleManager.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "ValidationLog.h"

namespace
{
	bool ReadJson(const FString& Path, TSharedPtr<FJsonObject>& Out, FString& Error)
	{
		FString Text;
		if (!FFileHelper::LoadFileToString(Text, *Path))
		{
			Error = FString::Printf(TEXT("fichier illisible : %s"), *Path);
			return false;
		}
		const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Text);
		if (!FJsonSerializer::Deserialize(Reader, Out) || !Out.IsValid())
		{
			Error = FString::Printf(TEXT("JSON invalide : %s"), *Path);
			return false;
		}
		return true;
	}

	bool RequireObject(const TSharedPtr<FJsonObject>& Parent, const TCHAR* Field, TSharedPtr<FJsonObject>& Out, FString& Error)
	{
		const TSharedPtr<FJsonObject>* Found = nullptr;
		if (!Parent->TryGetObjectField(Field, Found) || Found == nullptr || !Found->IsValid())
		{
			Error = FString::Printf(TEXT("champ objet manquant : %s"), Field);
			return false;
		}
		Out = *Found;
		return true;
	}

	bool RequireNumber(const TSharedPtr<FJsonObject>& Parent, const TCHAR* Field, double& Out, FString& Error)
	{
		if (!Parent->TryGetNumberField(Field, Out))
		{
			Error = FString::Printf(TEXT("champ numérique manquant : %s"), Field);
			return false;
		}
		return true;
	}

	bool CollectVariables(const TSharedPtr<FJsonObject>& Object, TArray<TPair<FString, FString>>& Out, FString& Error)
	{
		for (const TPair<FString, TSharedPtr<FJsonValue>>& Entry : Object->Values)
		{
			FString Value;
			if (!Entry.Value.IsValid() || !Entry.Value->TryGetString(Value))
			{
				Error = FString::Printf(TEXT("la variable %s doit être une chaîne"), *Entry.Key);
				return false;
			}
			Out.Emplace(Entry.Key, Value);
		}
		return true;
	}

	/** Variables à poser, dans l'ordre : communes, profil, mise à l'échelle. Rempli par Load, consommé par ApplyConsoleVariables. */
	TArray<TPair<FString, FString>> GPendingVariables;
}

FValidationRunSettings FValidationRunSettings::Load()
{
	FValidationRunSettings S;
	const TCHAR* Cmd = FCommandLine::Get();

	if (!FParse::Value(Cmd, TEXT("-DataDir="), S.DataDir) || S.DataDir.IsEmpty())
	{
		S.Error = TEXT("argument -DataDir= manquant");
		return S;
	}
	FParse::Value(Cmd, TEXT("-ReportDir="), S.ReportDir);
	if (S.ReportDir.IsEmpty())
	{
		S.Error = TEXT("argument -ReportDir= manquant");
		return S;
	}
	if (!FParse::Value(Cmd, TEXT("-Profile="), S.ProfileId) || !FParse::Value(Cmd, TEXT("-Upscaler="), S.UpscalerId))
	{
		S.Error = TEXT("arguments -Profile= et -Upscaler= obligatoires");
		return S;
	}
	if (!FParse::Value(Cmd, TEXT("-ScreenPercentage="), S.ScreenPercentage) || S.ScreenPercentage < 25 || S.ScreenPercentage > 100)
	{
		S.Error = TEXT("argument -ScreenPercentage= obligatoire, entre 25 et 100");
		return S;
	}
	FParse::Value(Cmd, TEXT("-Warmup="), S.WarmupSeconds);
	FParse::Value(Cmd, TEXT("-Duration="), S.DurationSeconds);
	if (S.WarmupSeconds < 0.0 || S.DurationSeconds < 1.0)
	{
		S.Error = TEXT("-Warmup doit être >= 0 et -Duration >= 1");
		return S;
	}

	TSharedPtr<FJsonObject> World, Profiles, Budgets;
	if (!ReadJson(FPaths::Combine(S.DataDir, TEXT("monde.json")), World, S.Error)
		|| !ReadJson(FPaths::Combine(S.DataDir, TEXT("profils.json")), Profiles, S.Error)
		|| !ReadJson(FPaths::Combine(S.DataDir, TEXT("budgets.json")), Budgets, S.Error))
	{
		return S;
	}

	TSharedPtr<FJsonObject> Camera, Particles;
	double Speed = 0.0, Radius = 0.0, Height = 0.0, Pitch = 0.0, Emitters = 0.0, Distance = 0.0;
	if (!RequireObject(World, TEXT("camera"), Camera, S.Error) || !RequireNumber(Camera, TEXT("vitesse_m_s"), Speed, S.Error)
		|| !RequireNumber(Camera, TEXT("rayon_m"), Radius, S.Error) || !RequireNumber(Camera, TEXT("hauteur_sol_m"), Height, S.Error)
		|| !RequireNumber(Camera, TEXT("tangage_deg"), Pitch, S.Error) || !RequireObject(World, TEXT("particules"), Particles, S.Error)
		|| !RequireNumber(Particles, TEXT("emetteurs"), Emitters, S.Error) || !RequireNumber(Particles, TEXT("distance_camera_m"), Distance, S.Error)
		|| !Particles->TryGetStringField(TEXT("systeme"), S.ParticleSystemPath))
	{
		if (S.Error.IsEmpty())
		{
			S.Error = TEXT("champ particules.systeme manquant");
		}
		return S;
	}
	if (Speed <= 0.0 || Radius <= 0.0 || Height <= 0.0 || Emitters < 0.0 || Emitters > 64.0)
	{
		S.Error = TEXT("caméra ou particules hors bornes dans monde.json");
		return S;
	}
	TSharedPtr<FJsonObject> Streaming;
	double RangeM = 0.0;
	if (!RequireObject(World, TEXT("streaming"), Streaming, S.Error) || !RequireNumber(Streaming, TEXT("portee_chargement_m"), RangeM, S.Error))
	{
		return S;
	}
	if (RangeM < 100.0 || RangeM > 100000.0)
	{
		S.Error = TEXT("streaming.portee_chargement_m hors bornes (100 à 100 000 m)");
		return S;
	}
	S.StreamingRangeCm = RangeM * 100.0;
	S.CameraSpeedCmPerSecond = Speed * 100.0;
	S.CameraRadiusCm = Radius * 100.0;
	S.CameraHeightAboveGroundCm = Height * 100.0;
	S.CameraPitchDegrees = Pitch;
	S.ParticleEmitterCount = static_cast<int32>(Emitters);
	S.ParticleDistanceCm = Distance * 100.0;

	double P99 = 0.0, Single = 0.0, Missed = 0.0, Errors = 0.0, MinSeconds = 0.0;
	if (!RequireNumber(Budgets, TEXT("temps_image_p99_ms_max"), P99, S.Error) || !RequireNumber(Budgets, TEXT("image_isolee_ms_max"), Single, S.Error)
		|| !RequireNumber(Budgets, TEXT("collisions_manquees_max"), Missed, S.Error) || !RequireNumber(Budgets, TEXT("erreurs_journal_max"), Errors, S.Error)
		|| !RequireNumber(Budgets, TEXT("duree_mesure_s_min"), MinSeconds, S.Error)
		|| !Budgets->TryGetStringField(TEXT("fabricant_gpu_attendu"), S.ExpectedGpuVendor))
	{
		if (S.Error.IsEmpty())
		{
			S.Error = TEXT("champ fabricant_gpu_attendu manquant");
		}
		return S;
	}
	const TArray<TSharedPtr<FJsonValue>>* Resolution = nullptr;
	if (!Budgets->TryGetArrayField(TEXT("resolution_sortie"), Resolution) || Resolution == nullptr || Resolution->Num() != 2)
	{
		S.Error = TEXT("budgets.json : resolution_sortie doit être [largeur, hauteur]");
		return S;
	}
	S.OutputResolution = FIntPoint(static_cast<int32>((*Resolution)[0]->AsNumber()), static_cast<int32>((*Resolution)[1]->AsNumber()));
	if (S.OutputResolution.X < 640 || S.OutputResolution.Y < 360)
	{
		S.Error = TEXT("budgets.json : resolution_sortie trop petite");
		return S;
	}
	S.BudgetP99Ms = P99;
	S.BudgetSingleFrameMs = Single;
	S.BudgetMissedCollisions = static_cast<int32>(Missed);
	S.BudgetLogErrors = static_cast<int32>(Errors);
	S.BudgetMinMeasuredSeconds = MinSeconds;

	TSharedPtr<FJsonObject> Common, ProfileMap, Profile, ProfileVariables, UpscalerMap, Upscaler, UpscalerVariables;
	GPendingVariables.Reset();
	if (!RequireObject(Profiles, TEXT("communes"), Common, S.Error) || !CollectVariables(Common, GPendingVariables, S.Error)
		|| !RequireObject(Profiles, TEXT("profils"), ProfileMap, S.Error) || !RequireObject(ProfileMap, *S.ProfileId, Profile, S.Error)
		|| !RequireObject(Profile, TEXT("variables"), ProfileVariables, S.Error) || !CollectVariables(ProfileVariables, GPendingVariables, S.Error)
		|| !RequireObject(Profiles, TEXT("mises_a_l_echelle"), UpscalerMap, S.Error) || !RequireObject(UpscalerMap, *S.UpscalerId, Upscaler, S.Error)
		|| !RequireObject(Upscaler, TEXT("variables"), UpscalerVariables, S.Error) || !CollectVariables(UpscalerVariables, GPendingVariables, S.Error))
	{
		return S;
	}
	GPendingVariables.Emplace(TEXT("r.ScreenPercentage"), FString::FromInt(S.ScreenPercentage));

	S.bValid = true;
	return S;
}

bool FValidationRunSettings::ApplyConsoleVariables()
{
	IConsoleManager& Console = IConsoleManager::Get();
	AppliedVariables.Reset();
	for (const TPair<FString, FString>& Pending : GPendingVariables)
	{
		IConsoleVariable* Variable = Console.FindConsoleVariable(*Pending.Key);
		if (Variable == nullptr)
		{
			Error = FString::Printf(TEXT("variable console inconnue : %s"), *Pending.Key);
			UE_LOG(LogValidation, Error, TEXT("%s"), *Error);
			return false;
		}
		Variable->Set(*Pending.Value, ECVF_SetByConsole);
		AppliedVariables.Emplace(Pending.Key, Pending.Value, Variable->GetString());
	}
	return true;
}
