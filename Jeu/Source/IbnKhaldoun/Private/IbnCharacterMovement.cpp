#include "IbnCharacterMovement.h"

#include "HAL/PlatformTime.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"

void UIbnCharacterMovement::BeginPlay()
{
    Super::BeginPlay();
    bMeasureTick = FParse::Param(FCommandLine::Get(), TEXT("PlayerSurvey"));
}

void UIbnCharacterMovement::TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction)
{
    if (!bMeasureTick)
    {
        Super::TickComponent(DeltaTime, TickType, ThisTickFunction);
        return;
    }
    const uint64 StartedAt = FPlatformTime::Cycles64();
    Super::TickComponent(DeltaTime, TickType, ThisTickFunction);
    LastTickMs = FPlatformTime::ToMilliseconds64(FPlatformTime::Cycles64() - StartedAt);
}
