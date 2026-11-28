#include "ValidationGameMode.h"

#include "ValidationProbe.h"

void AValidationGameMode::StartPlay()
{
    Super::StartPlay();
    FActorSpawnParameters Parameters;
    Parameters.Name = TEXT("ValidationProbe");
    Parameters.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
    GetWorld()->SpawnActor<AValidationProbe>(AValidationProbe::StaticClass(), FVector::ZeroVector, FRotator::ZeroRotator, Parameters);
}
