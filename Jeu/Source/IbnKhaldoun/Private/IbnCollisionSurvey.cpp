#include "IbnCollisionSurvey.h"

#include "CollisionQueryParams.h"
#include "Engine/World.h"
#include "HAL/FileManager.h"
#include "IbnLog.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"
#include "WorldPartition/WorldPartitionSubsystem.h"

namespace
{
constexpr double StreamingTimeoutSeconds = 120.0;
constexpr double TraceTopCm = 300000.0;
constexpr double TraceBottomCm = -100000.0;
}

AIbnCollisionSurvey::AIbnCollisionSurvey()
{
    PrimaryActorTick.bCanEverTick = true;
}

void AIbnCollisionSurvey::BeginPlay()
{
    Super::BeginPlay();
    if (!FParse::Value(FCommandLine::Get(), TEXT("ReportDir="), ReportDirectory) || ReportDirectory.IsEmpty()
        || !FParse::Value(FCommandLine::Get(), TEXT("Level="), LevelId) || LevelId.IsEmpty())
    {
        UE_LOG(LogIbn, Fatal, TEXT("-ReportDir et -Level sont obligatoires pour le relevé de collisions."));
        return;
    }
    const FString DataDir = FPaths::Combine(FPaths::ProjectContentDir(), TEXT("Data"));
    FString Error;
    if (!FIbnMeasureScenario::Load(FPaths::Combine(DataDir, TEXT("mesures"), LevelId + TEXT(".json")), LevelId, Scenario, Error))
    {
        UE_LOG(LogIbn, Fatal, TEXT("%s"), *Error);
        return;
    }
    if (!Scenario.bHasSurvey)
    {
        UE_LOG(LogIbn, Fatal, TEXT("Le scénario de %s ne déclare aucun relevé de collisions."), *LevelId);
        return;
    }
    if (!Scenario.Survey.ReliefPath.IsEmpty())
    {
        if (!Relief.Load(FPaths::Combine(DataDir, Scenario.Survey.ReliefPath), Error))
        {
            UE_LOG(LogIbn, Fatal, TEXT("%s"), *Error);
            return;
        }
        // Grille de référence calculée une fois : sert à vérifier que le sol affiché est exactement le relief généré.
        Relief.Generate(Grid);
        bHasRelief = true;
    }
    Results.Reserve(Scenario.Survey.Speeds.Num());
    for (const FIbnSurveySpeed& Speed : Scenario.Survey.Speeds)
    {
        FIbnSurveyResult& Result = Results.AddDefaulted_GetRef();
        Result.SpeedMps = Speed.SpeedMps;
        Result.TimeStepSeconds = Speed.TimeStepSeconds;
        Result.Failures.Reserve(MaxFailureSamples);
    }
    StartedAt = FPlatformTime::Seconds();
    UE_LOG(LogIbn, Display, TEXT("Relevé de collisions %s : %d vitesse(s), %d transect(s)."), *LevelId, Scenario.Survey.Speeds.Num(), Scenario.Survey.TransectsM.Num());
}

bool AIbnCollisionSurvey::ExpectedHeightM(double XM, double YM, double& OutHeightM, double& OutToleranceM) const
{
    const double Spacing = Relief.GetSpacingM();
    const double GX = (XM + Relief.GetHalfSizeM()) / Spacing;
    const double GY = (YM + Relief.GetHalfSizeM()) / Spacing;
    const int32 I = FMath::FloorToInt32(GX);
    const int32 J = FMath::FloorToInt32(GY);
    if (I < 0 || J < 0 || I + 1 >= Grid.Size || J + 1 >= Grid.Size)
    {
        return false;
    }
    const double TX = GX - I, TY = GY - J;
    const int32 A = J * Grid.Size + I;
    const double H00 = Grid.Heights[A], H10 = Grid.Heights[A + 1], H01 = Grid.Heights[A + Grid.Size], H11 = Grid.Heights[A + Grid.Size + 1];
    OutHeightM = FMath::Lerp(FMath::Lerp(H00, H10, TX), FMath::Lerp(H01, H11, TX), TY);
    // Le Landscape découpe chaque cellule en deux triangles : l'écart avec l'interpolation bilinéaire ne dépasse pas
    // le quart de la torsion de la cellule. S'y ajoute la tolérance du scénario (quantification 16 bits comprise).
    OutToleranceM = Scenario.Survey.HeightToleranceM + 0.25 * FMath::Abs(H00 - H10 - H01 + H11);
    return true;
}

