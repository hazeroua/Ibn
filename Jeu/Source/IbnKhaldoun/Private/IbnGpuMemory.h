#pragma once

#include "CoreMinimal.h"

/**
 * Mémoire vidéo réellement utilisée par le processus (DXGI QueryVideoMemoryInfo, mémoire locale et non locale additionnées,
 * ce qui couvre la mémoire partagée d'une puce intégrée). Sur les autres plateformes, Query renvoie false : la mesure est
 * alors signalée comme indisponible, jamais remplacée par une valeur inventée.
 */
class FIbnGpuMemory
{
public:
    FIbnGpuMemory();
    ~FIbnGpuMemory();
    FIbnGpuMemory(const FIbnGpuMemory&) = delete;
    FIbnGpuMemory& operator=(const FIbnGpuMemory&) = delete;

    bool Query(uint64& OutUsedBytes) const;
    bool IsAvailable() const { return Adapter != nullptr; }

private:
    void* Adapter = nullptr;
};
