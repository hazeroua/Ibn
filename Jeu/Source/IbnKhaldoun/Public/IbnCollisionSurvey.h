#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "IbnMeasureScenario.h"
#include "SaharaRelief.h"
#include "IbnCollisionSurvey.generated.h"

/** Compteurs du relevé pour une vitesse. */
struct FIbnSurveyResult
{
    double SpeedMps = 0.0;
    double TimeStepSeconds = 0.0;
    int64 Steps = 0;
    double DistanceM = 0.0;
    int32 Holes = 0;
    int32 HeightMismatches = 0;
    double MaxHeightErrorM = 0.0;
    int32 Interpenetrations = 0;
    int32 Blockages = 0;
    int32 NaturalObstacles = 0;
    TArray<FVector2D> Failures;
};

/**
 * Relevé de collisions de la version empaquetée (lancé avec -CollisionSurvey), séparé de toute mesure de temps.
 * Un corps de test (capsule) parcourt chaque transect à chaque vitesse, pas à pas comme s'il avançait à ce pas de temps :
 * sol présent sous chaque pas (trou), sol affiché conforme au relief généré (écart), corps jamais enfoncé dans le terrain
 * praticable (traversée), passage d'un pas au suivant jamais bloqué sur terrain praticable (blocage). Les falaises et pentes
 * non praticables qui arrêtent le corps sont comptées à part comme obstacles naturels.
 */
UCLASS()
class IBNKHALDOUN_API AIbnCollisionSurvey final : public AActor
{
    GENERATED_BODY()

public:
    AIbnCollisionSurvey();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;

private:
    static constexpr int32 MaxFailureSamples = 32;

    FIbnMeasureScenario Scenario;
    FSaharaRelief Relief;
    FSaharaGrid Grid;
    bool bHasRelief = false;
    TArray<FIbnSurveyResult> Results;
    FString ReportDirectory;
    FString LevelId;
    double StartedAt = 0.0;
    bool bReady = false;
    int32 SpeedIndex = 0;
    int32 TransectIndex = 0;
    int64 StepIndex = 0;
    int64 StepCount = 0;
    double StepLengthM = 0.0;
    FVector PreviousRest = FVector::ZeroVector;
    bool bHasPrevious = false;
    bool bPreviousWalkable = false;

    void StartTransect();
    void RunStep();
    bool ExpectedHeightM(double XM, double YM, double& OutHeightM, double& OutToleranceM) const;
    void Record(FIbnSurveyResult& Result, const FVector2D& Where) const;
    void Finish();
};
