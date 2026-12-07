#include "SaharaRelief.h"

#include "Async/ParallelFor.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
uint32 Hash3(int32 X, int32 Y, uint32 Seed)
{
    uint32 H = (static_cast<uint32>(X) * 0x8da6b343u) ^ (static_cast<uint32>(Y) * 0xd8163841u) ^ (Seed * 0xcb1ab31fu);
    H ^= H >> 13;
    H *= 0x5bd1e995u;
    H ^= H >> 15;
    return H;
}

double Quintic(double T) { return T * T * T * (T * (T * 6.0 - 15.0) + 10.0); }

double SmoothStep(double Edge0, double Edge1, double X)
{
    const double T = FMath::Clamp((X - Edge0) / (Edge1 - Edge0), 0.0, 1.0);
    return T * T * (3.0 - 2.0 * T);
}

double SmoothMin(double A, double B, double K)
{
    const double H = FMath::Max(K - FMath::Abs(A - B), 0.0) / K;
    return FMath::Min(A, B) - H * H * K * 0.25;
}

/** Lecture stricte : toute absence ou erreur de type produit un message qui nomme le champ. */
class FReader
{
public:
    explicit FReader(FString& InError) : Error(InError) {}

    bool Object(const TSharedPtr<FJsonObject>& Parent, const TCHAR* Field, TSharedPtr<FJsonObject>& Out)
    {
        const TSharedPtr<FJsonObject>* Found = nullptr;
        if (!Parent.IsValid() || !Parent->TryGetObjectField(Field, Found) || Found == nullptr || !Found->IsValid())
        {
            return Fail(Field, TEXT("objet"));
        }
        Out = *Found;
        return true;
    }

    bool Number(const TSharedPtr<FJsonObject>& Parent, const TCHAR* Field, double& Out, double Min, double Max)
    {
        if (!Parent.IsValid() || !Parent->TryGetNumberField(Field, Out) || !FMath::IsFinite(Out))
        {
            return Fail(Field, TEXT("nombre"));
        }
        if (Out < Min || Out > Max)
        {
            Error = FString::Printf(TEXT("relief.json : %s = %g hors de [%g, %g]"), Field, Out, Min, Max);
            return false;
        }
        return true;
    }

    bool Integer(const TSharedPtr<FJsonObject>& Parent, const TCHAR* Field, int32& Out, int32 Min, int32 Max)
    {
        double Value = 0.0;
        if (!Number(Parent, Field, Value, Min, Max))
        {
            return false;
        }
        if (Value != FMath::FloorToDouble(Value))
        {
            Error = FString::Printf(TEXT("relief.json : %s doit être entier"), Field);
            return false;
        }
        Out = static_cast<int32>(Value);
        return true;
    }

    bool Point(const TSharedPtr<FJsonObject>& Parent, const TCHAR* Field, FVector2D& Out, double Limit)
    {
        const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
        if (!Parent.IsValid() || !Parent->TryGetArrayField(Field, Values) || Values == nullptr)
        {
            return Fail(Field, TEXT("tableau [x, y]"));
        }
        return PointFrom(*Values, Field, Out, Limit);
    }

    bool PointFrom(const TArray<TSharedPtr<FJsonValue>>& Values, const TCHAR* Field, FVector2D& Out, double Limit)
    {
        double X = 0.0, Y = 0.0;
        if (Values.Num() != 2 || !Values[0].IsValid() || !Values[1].IsValid() || !Values[0]->TryGetNumber(X) || !Values[1]->TryGetNumber(Y))
        {
            return Fail(Field, TEXT("tableau [x, y]"));
        }
        if (FMath::Abs(X) > Limit || FMath::Abs(Y) > Limit)
        {
            Error = FString::Printf(TEXT("relief.json : %s (%g, %g) hors du terrain utile (±%g m)"), Field, X, Y, Limit);
            return false;
        }
        Out = FVector2D(X, Y);
        return true;
    }

    bool Points(const TSharedPtr<FJsonObject>& Parent, const TCHAR* Field, TArray<FVector2D>& Out, double Limit)
    {
        const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
        if (!Parent.IsValid() || !Parent->TryGetArrayField(Field, Values) || Values == nullptr || Values->Num() < 2 || Values->Num() > 64)
        {
            return Fail(Field, TEXT("tableau de 2 à 64 points"));
        }
        Out.Reset(Values->Num());
        for (const TSharedPtr<FJsonValue>& Value : *Values)
        {
            const TArray<TSharedPtr<FJsonValue>>* Pair = nullptr;
            FVector2D P;
            if (!Value.IsValid() || !Value->TryGetArray(Pair) || Pair == nullptr || !PointFrom(*Pair, Field, P, Limit))
            {
                return Error.IsEmpty() ? Fail(Field, TEXT("point [x, y]")) : false;
            }
            Out.Add(P);
        }
        return true;
    }