void AIbnCollisionSurvey::Record(FIbnSurveyResult& Result, const FVector2D& Where) const
{
    if (Result.Failures.Num() < MaxFailureSamples)
    {
        Result.Failures.Add(Where);
    }
}

void AIbnCollisionSurvey::StartTransect()
{
    const TPair<FVector2D, FVector2D>& Transect = Scenario.Survey.TransectsM[TransectIndex];
    const FIbnSurveySpeed& Speed = Scenario.Survey.Speeds[SpeedIndex];
    StepLengthM = Speed.SpeedMps * Speed.TimeStepSeconds;
    StepCount = static_cast<int64>(FMath::FloorToDouble(FVector2D::Distance(Transect.Key, Transect.Value) / StepLengthM)) + 1;
    StepIndex = 0;
    bHasPrevious = false;
    bPreviousWalkable = false;
}

void AIbnCollisionSurvey::RunStep()
{
    const FIbnCollisionSurveySpec& Spec = Scenario.Survey;
    FIbnSurveyResult& Result = Results[SpeedIndex];
    const TPair<FVector2D, FVector2D>& Transect = Spec.TransectsM[TransectIndex];
    const FVector2D Direction = (Transect.Value - Transect.Key).GetSafeNormal();
    const FVector2D Point = Transect.Key + Direction * (StepLengthM * static_cast<double>(StepIndex));
    ++Result.Steps;
    if (bHasPrevious)
    {
        Result.DistanceM += StepLengthM;
    }

    FCollisionQueryParams Params(SCENE_QUERY_STAT(IbnCollisionSurvey), false, this);
    FHitResult Ground;
    if (!GetWorld()->LineTraceSingleByChannel(Ground, FVector(Point.X * 100.0, Point.Y * 100.0, TraceTopCm), FVector(Point.X * 100.0, Point.Y * 100.0, TraceBottomCm),
            ECC_Visibility, Params))
    {
        ++Result.Holes;
        Record(Result, Point);
        bHasPrevious = false;
        return;
    }
    double Expected = 0.0, Tolerance = 0.0;
    if (bHasRelief && ExpectedHeightM(Point.X, Point.Y, Expected, Tolerance))
    {
        const double Error = FMath::Abs(Ground.ImpactPoint.Z / 100.0 - Expected);
        Result.MaxHeightErrorM = FMath::Max(Result.MaxHeightErrorM, Error);
        if (Error > Tolerance)
        {
            ++Result.HeightMismatches;
            Record(Result, Point);
        }
    }

    const double RadiusCm = Spec.RadiusM * 100.0;
    const double HalfHeightCm = Spec.HalfHeightM * 100.0;
    const double CosWalkable = FMath::Cos(FMath::DegreesToRadians(Spec.WalkableSlopeDeg));
    const double CosSlope = FMath::Max(Ground.ImpactNormal.Z, 0.05);
    const bool bWalkable = CosSlope >= CosWalkable;
    // Centre posé pour que la sphère basse soit à « jeu » du plan tangent : (r + jeu) / cos(pente) au-dessus du point de contact.
    FVector Rest(Ground.ImpactPoint.X, Ground.ImpactPoint.Y,
        Ground.ImpactPoint.Z + (HalfHeightCm - RadiusCm) + (RadiusCm + Spec.ClearanceM * 100.0) / CosSlope);
    const FCollisionShape Body = FCollisionShape::MakeCapsule(static_cast<float>(RadiusCm), static_cast<float>(HalfHeightCm));
    // La normale du triangle sous le centre ne décrit pas tout le terrain couvert par la capsule.
    // Chercher la plus basse position sans pénétration, dans la hauteur de marche autorisée.
    double PlacementLiftCm = 0.0;
    bool bOverlapping = GetWorld()->OverlapBlockingTestByChannel(Rest, FQuat::Identity, ECC_Pawn, Body, Params);
    while (bOverlapping && PlacementLiftCm + 1.0 <= Spec.StepHeightM * 100.0)
    {
        Rest.Z += 1.0;
        PlacementLiftCm += 1.0;
        bOverlapping = GetWorld()->OverlapBlockingTestByChannel(Rest, FQuat::Identity, ECC_Pawn, Body, Params);
    }
    if (bOverlapping)
    {
        UE_LOG(LogIbn, Warning, TEXT("Capsule sans position libre à (%.3f, %.3f) m après %.2f m de levée (pente praticable %d)"),
            Point.X, Point.Y, PlacementLiftCm / 100.0, bWalkable ? 1 : 0);
        if (bWalkable)
        {
            ++Result.Interpenetrations;
            Record(Result, Point);
        }
        else
        {
            ++Result.NaturalObstacles;
        }
        bHasPrevious = false;
        return;
    }

    if (bHasPrevious)
    {
        FHitResult Hit;
        if (GetWorld()->SweepSingleByChannel(Hit, PreviousRest, Rest, FQuat::Identity, ECC_Pawn, Body, Params) && !Hit.bStartPenetrating)
        {
            // Passage direct bloqué : franchissement d'une crête par montée, avancée, descente (hauteur d'une pente praticable plus une marche).
            const double Horizontal = FVector2D::Distance(FVector2D(PreviousRest), FVector2D(Rest));
            const double Lift = FMath::Tan(FMath::DegreesToRadians(Spec.WalkableSlopeDeg)) * Horizontal + Spec.StepHeightM * 100.0;
            const FVector Up(0.0, 0.0, Lift);
            const bool bBlocked = GetWorld()->SweepTestByChannel(PreviousRest, PreviousRest + Up, FQuat::Identity, ECC_Pawn, Body, Params)
                || GetWorld()->SweepTestByChannel(PreviousRest + Up, Rest + Up, FQuat::Identity, ECC_Pawn, Body, Params)
                || GetWorld()->SweepTestByChannel(Rest + Up, Rest, FQuat::Identity, ECC_Pawn, Body, Params);
            if (bBlocked)
            {
                UE_LOG(LogIbn, Warning, TEXT("Capsule bloquée à (%.3f, %.3f) m : précédente %.3f m, centre %.3f m, levée %.3f m, praticable %d/%d"),
                    Point.X, Point.Y, PreviousRest.Z / 100.0, Rest.Z / 100.0, Lift / 100.0, bPreviousWalkable ? 1 : 0, bWalkable ? 1 : 0);
                const bool bClimbable = FMath::Abs(Rest.Z - PreviousRest.Z) <= Lift;
                if (bWalkable && bPreviousWalkable && bClimbable)
                {
                    ++Result.Blockages;
                    Record(Result, Point);
                }
                else
                {
                    ++Result.NaturalObstacles;
                }
            }
        }
    }
    PreviousRest = Rest;
    bHasPrevious = true;
    bPreviousWalkable = bWalkable;
}

