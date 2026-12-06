#include "DesertRelief.h"

#include "Dom/JsonObject.h"
#include "Math/RandomStream.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
	uint32 Hash3(int32 X, int32 Y, uint32 Seed)
	{
		uint32 H = static_cast<uint32>(X) * 0x8da6b343u ^ static_cast<uint32>(Y) * 0xd8163841u ^ Seed * 0xcb1ab31fu;
		H ^= H >> 13;
		H *= 0x5bd1e995u;
		H ^= H >> 15;
		return H;
	}

	double Smooth(double T) { return T * T * T * (T * (T * 6.0 - 15.0) + 10.0); }

	bool Number(const TSharedPtr<FJsonObject>& O, const TCHAR* Field, double& Out, FString& Error)
	{
		if (!O.IsValid() || !O->TryGetNumberField(Field, Out))
		{
			Error = FString::Printf(TEXT("champ numérique manquant dans relief : %s"), Field);
			return false;
		}
		return true;
	}

	bool Object(const TSharedPtr<FJsonObject>& O, const TCHAR* Field, TSharedPtr<FJsonObject>& Out, FString& Error)
	{
		const TSharedPtr<FJsonObject>* Found = nullptr;
		if (!O.IsValid() || !O->TryGetObjectField(Field, Found) || Found == nullptr)
		{
			Error = FString::Printf(TEXT("section manquante : %s"), Field);
			return false;
		}
		Out = *Found;
		return true;
	}
}

FDesertRelief::FDesertRelief(const FDesertReliefSettings& InSettings)
	: Settings(InSettings)
{
	FRandomStream Random(Settings.Seed);
	Massifs.Reserve(Settings.MassifCount);
	const double Margin = Settings.HalfSizeM * 0.85;
	for (int32 Index = 0; Index < Settings.MassifCount; ++Index)
	{
		FMassif M;
		M.X = Random.FRandRange(-Margin, Margin);
		M.Y = Random.FRandRange(-Margin, Margin);
		M.Radius = Random.FRandRange(Settings.MassifRadiusMinM, Settings.MassifRadiusMaxM);
		M.Height = Random.FRandRange(Settings.MassifHeightMinM, Settings.MassifHeightMaxM);
		Massifs.Add(M);
	}
	Wadis.Reserve(Settings.WadiCount);
	for (int32 Index = 0; Index < Settings.WadiCount; ++Index)
	{
		const double Angle = Random.FRandRange(0.0, PI);
		FWadi W;
		W.OriginX = Random.FRandRange(-Margin * 0.5, Margin * 0.5);
		W.OriginY = Random.FRandRange(-Margin * 0.5, Margin * 0.5);
		W.DirX = FMath::Cos(Angle);
		W.DirY = FMath::Sin(Angle);
		W.Amplitude = Random.FRandRange(60.0, 160.0);
		W.Wavelength = Random.FRandRange(500.0, 900.0);
		W.Phase = Random.FRandRange(0.0, 2.0 * PI);
		Wadis.Add(W);
	}
}

double FDesertRelief::ValueNoise(double X, double Y, uint32 Salt) const
{
	const double FX = FMath::FloorToDouble(X);
	const double FY = FMath::FloorToDouble(Y);
	const int32 IX = static_cast<int32>(FX);
	const int32 IY = static_cast<int32>(FY);
	const double TX = Smooth(X - FX);
	const double TY = Smooth(Y - FY);
	const uint32 Seed = static_cast<uint32>(Settings.Seed) + Salt;
	const double A = (Hash3(IX, IY, Seed) & 0xffffu) / 65535.0;
	const double B = (Hash3(IX + 1, IY, Seed) & 0xffffu) / 65535.0;
	const double C = (Hash3(IX, IY + 1, Seed) & 0xffffu) / 65535.0;
	const double D = (Hash3(IX + 1, IY + 1, Seed) & 0xffffu) / 65535.0;
	return FMath::Lerp(FMath::Lerp(A, B, TX), FMath::Lerp(C, D, TX), TY) * 2.0 - 1.0;
}

double FDesertRelief::Fbm(double X, double Y, int32 Octaves, uint32 Salt) const
{
	double Sum = 0.0, Amplitude = 0.5, Frequency = 1.0;
	for (int32 Octave = 0; Octave < Octaves; ++Octave)
	{
		Sum += Amplitude * ValueNoise(X * Frequency, Y * Frequency, Salt + static_cast<uint32>(Octave) * 101u);
		Frequency *= 2.0;
		Amplitude *= 0.5;
	}
	return Sum;
}