    bool Array(const TSharedPtr<FJsonObject>& Parent, const TCHAR* Field, const TArray<TSharedPtr<FJsonValue>>*& Out, int32 MaxCount)
    {
        if (!Parent.IsValid() || !Parent->TryGetArrayField(Field, Out) || Out == nullptr || Out->Num() > MaxCount)
        {
            return Fail(Field, *FString::Printf(TEXT("tableau d'au plus %d éléments"), MaxCount));
        }
        return true;
    }

private:
    bool Fail(const TCHAR* Field, const TCHAR* Expected)
    {
        Error = FString::Printf(TEXT("relief.json : champ « %s » absent ou invalide (attendu : %s)"), Field, Expected);
        return false;
    }

    FString& Error;
};
}

bool FSaharaRelief::Load(const FString& Path, FString& OutError)
{
    OutError.Reset();
    FString Text;
    if (!FFileHelper::LoadFileToString(Text, *Path))
    {
        OutError = FString::Printf(TEXT("relief.json illisible : %s"), *Path);
        return false;
    }
    TSharedPtr<FJsonObject> Root;
    if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid())
    {
        OutError = FString::Printf(TEXT("relief.json : JSON invalide (%s)"), *Path);
        return false;
    }
    FReader R(OutError);
    int32 Schema = 0;
    TSharedPtr<FJsonObject> Land, Reg, Erg, Star, Marks, Soils, Quality;
    if (!R.Integer(Root, TEXT("schema_version"), Schema, 1, 1) || !R.Integer(Root, TEXT("graine"), Seed, 0, MAX_int32)
        || !R.Object(Root, TEXT("paysage"), Land) || !R.Object(Root, TEXT("reg"), Reg) || !R.Object(Root, TEXT("erg"), Erg)
        || !R.Object(Root, TEXT("dune_etoilee"), Star) || !R.Object(Root, TEXT("reperes"), Marks) || !R.Object(Root, TEXT("sols"), Soils)
        || !R.Object(Root, TEXT("qualite"), Quality))
    {
        return false;
    }
    if (!R.Integer(Land, TEXT("composants_par_cote"), ComponentCount, 1, 32) || !R.Integer(Land, TEXT("sections_par_composant"), SectionsPerComponent, 1, 2)
        || !R.Integer(Land, TEXT("quads_par_section"), QuadsPerSection, 7, 255) || !R.Integer(Land, TEXT("composants_par_proxy"), ComponentsPerProxy, 1, 16)
        || !R.Number(Land, TEXT("espacement_m"), SpacingM, 0.25, 8.0) || !R.Number(Land, TEXT("echelle_z_pourcent"), ScaleZPercent, 10.0, 400.0))
    {
        return false;
    }
    if (!FMath::IsPowerOfTwo(QuadsPerSection + 1))
    {
        OutError = TEXT("relief.json : quads_par_section doit valoir 7, 15, 31, 63, 127 ou 255");
        return false;
    }
    if (!R.Number(Quality, TEXT("pente_praticable_max_deg"), WalkableSlopeDeg, 5.0, 60.0) || !R.Number(Quality, TEXT("pente_max_deg"), MaxSlopeDeg, 20.0, 89.0)
        || !R.Number(Quality, TEXT("torsion_max_m"), MaxTwistM, 0.01, 5.0) || !R.Number(Quality, TEXT("marge_bord_m"), EdgeMarginM, 0.0, 1000.0))
    {
        return false;
    }
    const double Limit = GetHalfSizeM() - EdgeMarginM;
    if (Limit <= 0.0)
    {
        OutError = TEXT("relief.json : marge_bord_m plus grande que le demi-terrain");
        return false;
    }

    if (!R.Number(Reg, TEXT("altitude_m"), RegAltitude, -200.0, 200.0) || !R.Number(Reg, TEXT("pente_est"), RegSlopeEast, -0.05, 0.05)
        || !R.Number(Reg, TEXT("pente_sud"), RegSlopeSouth, -0.05, 0.05) || !R.Number(Reg, TEXT("ondulation_amplitude_m"), RegWaveAmplitude, 0.0, 50.0)
        || !R.Number(Reg, TEXT("ondulation_longueur_m"), RegWaveLength, 10.0, 10000.0) || !R.Number(Reg, TEXT("rugosite_amplitude_m"), RegRoughAmplitude, 0.0, 5.0)
        || !R.Number(Reg, TEXT("rugosite_longueur_m"), RegRoughLength, 4.0, 1000.0))
    {
        return false;
    }

    if (!R.Point(Erg, TEXT("centre_m"), ErgCenter, Limit) || !R.Point(Erg, TEXT("rayons_m"), ErgRadii, 5000.0) || !R.Number(Erg, TEXT("bordure_m"), ErgBorder, 1.0, 2000.0)
        || !R.Number(Erg, TEXT("amplitude_m"), ErgAmplitude, 0.0, 80.0) || !R.Number(Erg, TEXT("longueur_onde_m"), ErgWavelength, 20.0, 2000.0)
        || !R.Number(Erg, TEXT("direction_vent_deg"), ErgWindDeg, -360.0, 360.0) || !R.Number(Erg, TEXT("irregularite"), ErgIrregularity, 0.0, 2.0)
        || !R.Number(Erg, TEXT("arrondi_crete_m"), ErgCrestRounding, 0.5, 200.0) || !R.Number(Erg, TEXT("arrondi_creux"), ErgTroughRounding, 0.0, 1.0)
        || !R.Number(Erg, TEXT("ondes_secondaires_amplitude_m"), ErgRippleAmplitude, 0.0, 5.0) || !R.Number(Erg, TEXT("ondes_secondaires_longueur_m"), ErgRippleLength, 4.0, 500.0))
    {
        return false;
    }
    if (ErgRadii.X < ErgBorder || ErgRadii.Y < ErgBorder)
    {
        OutError = TEXT("relief.json : erg.rayons_m doivent dépasser erg.bordure_m");
        return false;
    }

    if (!R.Point(Star, TEXT("centre_m"), StarCenter, Limit) || !R.Number(Star, TEXT("rayon_m"), StarRadius, 20.0, 2000.0) || !R.Number(Star, TEXT("hauteur_m"), StarHeight, 0.0, 200.0)
        || !R.Integer(Star, TEXT("bras"), StarArms, 0, 12) || !R.Number(Star, TEXT("amplitude_bras"), StarArmAmplitude, 0.0, 1.0) || !R.Number(Star, TEXT("torsion"), StarTwist, -2.0, 2.0))
    {
        return false;
    }

    const TArray<TSharedPtr<FJsonValue>>* List = nullptr;
    if (!R.Array(Root, TEXT("oueds"), List, 16))
    {
        return false;
    }
    Wadis.Reset(List->Num());
    for (int32 Index = 0; Index < List->Num(); ++Index)
    {
        const TSharedPtr<FJsonObject> Item = (*List)[Index].IsValid() ? (*List)[Index]->AsObject() : nullptr;
        FWadiDef& W = Wadis.AddDefaulted_GetRef();
        TArray<FVector2D> Control;
        double Meander = 0.0, MeanderLength = 1.0;
        if (!R.Points(Item, TEXT("points_m"), Control, Limit) || !R.Number(Item, TEXT("largeur_lit_m"), W.BedWidthM, 2.0, 400.0)
            || !R.Number(Item, TEXT("largeur_berges_m"), W.BankWidthM, 2.0, 400.0) || !R.Number(Item, TEXT("profondeur_m"), W.DepthM, 0.0, 50.0)
            || !R.Number(Item, TEXT("meandre_amplitude_m"), Meander, 0.0, 500.0) || !R.Number(Item, TEXT("meandre_longueur_m"), MeanderLength, 20.0, 5000.0))
        {
            return false;
        }
        BuildCurve(Control, Meander, MeanderLength, 211u + static_cast<uint32>(Index) * 17u, W.Curve);
    }

    if (!R.Array(Root, TEXT("cretes"), List, 16))
    {
        return false;
    }
    Ridges.Reset(List->Num());
    for (int32 Index = 0; Index < List->Num(); ++Index)
    {
        const TSharedPtr<FJsonObject> Item = (*List)[Index].IsValid() ? (*List)[Index]->AsObject() : nullptr;
        FRidgeDef& C = Ridges.AddDefaulted_GetRef();
        TArray<FVector2D> Control;
        double Sinuosity = 0.0;
        if (!R.Points(Item, TEXT("points_m"), Control, Limit) || !R.Number(Item, TEXT("hauteur_m"), C.HeightM, 0.0, 200.0)
            || !R.Number(Item, TEXT("demi_largeur_m"), C.HalfWidthM, 10.0, 1000.0) || !R.Number(Item, TEXT("sinuosite_m"), Sinuosity, 0.0, 500.0))
        {
            return false;
        }
        BuildCurve(Control, Sinuosity, 400.0, 307u + static_cast<uint32>(Index) * 17u, C.Curve);
    }

    if (!R.Array(Root, TEXT("garas"), List, 32))
    {
        return false;
    }
    Garas.Reset(List->Num());
    for (const TSharedPtr<FJsonValue>& Value : *List)
    {
        const TSharedPtr<FJsonObject> Item = Value.IsValid() ? Value->AsObject() : nullptr;
        FGaraDef& G = Garas.AddDefaulted_GetRef();
        if (!R.Point(Item, TEXT("centre_m"), G.Center, Limit) || !R.Number(Item, TEXT("rayon_m"), G.RadiusM, 20.0, 2000.0) || !R.Number(Item, TEXT("hauteur_m"), G.HeightM, 0.0, 200.0)
            || !R.Number(Item, TEXT("plateau"), G.Plateau, 0.05, 0.95) || !R.Number(Item, TEXT("talus_m"), G.TalusM, 1.0, 1000.0))
        {
            return false;
        }
    }

    if (!R.Array(Root, TEXT("pitons"), List, 64))
    {
        return false;
    }
    Pitons.Reset(List->Num());
    for (const TSharedPtr<FJsonValue>& Value : *List)
    {
        const TSharedPtr<FJsonObject> Item = Value.IsValid() ? Value->AsObject() : nullptr;
        FPitonDef& P = Pitons.AddDefaulted_GetRef();
        if (!R.Point(Item, TEXT("centre_m"), P.Center, Limit) || !R.Number(Item, TEXT("rayon_m"), P.RadiusM, 4.0, 500.0) || !R.Number(Item, TEXT("hauteur_m"), P.HeightM, 0.0, 200.0))
        {
            return false;
        }
    }

    if (!R.Point(Marks, TEXT("camp_m"), Camp, Limit) || !R.Point(Marks, TEXT("oasis_m"), Oasis, Limit) || !R.Number(Marks, TEXT("rayon_plat_camp_m"), CampFlatRadius, 1.0, 500.0))
    {
        return false;
    }

    const TArray<TSharedPtr<FJsonValue>>* Layers = nullptr;
    if (!R.Array(Soils, TEXT("couches"), Layers, static_cast<int32>(ESaharaLayer::Count)))
    {
        return false;
    }
    static const TCHAR* Expected[] = { TEXT("sable"), TEXT("reg"), TEXT("oued"), TEXT("roche") };
    if (Layers->Num() != static_cast<int32>(ESaharaLayer::Count))
    {
        OutError = TEXT("relief.json : sols.couches doit lister exactement sable, reg, oued, roche");
        return false;
    }
    for (int32 Index = 0; Index < Layers->Num(); ++Index)
    {
        FString Name;
        if (!(*Layers)[Index].IsValid() || !(*Layers)[Index]->TryGetString(Name) || Name != Expected[Index])
        {
            OutError = TEXT("relief.json : sols.couches doit lister exactement sable, reg, oued, roche, dans cet ordre");
            return false;
        }
    }
    if (!R.Number(Soils, TEXT("pente_roche_deg"), RockSlopeDeg, 5.0, 85.0) || !R.Number(Soils, TEXT("transition_pente_deg"), RockTransitionDeg, 0.5, 30.0)
        || !R.Number(Soils, TEXT("nappes_sable_couverture"), SandSheetCoverage, 0.0, 1.0) || !R.Number(Soils, TEXT("nappes_sable_longueur_m"), SandSheetLength, 10.0, 5000.0)
        || !R.Integer(Soils, TEXT("poids_minimal"), MinimumWeight, 1, 16))
    {
        return false;
    }
    return true;
}

