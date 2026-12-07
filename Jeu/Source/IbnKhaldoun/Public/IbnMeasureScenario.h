#pragma once

#include "CoreMinimal.h"

/** Point de vue mesuré : position et cible au-dessus du sol, préchauffage puis mesure. */
struct FIbnViewpoint
{
    FString Id;
    FVector2D PositionM = FVector2D::ZeroVector;
    double HeightAboveGroundM = 0.0;
    FVector2D TargetM = FVector2D::ZeroVector;
    double TargetHeightAboveGroundM = 0.0;
    double WarmupSeconds = 0.0;
    double DurationSeconds = 0.0;
};

/** Parcours de caméra mesuré (pire cas de déplacement et de chargement). */
struct FIbnRoute
{
    TArray<FVector2D> PointsM;
    TArray<double> CumulativeM;
    double SpeedMps = 0.0;
    double HeightAboveGroundM = 0.0;
    double PitchDeg = 0.0;
    double WarmupSeconds = 0.0;
    double MaxDurationSeconds = 0.0;
    double MinDistanceM = 0.0;
};

/** Une vitesse du relevé de collisions et le pas de temps simulé. */
struct FIbnSurveySpeed
{
    double SpeedMps = 0.0;
    double TimeStepSeconds = 0.0;
};

/** Relevé de collisions : corps de test balayé le long de transects, hors de toute mesure de temps. */
struct FIbnCollisionSurveySpec
{
    double RadiusM = 0.0;
    double HalfHeightM = 0.0;
    double StepHeightM = 0.0;
    double ClearanceM = 0.0;
    double WalkableSlopeDeg = 0.0;
    double HeightToleranceM = 0.0;
    int32 StepsPerFrame = 0;
    FString ReliefPath;
    TArray<FIbnSurveySpeed> Speeds;
    TArray<TPair<FVector2D, FVector2D>> TransectsM;
};

/** Scénario de mesure d'un niveau, lu dans Data/mesures/<niveau>.json et validé à la lecture. */
struct FIbnMeasureScenario
{
    FString Level;
    TArray<FIbnViewpoint> Viewpoints;
    bool bHasRoute = false;
    FIbnRoute Route;
    bool bHasSurvey = false;
    FIbnCollisionSurveySpec Survey;

    /** Position sur le parcours à l'abscisse curviligne DistanceM (sans allocation ; Hint accélère un parcours croissant). */
    FVector2D RoutePoint(double DistanceM, int32& Hint, FVector2D& OutDirection) const;

    static bool Load(const FString& Path, const FString& ExpectedLevel, FIbnMeasureScenario& Out, FString& OutError);
};
