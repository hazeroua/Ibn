#pragma once

#include "CoreMinimal.h"

/** Couches de sol du Sahara, dans l'ordre de Data/sahara/relief.json (sols.couches). */
enum class ESaharaLayer : uint8
{
    Sand = 0,
    Reg = 1,
    Wadi = 2,
    Rock = 3,
    Count = 4
};

/** Valeurs calculées en un point : hauteur et masques qui pilotent les couches de sol. */
struct FSaharaSample
{
    double HeightM = 0.0;
    /** Sable des dunes (erg et dune étoilée), de 0 à 1. */
    double Sand = 0.0;
    /** Lit et berges des oueds, de 0 à 1. */
    double Wadi = 0.0;
    /** Emprise rocheuse des gara, crêtes et pitons, de 0 à 1. */
    double RockFeature = 0.0;
};

/** Grille complète du terrain : hauteurs, masques et poids des couches (un octet par couche, somme 255). */
struct FSaharaGrid
{
    int32 Size = 0;
    TArray<float> Heights;
    TArray<float> Sand;
    TArray<float> Wadi;
    TArray<float> RockFeature;
    TArray<uint8> Weights[static_cast<int32>(ESaharaLayer::Count)];
};

/** Résultat du contrôle de qualité du relief. */
struct FSaharaQuality
{
    double MinHeightM = 0.0;
    double MaxHeightM = 0.0;
    double MaxSlopeDeg = 0.0;
    double MaxWalkableTwistM = 0.0;
    int32 TwistedWalkableCells = 0;
    int32 ThinEdges = 0;
    int32 SteepCells = 0;
    double WalkableFraction = 0.0;
    bool bPassed = false;
};

/**
 * Relief déterministe du niveau sahara (ticket U3). Toute la géographie vient de Data/sahara/relief.json ;
 * mêmes données et même graine donnent exactement les mêmes hauteurs, sur toute machine.
 * Les courbes des oueds et des crêtes sont échantillonnées une fois au chargement ; l'évaluation d'un point
 * ne réserve aucune mémoire et ignore les éléments trop éloignés (boîtes englobantes).
 */
class IBNKHALDOUN_API FSaharaRelief
{
public:
    /** Lit et valide relief.json. Renvoie false avec un message explicite si une donnée manque ou sort de ses bornes. */
    bool Load(const FString& Path, FString& OutError);

    /** Évalue un point (mètres depuis le centre ; X vers l'est, Y vers le sud). */
    void Sample(double X, double Y, FSaharaSample& Out) const;
    double HeightM(double X, double Y) const;

    /** Calcule la grille complète (en parallèle par ligne), puis les poids des couches. */
    void Generate(FSaharaGrid& Out) const;

    /** Contrôle de qualité : pente maximale, torsion des cellules praticables hors roche, arêtes plus fines qu'une cellule. */
    FSaharaQuality Analyze(const FSaharaGrid& Grid) const;

    /** Empreinte des hauteurs quantifiées au millimètre : sert au test de déterminisme. */
    static uint64 Fingerprint(const FSaharaGrid& Grid);

    int32 GetSeed() const { return Seed; }
    int32 GetComponentCount() const { return ComponentCount; }
    int32 GetSectionsPerComponent() const { return SectionsPerComponent; }
    int32 GetQuadsPerSection() const { return QuadsPerSection; }
    int32 GetComponentsPerProxy() const { return ComponentsPerProxy; }
    int32 GetVertexCount() const { return ComponentCount * SectionsPerComponent * QuadsPerSection + 1; }
    double GetSpacingM() const { return SpacingM; }
    double GetHalfSizeM() const { return 0.5 * SpacingM * (GetVertexCount() - 1); }
    double GetScaleZPercent() const { return ScaleZPercent; }
    FVector2D GetCampM() const { return Camp; }
    FVector2D GetOasisM() const { return Oasis; }

private:
    struct FCurve
    {
        TArray<FVector2D> Points;
        TArray<double> Distances;
        FBox2D Bounds;
        double Length = 0.0;
    };
    struct FWadiDef { FCurve Curve; double BedWidthM = 0.0, BankWidthM = 0.0, DepthM = 0.0; };
    struct FRidgeDef { FCurve Curve; double HeightM = 0.0, HalfWidthM = 0.0; };
    struct FGaraDef { FVector2D Center; double RadiusM = 0.0, HeightM = 0.0, Plateau = 0.0, TalusM = 0.0; };
    struct FPitonDef { FVector2D Center; double RadiusM = 0.0, HeightM = 0.0; };

    double ValueNoise(double X, double Y, uint32 Salt) const;
    double Fbm(double X, double Y, int32 Octaves, uint32 Salt) const;
    void BuildCurve(const TArray<FVector2D>& Control, double MeanderM, double MeanderLengthM, uint32 Salt, FCurve& Out) const;
    /** Distance au point le plus proche de la courbe et abscisse curviligne de ce point ; false si plus loin que MaxDistance. */
    static bool NearestOnCurve(const FCurve& Curve, double X, double Y, double MaxDistance, double& OutDistance, double& OutAlong);
    double RegBase(double X, double Y) const;

    int32 Seed = 0;
    int32 ComponentCount = 0, SectionsPerComponent = 0, QuadsPerSection = 0, ComponentsPerProxy = 0;
    double SpacingM = 0.0, ScaleZPercent = 0.0;

    double RegAltitude = 0.0, RegSlopeEast = 0.0, RegSlopeSouth = 0.0, RegWaveAmplitude = 0.0, RegWaveLength = 1.0, RegRoughAmplitude = 0.0, RegRoughLength = 1.0;

    FVector2D ErgCenter, ErgRadii;
    double ErgBorder = 0.0, ErgAmplitude = 0.0, ErgWavelength = 1.0, ErgWindDeg = 0.0, ErgIrregularity = 0.0, ErgCrestRounding = 0.0, ErgTroughRounding = 0.0;
    double ErgRippleAmplitude = 0.0, ErgRippleLength = 1.0;

    FVector2D StarCenter;
    double StarRadius = 1.0, StarHeight = 0.0, StarArmAmplitude = 0.0, StarTwist = 0.0;
    int32 StarArms = 0;

    TArray<FWadiDef> Wadis;
    TArray<FRidgeDef> Ridges;
    TArray<FGaraDef> Garas;
    TArray<FPitonDef> Pitons;

    FVector2D Camp, Oasis;
    double CampFlatRadius = 0.0;

    double RockSlopeDeg = 0.0, RockTransitionDeg = 0.0, SandSheetCoverage = 0.0, SandSheetLength = 1.0;
    int32 MinimumWeight = 0;

    double WalkableSlopeDeg = 0.0, MaxSlopeDeg = 0.0, MaxTwistM = 0.0, EdgeMarginM = 0.0;
};