double FSaharaRelief::ValueNoise(double X, double Y, uint32 Salt) const
{
    const double FX = FMath::FloorToDouble(X);
    const double FY = FMath::FloorToDouble(Y);
    const int32 IX = static_cast<int32>(FX);
    const int32 IY = static_cast<int32>(FY);
    const double TX = Quintic(X - FX);
    const double TY = Quintic(Y - FY);
    const uint32 S = static_cast<uint32>(Seed) + Salt;
    const double A = (Hash3(IX, IY, S) & 0xffffu) / 65535.0;
    const double B = (Hash3(IX + 1, IY, S) & 0xffffu) / 65535.0;
    const double C = (Hash3(IX, IY + 1, S) & 0xffffu) / 65535.0;
    const double D = (Hash3(IX + 1, IY + 1, S) & 0xffffu) / 65535.0;
    return ((A + (B - A) * TX) * (1.0 - TY) + (C + (D - C) * TX) * TY) * 2.0 - 1.0;
}

double FSaharaRelief::Fbm(double X, double Y, int32 Octaves, uint32 Salt) const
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

void FSaharaRelief::BuildCurve(const TArray<FVector2D>& Control, double MeanderM, double MeanderLengthM, uint32 Salt, FCurve& Out) const
{
    // Catmull-Rom échantillonnée tous les 10 m environ, extrémités prolongées par symétrie.
    TArray<FVector2D> Ext;
    Ext.Reserve(Control.Num() + 2);
    Ext.Add(Control[0] * 2.0 - Control[1]);
    Ext.Append(Control);
    Ext.Add(Control.Last() * 2.0 - Control[Control.Num() - 2]);
    Out.Points.Reset();
    for (int32 Index = 1; Index < Ext.Num() - 2; ++Index)
    {
        const FVector2D P0 = Ext[Index - 1], P1 = Ext[Index], P2 = Ext[Index + 1], P3 = Ext[Index + 2];
        const int32 Steps = FMath::Max(2, FMath::CeilToInt32(FVector2D::Distance(P1, P2) / 10.0));
        for (int32 K = 0; K < Steps; ++K)
        {
            const double T = static_cast<double>(K) / Steps;
            Out.Points.Add(0.5 * ((2.0 * P1) + (-P0 + P2) * T + (2.0 * P0 - 5.0 * P1 + 4.0 * P2 - P3) * T * T + (-P0 + 3.0 * P1 - 3.0 * P2 + P3) * T * T * T));
        }
    }
    Out.Points.Add(Control.Last());

    const int32 Count = Out.Points.Num();
    TArray<double> Along;
    Along.SetNumZeroed(Count);
    for (int32 Index = 1; Index < Count; ++Index)
    {
        Along[Index] = Along[Index - 1] + FVector2D::Distance(Out.Points[Index - 1], Out.Points[Index]);
    }
    if (MeanderM > 0.0)
    {
        // Méandres : décalage le long de la normale, nul aux deux extrémités.
        const double Total = Along.Last();
        TArray<FVector2D> Shifted;
        Shifted.SetNumUninitialized(Count);
        for (int32 Index = 0; Index < Count; ++Index)
        {
            const int32 SegmentStart = FMath::Min(Index, Count - 2);
            const FVector2D Tangent = (Out.Points[SegmentStart + 1] - Out.Points[SegmentStart]).GetSafeNormal();
            const FVector2D Normal(-Tangent.Y, Tangent.X);
            const double Fade = FMath::Min(1.0, FMath::Min(Along[Index], Total - Along[Index]) / 200.0);
            const double Offset = MeanderM * Fbm(Along[Index] / MeanderLengthM, static_cast<double>(Salt) * 0.37, 3, Salt) * Fade;
            Shifted[Index] = Out.Points[Index] + Normal * Offset;
        }
        Out.Points = MoveTemp(Shifted);
    }
    Out.Distances.SetNumZeroed(Count);
    Out.Bounds = FBox2D(ForceInit);
    Out.Bounds += Out.Points[0];
    for (int32 Index = 1; Index < Count; ++Index)
    {
        Out.Distances[Index] = Out.Distances[Index - 1] + FVector2D::Distance(Out.Points[Index - 1], Out.Points[Index]);
        Out.Bounds += Out.Points[Index];
    }
    Out.Length = Out.Distances.Last();
}

