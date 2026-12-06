#pragma once

#include "CoreMinimal.h"

/** Paramètres du relief (Data/monde.json, section « relief »). */
struct FDesertReliefSettings
{
	int32 Seed = 0;
	double BaseM = 0.0;
	double DuneAmplitudeM = 0.0;
	double DuneWavelengthM = 1.0;
	double DuneDirectionDeg = 0.0;
	double DuneIrregularity = 0.0;
	double RippleAmplitudeM = 0.0;
	double RippleWavelengthM = 1.0;
	int32 MassifCount = 0;
	double MassifRadiusMinM = 1.0;
	double MassifRadiusMaxM = 1.0;
	double MassifHeightMinM = 0.0;
	double MassifHeightMaxM = 0.0;
	double MassifFlatness = 0.5;
	int32 WadiCount = 0;
	double WadiWidthM = 1.0;
	double WadiDepthM = 0.0;
	double HalfSizeM = 2048.0;
};

/**
 * Relief saharien déterministe : mêmes paramètres et même graine donnent exactement les mêmes hauteurs.
 * Les massifs et les oueds sont tirés une fois à la construction ; l'évaluation d'un point ne réserve aucune mémoire.
 */
class FDesertRelief
{
public:
	explicit FDesertRelief(const FDesertReliefSettings& InSettings);

	/** Hauteur en mètres au point (X, Y) exprimé en mètres depuis le centre du terrain. */
	double HeightM(double X, double Y) const;

	/** Lit la section « relief » et la graine de monde.json. */
	static bool Load(const FString& MondeJsonPath, FDesertReliefSettings& Out, FString& Error);

private:
	struct FMassif { double X, Y, Radius, Height; };
	struct FWadi { double OriginX, OriginY, DirX, DirY, Amplitude, Wavelength, Phase; };

	double ValueNoise(double X, double Y, uint32 Salt) const;
	double Fbm(double X, double Y, int32 Octaves, uint32 Salt) const;

	FDesertReliefSettings Settings;
	TArray<FMassif> Massifs;
	TArray<FWadi> Wadis;
};
