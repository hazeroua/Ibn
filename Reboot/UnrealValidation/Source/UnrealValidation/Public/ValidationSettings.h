#pragma once

#include "CoreMinimal.h"

/** Paramètres d'une exécution de mesure, lus une seule fois au démarrage (données JSON + ligne de commande). */
struct UNREALVALIDATION_API FValidationRunSettings
{
	FString DataDir;
	FString ReportDir;
	FString ProfileId;
	FString UpscalerId;
	int32 ScreenPercentage = 0;
	double WarmupSeconds = 5.0;
	double DurationSeconds = 30.0;
	double ReadyTimeoutSeconds = 180.0;

	/** Variables effectivement posées (nom, valeur demandée, valeur relue). */
	TArray<TTuple<FString, FString, FString>> AppliedVariables;

	/** Caméra (Data/monde.json, section « camera »). */
	double CameraSpeedCmPerSecond = 7000.0;
	double CameraRadiusCm = 175000.0;
	double CameraHeightAboveGroundCm = 3000.0;
	double CameraPitchDegrees = -12.0;

	/** Portée de chargement de la grille World Partition (Data/monde.json, section « streaming »). */
	double StreamingRangeCm = 25600.0;

	/** Particules (Data/monde.json, section « particules »). */
	FString ParticleSystemPath;
	int32 ParticleEmitterCount = 0;
	double ParticleDistanceCm = 2500.0;

	/** Critères (Data/budgets.json). */
	double BudgetP99Ms = 16.6;
	double BudgetSingleFrameMs = 50.0;
	int32 BudgetMissedCollisions = 0;
	int32 BudgetLogErrors = 0;
	double BudgetMinMeasuredSeconds = 30.0;
	FString ExpectedGpuVendor;
	FIntPoint OutputResolution = FIntPoint(1920, 1080);

	bool bValid = false;
	FString Error;

	/** Lit les fichiers et la ligne de commande ; en cas de donnée invalide, bValid = false et Error explique pourquoi. */
	static FValidationRunSettings Load();

	/** Pose les variables communes, du profil et de la mise à l'échelle, puis le pourcentage d'écran. */
	bool ApplyConsoleVariables();
};