bool FSaharaRelief::NearestOnCurve(const FCurve& Curve, double X, double Y, double MaxDistance, double& OutDistance, double& OutAlong)
{
    if (X < Curve.Bounds.Min.X - MaxDistance || X > Curve.Bounds.Max.X + MaxDistance || Y < Curve.Bounds.Min.Y - MaxDistance || Y > Curve.Bounds.Max.Y + MaxDistance)
    {
        return false;
    }
    double Best = TNumericLimits<double>::Max();
    double BestAlong = 0.0;
    for (int32 Index = 0; Index + 1 < Curve.Points.Num(); ++Index)
    {
        const FVector2D A = Curve.Points[Index];
        const FVector2D AB = Curve.Points[Index + 1] - A;
        const double Length2 = AB.SizeSquared();
        const double T = Length2 > 0.0 ? FMath::Clamp(((X - A.X) * AB.X + (Y - A.Y) * AB.Y) / Length2, 0.0, 1.0) : 0.0;
        const double DX = X - (A.X + T * AB.X);
        const double DY = Y - (A.Y + T * AB.Y);
        const double D = FMath::Sqrt(DX * DX + DY * DY);
        if (D < Best)
        {
            Best = D;
            BestAlong = Curve.Distances[Index] + T * FMath::Sqrt(Length2);
        }
    }
    OutDistance = Best;
    OutAlong = BestAlong;
    return Best <= MaxDistance;
}

