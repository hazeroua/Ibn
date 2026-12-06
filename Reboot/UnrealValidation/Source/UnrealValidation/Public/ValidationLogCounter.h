#pragma once

#include "CoreMinimal.h"
#include "Misc/OutputDevice.h"

/** Compte les lignes d'erreur du journal pendant toute la session (aucune allocation par ligne). */
class FValidationLogCounter final : public FOutputDevice
{
public:
	virtual void Serialize(const TCHAR* V, ELogVerbosity::Type Verbosity, const FName& Category) override
	{
		(void)V;
		(void)Category;
		const ELogVerbosity::Type Level = static_cast<ELogVerbosity::Type>(Verbosity & ELogVerbosity::VerbosityMask);
		if (Level == ELogVerbosity::Error || Level == ELogVerbosity::Fatal)
		{
			Errors.IncrementExchange();
		}
		else if (Level == ELogVerbosity::Warning)
		{
			Warnings.IncrementExchange();
		}
	}

	virtual bool CanBeUsedOnAnyThread() const override { return true; }
	virtual bool CanBeUsedOnMultipleThreads() const override { return true; }

	int32 GetErrors() const { return Errors.Load(); }
	int32 GetWarnings() const { return Warnings.Load(); }

private:
	TAtomic<int32> Errors{0};
	TAtomic<int32> Warnings{0};
};