void AIbnCollisionSurvey::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if (!bReady)
    {
        UWorldPartitionSubsystem* Partition = GetWorld()->GetSubsystem<UWorldPartitionSubsystem>();
        if (Partition == nullptr || Partition->IsAllStreamingCompleted())
        {
            bReady = true;
            SpeedIndex = 0;
            TransectIndex = 0;
            StartTransect();
        }
        else if (FPlatformTime::Seconds() - StartedAt > StreamingTimeoutSeconds)
        {
            UE_LOG(LogIbn, Fatal, TEXT("Chargement du niveau non terminé après %.0f s."), StreamingTimeoutSeconds);
        }
        return;
    }
    for (int32 Step = 0; Step < Scenario.Survey.StepsPerFrame; ++Step)
    {
        if (StepIndex >= StepCount)
        {
            ++TransectIndex;
            if (TransectIndex >= Scenario.Survey.TransectsM.Num())
            {
                TransectIndex = 0;
                ++SpeedIndex;
                if (SpeedIndex >= Scenario.Survey.Speeds.Num())
                {
                    Finish();
                    return;
                }
            }
            StartTransect();
        }
        RunStep();
        ++StepIndex;
    }
}

void AIbnCollisionSurvey::Finish()
{
    SetActorTickEnabled(false);
    TArray<TSharedPtr<FJsonValue>> Speeds;
    int32 Holes = 0, Mismatches = 0, Interpenetrations = 0, Blockages = 0, Natural = 0;
    double Distance = 0.0;
    int64 Steps = 0;
    for (const FIbnSurveyResult& R : Results)
    {
        TSharedRef<FJsonObject> Json = MakeShared<FJsonObject>();
        Json->SetNumberField(TEXT("vitesse_m_s"), R.SpeedMps);
        Json->SetNumberField(TEXT("pas_temps_s"), R.TimeStepSeconds);
        Json->SetNumberField(TEXT("pas"), static_cast<double>(R.Steps));
        Json->SetNumberField(TEXT("distance_m"), R.DistanceM);
        Json->SetNumberField(TEXT("trous"), R.Holes);
        Json->SetNumberField(TEXT("ecarts_hauteur"), R.HeightMismatches);
        Json->SetNumberField(TEXT("ecart_hauteur_max_m"), R.MaxHeightErrorM);
        Json->SetNumberField(TEXT("traversees"), R.Interpenetrations);
        Json->SetNumberField(TEXT("blocages"), R.Blockages);
        Json->SetNumberField(TEXT("obstacles_naturels"), R.NaturalObstacles);
        TArray<TSharedPtr<FJsonValue>> Failures;
        for (const FVector2D& Where : R.Failures)
        {
            Failures.Add(MakeShared<FJsonValueString>(FString::Printf(TEXT("%.1f, %.1f"), Where.X, Where.Y)));
        }
        Json->SetArrayField(TEXT("exemples_defauts_m"), Failures);
        Speeds.Add(MakeShared<FJsonValueObject>(Json));
        Holes += R.Holes;
        Mismatches += R.HeightMismatches;
        Interpenetrations += R.Interpenetrations;
        Blockages += R.Blockages;
        Natural += R.NaturalObstacles;
        Distance += R.DistanceM;
        Steps += R.Steps;
    }
    const FIbnCollisionSurveySpec& Spec = Scenario.Survey;
    TSharedRef<FJsonObject> Report = MakeShared<FJsonObject>();
    Report->SetNumberField(TEXT("schema_version"), 1);
    Report->SetStringField(TEXT("level"), LevelId);
    Report->SetNumberField(TEXT("rayon_m"), Spec.RadiusM);
    Report->SetNumberField(TEXT("demi_hauteur_m"), Spec.HalfHeightM);
    Report->SetBoolField(TEXT("relief_compare"), bHasRelief);
    Report->SetNumberField(TEXT("transects"), Spec.TransectsM.Num());
    Report->SetArrayField(TEXT("vitesses"), Speeds);
    Report->SetNumberField(TEXT("pas"), static_cast<double>(Steps));
    Report->SetNumberField(TEXT("distance_m"), Distance);
    Report->SetNumberField(TEXT("trous"), Holes);
    Report->SetNumberField(TEXT("ecarts_hauteur"), Mismatches);
    Report->SetNumberField(TEXT("traversees"), Interpenetrations);
    Report->SetNumberField(TEXT("blocages"), Blockages);
    Report->SetNumberField(TEXT("obstacles_naturels"), Natural);
    Report->SetNumberField(TEXT("duree_s"), FPlatformTime::Seconds() - StartedAt);
    const bool bPassed = Holes == 0 && Mismatches == 0 && Interpenetrations == 0 && Blockages == 0;
    Report->SetBoolField(TEXT("reussi"), bPassed);
    FString Json;
    FJsonSerializer::Serialize(Report, TJsonWriterFactory<>::Create(&Json));
    IFileManager::Get().MakeDirectory(*ReportDirectory, true);
    const FString Path = FPaths::Combine(ReportDirectory, TEXT("collisions.json"));
    if (!FFileHelper::SaveStringToFile(Json, *Path, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM))
    {
        UE_LOG(LogIbn, Fatal, TEXT("Écriture du relevé impossible : %s"), *Path);
        return;
    }
    UE_LOG(LogIbn, Display, TEXT("Relevé de collisions : %lld pas, %.0f m, %d trous, %d écarts de hauteur, %d traversées, %d blocages, %d obstacles naturels."),
        Steps, Distance, Holes, Mismatches, Interpenetrations, Blockages, Natural);
    FPlatformMisc::RequestExitWithStatus(false, 0);
}