double FSaharaRelief::RegBase(double X, double Y) const
{
    return RegAltitude + RegSlopeEast * X + RegSlopeSouth * Y + RegWaveAmplitude * Fbm(X / RegWaveLength, Y / RegWaveLength, 3, 7u);
}

void FSaharaRelief::Sample(double X, double Y, FSaharaSample& Out) const
{
    const double Base = RegBase(X, Y);
    double Height = Base + RegRoughAmplitude * Fbm(X / RegRoughLength, Y / RegRoughLength, 3, 13u);
    double Sand = 0.0, Wadi = 0.0, Rock = 0.0;

    // Erg : dunes transversales au vent, crêtes et creux arrondis.
    const double EX = (X - ErgCenter.X) / ErgRadii.X;
    const double EY = (Y - ErgCenter.Y) / ErgRadii.Y;
    const double Ellipse = FMath::Sqrt(EX * EX + EY * EY);
    if (Ellipse < 1.2)
    {
        const double E = Ellipse + 0.12 * Fbm(X / 300.0, Y / 300.0, 3, 19u);
        const double Edge = ErgBorder / ((ErgRadii.X + ErgRadii.Y) * 0.5);
        const double Mask = 1.0 - SmoothStep(1.0 - Edge, 1.0, E);
        if (Mask > 0.0)
        {
            const double Theta = FMath::DegreesToRadians(ErgWindDeg);
            const double U = X * FMath::Cos(Theta) + Y * FMath::Sin(Theta);
            const double V = -X * FMath::Sin(Theta) + Y * FMath::Cos(Theta);
            const double Warp = ErgIrregularity * ErgWavelength * Fbm(V / 420.0, U / 420.0, 3, 11u);
            const double Phase = (U + Warp) / ErgWavelength;
            const double P = Phase - FMath::FloorToDouble(Phase);
            const double Up = FMath::Pow(P / 0.72, 1.6);
            const double Down = FMath::Pow(FMath::Abs((1.0 - P) / 0.28), 1.2);
            double Profile = FMath::Max(SmoothMin(Up, Down, ErgCrestRounding / ErgWavelength * 4.0), 0.0);
            Profile = FMath::Sqrt(Profile * Profile + ErgTroughRounding * ErgTroughRounding) - ErgTroughRounding;
            const double Modulation = FMath::Clamp(0.55 + 0.6 * Fbm(X / 900.0, Y / 900.0, 4, 23u), 0.0, 1.0);
            const double Dunes = ErgAmplitude * Profile * Modulation
                + ErgRippleAmplitude * 0.5 * (1.0 + Fbm(U / ErgRippleLength, V / (ErgRippleLength * 3.0), 2, 29u));
            Sand = Mask * FMath::Clamp(0.4 + Profile, 0.0, 1.0);
            Height += Mask * Dunes;
        }
    }

    // Dune étoilée : dôme gaussien et bras radiaux estompés près du sommet.
    {
        const double DX = X - StarCenter.X, DY = Y - StarCenter.Y;
        const double Radius = FMath::Sqrt(DX * DX + DY * DY);
        if (Radius < 1.6 * StarRadius)
        {
            const double Angle = FMath::Atan2(DY, DX);
            const double Cosine = FMath::Cos(StarArms * Angle + StarTwist * 2.0 * PI * Radius / StarRadius);
            const double Arms = 1.0 - StarArmAmplitude * SmoothStep(0.12 * StarRadius, 0.55 * StarRadius, Radius) * (1.0 - Cosine * Cosine);
            const double Dome = StarHeight * FMath::Exp(-1.6 * FMath::Square(Radius / StarRadius)) * Arms * (1.0 - SmoothStep(1.2 * StarRadius, 1.6 * StarRadius, Radius));
            Height += Dome;
            Sand = FMath::Max(Sand, SmoothStep(0.0, 4.0, Dome));
        }
    }

    // Gara : plateau, corniche et talus d'éboulis, contours irréguliers.
    for (const FGaraDef& G : Garas)
    {
        const double DX = X - G.Center.X, DY = Y - G.Center.Y;
        const double Distance = FMath::Sqrt(DX * DX + DY * DY);
        if (Distance > (G.RadiusM + G.TalusM) / 0.85)
        {
            continue;
        }
        const double RR = Distance * (1.0 + 0.12 * Fbm(DX / 160.0, DY / 160.0, 3, 53u));
        const double Plateau = G.RadiusM * G.Plateau;
        const double Top = G.HeightM * (1.0 + 0.03 * Fbm(DX / 50.0, DY / 50.0, 2, 71u));
        double F = 0.0;
        if (RR < Plateau)
        {
            F = Top;
        }
        else if (RR < G.RadiusM)
        {
            F = Top * (1.0 - 0.78 * SmoothStep(Plateau, G.RadiusM, RR));
        }
        else
        {
            F = 0.22 * Top * FMath::Square(1.0 - SmoothStep(G.RadiusM, G.RadiusM + G.TalusM, RR));
        }
        Height += F;
        Rock = FMath::Max(Rock, 1.0 - SmoothStep(G.RadiusM + 0.25 * G.TalusM, G.RadiusM + 0.6 * G.TalusM, RR));
    }

    // Crêtes rocheuses.
    for (const FRidgeDef& C : Ridges)
    {
        double Distance = 0.0, Along = 0.0;
        if (!NearestOnCurve(C.Curve, X, Y, C.HalfWidthM / 0.85, Distance, Along))
        {
            continue;
        }
        const double Variation = 0.78 + 0.22 * Fbm(Along / 180.0, 3.3, 3, 83u);
        const double Ends = SmoothStep(0.0, 150.0, Along) * SmoothStep(0.0, 150.0, C.Curve.Length - Along);
        const double F = C.HeightM * Variation * Ends * (1.0 - SmoothStep(0.0, C.HalfWidthM, Distance * (1.0 + 0.15 * Fbm(X / 90.0, Y / 90.0, 2, 89u))));
        Height += F;
        Rock = FMath::Max(Rock, SmoothStep(0.3 * C.HeightM, 0.5 * C.HeightM, F));
    }

    // Pitons.
    for (const FPitonDef& P : Pitons)
    {
        const double DX = X - P.Center.X, DY = Y - P.Center.Y;
        const double Distance = FMath::Sqrt(DX * DX + DY * DY);
        if (Distance > 2.2 * P.RadiusM / 0.85)
        {
            continue;
        }
        const double RR = Distance * (1.0 + 0.1 * Fbm(DX / 30.0, DY / 30.0, 2, 97u));
        Height += P.HeightM * (1.0 - SmoothStep(0.3 * P.RadiusM, 1.15 * P.RadiusM, RR))
            + 0.12 * P.HeightM * FMath::Square(1.0 - SmoothStep(P.RadiusM, 2.2 * P.RadiusM, RR));
        Rock = FMath::Max(Rock, 1.0 - SmoothStep(1.4 * P.RadiusM, 1.9 * P.RadiusM, RR));
    }

    // Camp : aire aplanie sur le reg.
    {
        const double Distance = FVector2D::Distance(FVector2D(X, Y), Camp);
        if (Distance < 2.0 * CampFlatRadius)
        {
            Height += (Base - Height) * (1.0 - SmoothStep(CampFlatRadius, 2.0 * CampFlatRadius, Distance));
        }
    }

    // Oueds : lit plat et berges douces creusés sous le reg.
    for (const FWadiDef& W : Wadis)
    {
        double Distance = 0.0, Along = 0.0;
        if (!NearestOnCurve(W.Curve, X, Y, W.BedWidthM * 0.5 * 1.35 + W.BankWidthM, Distance, Along))
        {
            continue;
        }
        const double Bed = W.BedWidthM * 0.5 * (1.0 + 0.35 * Fbm(Along / 140.0, 1.7, 2, 223u));
        const double Mask = 1.0 - SmoothStep(Bed, Bed + W.BankWidthM, Distance);
        const double BedHeight = Base - W.DepthM;
        Height += (FMath::Min(Height, BedHeight) - Height) * Mask;
        Wadi = FMath::Max(Wadi, Mask);
    }

    Out.HeightM = Height;
    Out.Sand = Sand;
    Out.Wadi = Wadi;
    Out.RockFeature = Rock;
}