double FDesertRelief::HeightM(double X, double Y) const
{
	// Dunes transversales au vent, profil dissymétrique (pente douce au vent, face d'avalanche sous le vent).
	const double Theta = FMath::DegreesToRadians(Settings.DuneDirectionDeg);
	const double U = X * FMath::Cos(Theta) + Y * FMath::Sin(Theta);
	const double V = -X * FMath::Sin(Theta) + Y * FMath::Cos(Theta);
	const double Warp = Settings.DuneIrregularity * Settings.DuneWavelengthM * Fbm(V / 420.0, U / 420.0, 3, 11u);
	const double Phase = (U + Warp) / Settings.DuneWavelengthM;
	const double P = Phase - FMath::FloorToDouble(Phase);
	const double Profile = P < 0.72 ? FMath::Pow(P / 0.72, 1.6) : FMath::Pow((1.0 - P) / 0.28, 1.2);
	const double Modulation = FMath::Clamp(0.55 + 0.6 * Fbm(X / 900.0, Y / 900.0, 4, 23u), 0.0, 1.0);
	double Height = Settings.BaseM + Settings.DuneAmplitudeM * Profile * Modulation;

	// Rides et irrégularités fines.
	Height += Settings.RippleAmplitudeM * 0.5 * (1.0 + Fbm(X / Settings.RippleWavelengthM, Y / Settings.RippleWavelengthM, 3, 37u));

	// Massifs tabulaires (gara) : plateau aux bords adoucis, érodé par du bruit.
	for (const FMassif& M : Massifs)
	{
		const double DX = X - M.X, DY = Y - M.Y;
		const double Edge = M.Radius * (1.0 + 0.25 * Fbm(DX / 160.0, DY / 160.0, 3, 53u));
		const double D = FMath::Sqrt(DX * DX + DY * DY) / FMath::Max(Edge, 1.0);
		if (D < 1.0)
		{
			const double Flat = Settings.MassifFlatness;
			const double T = D < Flat ? 0.0 : (D - Flat) / (1.0 - Flat);
			const double Shape = 1.0 - T * T * (3.0 - 2.0 * T);
			const double Mesa = Settings.BaseM + M.Height * Shape * (1.0 + 0.06 * Fbm(DX / 40.0, DY / 40.0, 2, 71u));
			Height = FMath::Max(Height, Mesa);
		}
	}

	// Oueds : lits sinueux creusés dans le reg.
	for (const FWadi& W : Wadis)
	{
		const double LX = X - W.OriginX, LY = Y - W.OriginY;
		const double Along = LX * W.DirX + LY * W.DirY;
		const double Across = -LX * W.DirY + LY * W.DirX - W.Amplitude * FMath::Sin(Along / W.Wavelength * 2.0 * PI + W.Phase);
		const double Q = Across / Settings.WadiWidthM;
		Height -= Settings.WadiDepthM * FMath::Exp(-Q * Q);
	}
	return Height;
}

bool FDesertRelief::Load(const FString& MondeJsonPath, FDesertReliefSettings& Out, FString& Error)
{
	FString Text;
	TSharedPtr<FJsonObject> Root;
	if (!FFileHelper::LoadFileToString(Text, *MondeJsonPath))
	{
		Error = FString::Printf(TEXT("fichier illisible : %s"), *MondeJsonPath);
		return false;
	}
	const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Text);
	if (!FJsonSerializer::Deserialize(Reader, Root) || !Root.IsValid())
	{
		Error = TEXT("monde.json invalide");
		return false;
	}
	double Seed = 0.0, Side = 0.0;
	TSharedPtr<FJsonObject> Relief, Dunes, Ripples, Mass, Wadi, Land;
	if (!Number(Root, TEXT("graine"), Seed, Error) || !Object(Root, TEXT("relief"), Relief, Error) || !Object(Root, TEXT("paysage"), Land, Error)
		|| !Number(Land, TEXT("cote_m"), Side, Error) || !Object(Relief, TEXT("dunes"), Dunes, Error) || !Object(Relief, TEXT("ondulations"), Ripples, Error)
		|| !Object(Relief, TEXT("massifs"), Mass, Error) || !Object(Relief, TEXT("oueds"), Wadi, Error))
	{
		return false;
	}
	double MassifCount = 0.0, WadiCount = 0.0;
	Out.Seed = static_cast<int32>(Seed);
	Out.HalfSizeM = Side * 0.5;
	const bool bOk = Number(Relief, TEXT("altitude_base_m"), Out.BaseM, Error) && Number(Dunes, TEXT("amplitude_m"), Out.DuneAmplitudeM, Error)
		&& Number(Dunes, TEXT("longueur_onde_m"), Out.DuneWavelengthM, Error) && Number(Dunes, TEXT("direction_vent_deg"), Out.DuneDirectionDeg, Error)
		&& Number(Dunes, TEXT("irregularite"), Out.DuneIrregularity, Error) && Number(Ripples, TEXT("amplitude_m"), Out.RippleAmplitudeM, Error)
		&& Number(Ripples, TEXT("longueur_onde_m"), Out.RippleWavelengthM, Error) && Number(Mass, TEXT("nombre"), MassifCount, Error)
		&& Number(Mass, TEXT("rayon_min_m"), Out.MassifRadiusMinM, Error) && Number(Mass, TEXT("rayon_max_m"), Out.MassifRadiusMaxM, Error)
		&& Number(Mass, TEXT("hauteur_min_m"), Out.MassifHeightMinM, Error) && Number(Mass, TEXT("hauteur_max_m"), Out.MassifHeightMaxM, Error)
		&& Number(Mass, TEXT("aplatissement"), Out.MassifFlatness, Error) && Number(Wadi, TEXT("nombre"), WadiCount, Error)
		&& Number(Wadi, TEXT("largeur_m"), Out.WadiWidthM, Error) && Number(Wadi, TEXT("profondeur_m"), Out.WadiDepthM, Error);
	if (!bOk)
	{
		return false;
	}
	Out.MassifCount = static_cast<int32>(MassifCount);
	Out.WadiCount = static_cast<int32>(WadiCount);
	if (Out.DuneWavelengthM <= 1.0 || Out.RippleWavelengthM <= 1.0 || Out.WadiWidthM <= 0.0 || Out.MassifFlatness < 0.0 || Out.MassifFlatness >= 1.0
		|| Out.MassifCount < 0 || Out.MassifCount > 64 || Out.WadiCount < 0 || Out.WadiCount > 32 || Out.HalfSizeM <= 0.0)
	{
		Error = TEXT("paramètres de relief hors bornes");
		return false;
	}
	return true;
}
