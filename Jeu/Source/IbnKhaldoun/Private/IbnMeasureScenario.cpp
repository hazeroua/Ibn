#include "IbnMeasureScenario.h"

#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
class FScenarioReader
{
public:
    explicit FScenarioReader(FString& InError) : Error(InError) {}

    bool Number(const TSharedPtr<FJsonObject>& O, const TCHAR* Field, double& Out, double Min, double Max)
    {
        if (!O.IsValid() || !O->TryGetNumberField(Field, Out) || !FMath::IsFinite(Out) || Out < Min || Out > Max)
        {
            Error = FString::Printf(TEXT("scénario de mesure : « %s » absent ou hors de [%g, %g]"), Field, Min, Max);
            return false;
        }
        return true;
    }

    bool Point(const TSharedPtr<FJsonValue>& Value, const TCHAR* Field, FVector2D& Out)
    {
        const TArray<TSharedPtr<FJsonValue>>* Pair = nullptr;
        double X = 0.0, Y = 0.0;
        if (!Value.IsValid() || !Value->TryGetArray(Pair) || Pair == nullptr || Pair->Num() != 2 || !(*Pair)[0]->TryGetNumber(X) || !(*Pair)[1]->TryGetNumber(Y)
            || FMath::Abs(X) > 100000.0 || FMath::Abs(Y) > 100000.0)
        {
            Error = FString::Printf(TEXT("scénario de mesure : « %s » doit être un point [x, y] en mètres"), Field);
            return false;
        }
        Out = FVector2D(X, Y);
        return true;
    }

    bool PointField(const TSharedPtr<FJsonObject>& O, const TCHAR* Field, FVector2D& Out)
    {
        const TSharedPtr<FJsonValue> Value = O.IsValid() ? O->TryGetField(Field) : nullptr;
        return Point(Value, Field, Out);
    }

    bool Array(const TSharedPtr<FJsonObject>& O, const TCHAR* Field, const TArray<TSharedPtr<FJsonValue>>*& Out, int32 Min, int32 Max)
    {
        if (!O.IsValid() || !O->TryGetArrayField(Field, Out) || Out == nullptr || Out->Num() < Min || Out->Num() > Max)
        {
            Error = FString::Printf(TEXT("scénario de mesure : « %s » doit contenir de %d à %d éléments"), Field, Min, Max);
            return false;
        }
        return true;
    }

private:
    FString& Error;
};
}

FVector2D FIbnMeasureScenario::RoutePoint(double DistanceM, int32& Hint, FVector2D& OutDirection) const
{
    const int32 Last = Route.PointsM.Num() - 1;
    Hint = FMath::Clamp(Hint, 0, Last - 1);
    while (Hint < Last - 1 && Route.CumulativeM[Hint + 1] < DistanceM)
    {
        ++Hint;
    }
    const FVector2D A = Route.PointsM[Hint];
    const FVector2D B = Route.PointsM[Hint + 1];
    const double Segment = Route.CumulativeM[Hint + 1] - Route.CumulativeM[Hint];
    const double T = Segment > 0.0 ? FMath::Clamp((DistanceM - Route.CumulativeM[Hint]) / Segment, 0.0, 1.0) : 0.0;
    OutDirection = (B - A).GetSafeNormal();
    return A + (B - A) * T;
}