double FSaharaRelief::HeightM(double X, double Y) const
{
    FSaharaSample Point;
    Sample(X, Y, Point);
    return Point.HeightM;
}

void FSaharaRelief::Generate(FSaharaGrid& Out) const
{
    const int32 Size = GetVertexCount();
    const double Half = GetHalfSizeM();
    const int32 Count = Size * Size;
    Out.Size = Size;
    Out.Heights.SetNumUninitialized(Count);
    Out.Sand.SetNumUninitialized(Count);
    Out.Wadi.SetNumUninitialized(Count);
    Out.RockFeature.SetNumUninitialized(Count);
    for (TArray<uint8>& Layer : Out.Weights)
    {
        Layer.SetNumUninitialized(Count);
    }

    ParallelFor(Size, [this, &Out, Size, Half](int32 J)
    {
        FSaharaSample Point;
        const double Y = J * SpacingM - Half;
        for (int32 I = 0; I < Size; ++I)
        {
            Sample(I * SpacingM - Half, Y, Point);
            const int32 Index = J * Size + I;
            Out.Heights[Index] = static_cast<float>(Point.HeightM);
            Out.Sand[Index] = static_cast<float>(Point.Sand);
            Out.Wadi[Index] = static_cast<float>(Point.Wadi);
            Out.RockFeature[Index] = static_cast<float>(Point.RockFeature);
        }
    });

    // Poids des couches : pente mesurée sur la grille (différences centrées), puis quantification sur 255 avec un poids
    // minimal par couche, pour que chaque composant porte les quatre couches et n'utilise qu'une variante de matériau.
    const int32 Remaining = 255 - static_cast<int32>(ESaharaLayer::Count) * MinimumWeight;
    ParallelFor(Size, [this, &Out, Size, Half, Remaining](int32 J)
    {
        const double Y = J * SpacingM - Half;
        for (int32 I = 0; I < Size; ++I)
        {
            const int32 Index = J * Size + I;
            const int32 I0 = FMath::Max(I - 1, 0), I1 = FMath::Min(I + 1, Size - 1);
            const int32 J0 = FMath::Max(J - 1, 0), J1 = FMath::Min(J + 1, Size - 1);
            const double GX = (Out.Heights[J * Size + I1] - Out.Heights[J * Size + I0]) / ((I1 - I0) * SpacingM);
            const double GY = (Out.Heights[J1 * Size + I] - Out.Heights[J0 * Size + I]) / ((J1 - J0) * SpacingM);
            const double SlopeDeg = FMath::RadiansToDegrees(FMath::Atan(FMath::Sqrt(GX * GX + GY * GY)));
            const double Rock = FMath::Max<double>(Out.RockFeature[Index], SmoothStep(RockSlopeDeg - RockTransitionDeg, RockSlopeDeg + RockTransitionDeg, SlopeDeg));
            const double WadiWeight = Out.Wadi[Index] * (1.0 - Rock);
            const double X = I * SpacingM - Half;
            const double Sheets = SmoothStep(1.0 - SandSheetCoverage - 0.1, 1.0 - SandSheetCoverage + 0.1,
                0.5 + 0.5 * Fbm(X / SandSheetLength, Y / SandSheetLength, 3, 131u));
            const double SandWeight = FMath::Clamp(Out.Sand[Index] + Sheets * 0.6, 0.0, 1.0) * (1.0 - Rock) * (1.0 - WadiWeight);
            const double RegWeight = FMath::Clamp(1.0 - Rock - WadiWeight - SandWeight, 0.0, 1.0);
            double W[4] = { SandWeight, RegWeight, WadiWeight, Rock };
            const double Sum = W[0] + W[1] + W[2] + W[3];
            int32 Q[4];
            double Fraction[4];
            int32 Used = 0;
            for (int32 L = 0; L < 4; ++L)
            {
                const double Ideal = Sum > 0.0 ? W[L] / Sum * Remaining : (L == 1 ? Remaining : 0.0);
                Q[L] = FMath::FloorToInt32(Ideal);
                Fraction[L] = Ideal - Q[L];
                Used += Q[L];
            }
            for (int32 Left = Remaining - Used; Left > 0; --Left)
            {
                int32 Best = 0;
                for (int32 L = 1; L < 4; ++L)
                {
                    if (Fraction[L] > Fraction[Best])
                    {
                        Best = L;
                    }
                }
                ++Q[Best];
                Fraction[Best] = -1.0;
            }
            for (int32 L = 0; L < 4; ++L)
            {
                Out.Weights[L][Index] = static_cast<uint8>(Q[L] + MinimumWeight);
            }
        }
    });
}

FSaharaQuality FSaharaRelief::Analyze(const FSaharaGrid& Grid) const
{
    FSaharaQuality Q;
    const int32 Size = Grid.Size;
    const TArray<float>& H = Grid.Heights;
    Q.MinHeightM = TNumericLimits<double>::Max();
    Q.MaxHeightM = TNumericLimits<double>::Lowest();
    for (const float Value : H)
    {
        Q.MinHeightM = FMath::Min<double>(Q.MinHeightM, Value);
        Q.MaxHeightM = FMath::Max<double>(Q.MaxHeightM, Value);
    }
    const double WalkableTan = FMath::Tan(FMath::DegreesToRadians(WalkableSlopeDeg));
    int64 WalkableCells = 0;
    for (int32 J = 0; J + 1 < Size; ++J)
    {
        for (int32 I = 0; I + 1 < Size; ++I)
        {
            const int32 A = J * Size + I;
            const double H00 = H[A], H10 = H[A + 1], H01 = H[A + Size], H11 = H[A + Size + 1];
            const double Rise = FMath::Max(FMath::Max(FMath::Abs(H10 - H00), FMath::Abs(H01 - H00)), FMath::Max(FMath::Abs(H11 - H10), FMath::Abs(H11 - H01)));
            const double SlopeDeg = FMath::RadiansToDegrees(FMath::Atan(Rise / SpacingM));
            Q.MaxSlopeDeg = FMath::Max(Q.MaxSlopeDeg, SlopeDeg);
            if (SlopeDeg > MaxSlopeDeg)
            {
                ++Q.SteepCells;
            }
            const double Rock = FMath::Max(FMath::Max(Grid.RockFeature[A], Grid.RockFeature[A + 1]), FMath::Max(Grid.RockFeature[A + Size], Grid.RockFeature[A + Size + 1]));
            if (SlopeDeg <= WalkableSlopeDeg && Rock < 0.5)
            {
                ++WalkableCells;
                const double Twist = FMath::Abs(H00 - H10 - H01 + H11);
                Q.MaxWalkableTwistM = FMath::Max(Q.MaxWalkableTwistM, Twist);
                if (Twist > MaxTwistM)
                {
                    ++Q.TwistedWalkableCells;
                }
            }
        }
    }
    // Arête ou sillon plus fin qu'une cellule : un sommet dont les deux voisins, sur un même axe, sont tous deux
    // plus bas (ou plus hauts) avec une pente supérieure à la pente praticable.
    const double Rise = WalkableTan * SpacingM;
    for (int32 J = 1; J + 1 < Size; ++J)
    {
        for (int32 I = 1; I + 1 < Size; ++I)
        {
            const int32 A = J * Size + I;
            const double C = H[A];
            const double L = C - H[A - 1], Rr = C - H[A + 1], U = C - H[A - Size], D = C - H[A + Size];
            if ((L > Rise && Rr > Rise) || (L < -Rise && Rr < -Rise))
            {
                ++Q.ThinEdges;
            }
            if ((U > Rise && D > Rise) || (U < -Rise && D < -Rise))
            {
                ++Q.ThinEdges;
            }
        }
    }
    Q.WalkableFraction = static_cast<double>(WalkableCells) / FMath::Square(static_cast<double>(Size - 1));
    const double RangeM = 256.0 * ScaleZPercent / 100.0;
    Q.bPassed = Q.SteepCells == 0 && Q.TwistedWalkableCells == 0 && Q.ThinEdges == 0 && Q.MinHeightM > -RangeM && Q.MaxHeightM < RangeM;
    return Q;
}

uint64 FSaharaRelief::Fingerprint(const FSaharaGrid& Grid)
{
    uint64 Hash = 1469598103934665603ull;
    for (const float Value : Grid.Heights)
    {
        const int32 Millimetres = FMath::RoundToInt32(Value * 1000.0f);
        for (int32 Byte = 0; Byte < 4; ++Byte)
        {
            Hash ^= static_cast<uint64>((static_cast<uint32>(Millimetres) >> (Byte * 8)) & 0xffu);
            Hash *= 1099511628211ull;
        }
    }
    for (int32 Layer = 0; Layer < static_cast<int32>(ESaharaLayer::Count); ++Layer)
    {
        for (const uint8 Value : Grid.Weights[Layer])
        {
            Hash ^= Value;
            Hash *= 1099511628211ull;
        }
    }
    return Hash;
}