bool FIbnMeasureScenario::Load(const FString& Path, const FString& ExpectedLevel, FIbnMeasureScenario& Out, FString& OutError)
{
    Out = FIbnMeasureScenario();
    FString Text;
    TSharedPtr<FJsonObject> Root;
    if (!FFileHelper::LoadFileToString(Text, *Path) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid())
    {
        OutError = FString::Printf(TEXT("Scénario de mesure absent ou JSON invalide : %s"), *Path);
        return false;
    }
    FScenarioReader R(OutError);
    double Schema = 0.0;
    if (!R.Number(Root, TEXT("schema_version"), Schema, 1.0, 1.0) || !Root->TryGetStringField(TEXT("level"), Out.Level) || Out.Level != ExpectedLevel)
    {
        if (OutError.IsEmpty())
        {
            OutError = FString::Printf(TEXT("Scénario de mesure : level différent de %s (%s)"), *ExpectedLevel, *Path);
        }
        return false;
    }

    const TArray<TSharedPtr<FJsonValue>>* Views = nullptr;
    if (!R.Array(Root, TEXT("points_de_vue"), Views, 1, 16))
    {
        return false;
    }
    TSet<FString> Ids;
    for (const TSharedPtr<FJsonValue>& Value : *Views)
    {
        const TSharedPtr<FJsonObject> V = Value.IsValid() ? Value->AsObject() : nullptr;
        FIbnViewpoint& View = Out.Viewpoints.AddDefaulted_GetRef();
        if (!V.IsValid() || !V->TryGetStringField(TEXT("id"), View.Id) || View.Id.IsEmpty() || Ids.Contains(View.Id))
        {
            OutError = TEXT("Scénario de mesure : point de vue sans id ou id dupliqué");
            return false;
        }
        for (const TCHAR Character : View.Id)
        {
            if (!FChar::IsLower(Character) && !FChar::IsDigit(Character) && Character != TEXT('_'))
            {
                OutError = FString::Printf(TEXT("Scénario de mesure : id « %s » (minuscules, chiffres et _ seulement)"), *View.Id);
                return false;
            }
        }
        Ids.Add(View.Id);
        if (!R.PointField(V, TEXT("position_m"), View.PositionM) || !R.Number(V, TEXT("hauteur_sol_m"), View.HeightAboveGroundM, 0.5, 2000.0)
            || !R.PointField(V, TEXT("cible_m"), View.TargetM) || !R.Number(V, TEXT("cible_hauteur_sol_m"), View.TargetHeightAboveGroundM, -100.0, 2000.0)
            || !R.Number(V, TEXT("prechauffage_s"), View.WarmupSeconds, 0.5, 60.0) || !R.Number(V, TEXT("duree_s"), View.DurationSeconds, 1.0, 120.0))
        {
            return false;
        }
        if (FVector2D::Distance(View.PositionM, View.TargetM) < 1.0)
        {
            OutError = FString::Printf(TEXT("Scénario de mesure : la cible de %s est confondue avec la position"), *View.Id);
            return false;
        }
    }

    const TSharedPtr<FJsonObject>* RouteObject = nullptr;
    if (Root->TryGetObjectField(TEXT("parcours"), RouteObject) && RouteObject != nullptr)
    {
        Out.bHasRoute = true;
        FIbnRoute& Route = Out.Route;
        const TArray<TSharedPtr<FJsonValue>>* Points = nullptr;
        if (!R.Array(*RouteObject, TEXT("points_m"), Points, 2, 64) || !R.Number(*RouteObject, TEXT("vitesse_m_s"), Route.SpeedMps, 0.5, 200.0)
            || !R.Number(*RouteObject, TEXT("hauteur_sol_m"), Route.HeightAboveGroundM, 1.0, 500.0) || !R.Number(*RouteObject, TEXT("tangage_deg"), Route.PitchDeg, -80.0, 10.0)
            || !R.Number(*RouteObject, TEXT("prechauffage_s"), Route.WarmupSeconds, 0.0, 30.0) || !R.Number(*RouteObject, TEXT("duree_max_s"), Route.MaxDurationSeconds, 1.0, 300.0)
            || !R.Number(*RouteObject, TEXT("distance_min_m"), Route.MinDistanceM, 0.0, 100000.0))
        {
            return false;
        }
        Route.CumulativeM.Reserve(Points->Num());
        for (const TSharedPtr<FJsonValue>& Value : *Points)
        {
            FVector2D P;
            if (!R.Point(Value, TEXT("parcours.points_m"), P))
            {
                return false;
            }
            Route.CumulativeM.Add(Route.PointsM.Num() == 0 ? 0.0 : Route.CumulativeM.Last() + FVector2D::Distance(Route.PointsM.Last(), P));
            Route.PointsM.Add(P);
        }
        const double Reachable = FMath::Min(Route.CumulativeM.Last(), Route.SpeedMps * Route.MaxDurationSeconds);
        if (Reachable < Route.MinDistanceM || Route.SpeedMps * Route.WarmupSeconds >= Route.CumulativeM.Last())
        {
            OutError = FString::Printf(TEXT("Scénario de mesure : le parcours ne permet que %.0f m mesurés pour %.0f m exigés"), Reachable, Route.MinDistanceM);
            return false;
        }
    }

    const TSharedPtr<FJsonObject>* SurveyObject = nullptr;
    if (Root->TryGetObjectField(TEXT("releve_collisions"), SurveyObject) && SurveyObject != nullptr)
    {
        Out.bHasSurvey = true;
        FIbnCollisionSurveySpec& S = Out.Survey;
        double Steps = 0.0;
        const TArray<TSharedPtr<FJsonValue>>* Speeds = nullptr;
        const TArray<TSharedPtr<FJsonValue>>* Transects = nullptr;
        if (!R.Number(*SurveyObject, TEXT("rayon_m"), S.RadiusM, 0.05, 5.0) || !R.Number(*SurveyObject, TEXT("demi_hauteur_m"), S.HalfHeightM, 0.1, 10.0)
            || !R.Number(*SurveyObject, TEXT("marche_m"), S.StepHeightM, 0.0, 2.0) || !R.Number(*SurveyObject, TEXT("jeu_m"), S.ClearanceM, 0.0, 0.5)
            || !R.Number(*SurveyObject, TEXT("pente_praticable_max_deg"), S.WalkableSlopeDeg, 5.0, 60.0)
            || !R.Number(*SurveyObject, TEXT("tolerance_hauteur_m"), S.HeightToleranceM, 0.005, 1.0) || !R.Number(*SurveyObject, TEXT("pas_par_image"), Steps, 1.0, 200000.0)
            || !R.Array(*SurveyObject, TEXT("vitesses"), Speeds, 1, 8) || !R.Array(*SurveyObject, TEXT("transects_m"), Transects, 1, 64))
        {
            return false;
        }
        if (S.HalfHeightM < S.RadiusM)
        {
            OutError = TEXT("Scénario de mesure : demi_hauteur_m doit être au moins égale à rayon_m");
            return false;
        }
        S.StepsPerFrame = static_cast<int32>(Steps);
        (*SurveyObject)->TryGetStringField(TEXT("relief"), S.ReliefPath);
        for (const TSharedPtr<FJsonValue>& Value : *Speeds)
        {
            const TSharedPtr<FJsonObject> V = Value.IsValid() ? Value->AsObject() : nullptr;
            FIbnSurveySpeed& Speed = S.Speeds.AddDefaulted_GetRef();
            if (!R.Number(V, TEXT("vitesse_m_s"), Speed.SpeedMps, 0.1, 200.0) || !R.Number(V, TEXT("pas_temps_s"), Speed.TimeStepSeconds, 0.001, 0.5))
            {
                return false;
            }
        }
        for (const TSharedPtr<FJsonValue>& Value : *Transects)
        {
            const TArray<TSharedPtr<FJsonValue>>* Ends = nullptr;
            FVector2D A, B;
            if (!Value.IsValid() || !Value->TryGetArray(Ends) || Ends == nullptr || Ends->Num() != 2 || !R.Point((*Ends)[0], TEXT("transects_m"), A)
                || !R.Point((*Ends)[1], TEXT("transects_m"), B) || FVector2D::Distance(A, B) < 1.0)
            {
                if (OutError.IsEmpty())
                {
                    OutError = TEXT("Scénario de mesure : transect invalide (deux points distincts attendus)");
                }
                return false;
            }
            S.TransectsM.Emplace(A, B);
        }
    }
    return true;
}
