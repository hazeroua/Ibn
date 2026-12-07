#include "IbnGpuMemory.h"

#include "RHI.h"
#include "RHIGlobals.h"

#if PLATFORM_WINDOWS
#include "Windows/AllowWindowsPlatformTypes.h"
#include <dxgi1_4.h>
#include "Windows/HideWindowsPlatformTypes.h"
#endif

FIbnGpuMemory::FIbnGpuMemory()
{
#if PLATFORM_WINDOWS
    IDXGIFactory1* Factory = nullptr;
    if (FAILED(CreateDXGIFactory1(__uuidof(IDXGIFactory1), reinterpret_cast<void**>(&Factory))) || Factory == nullptr)
    {
        return;
    }
    const FString& Wanted = GRHIGlobals.GpuInfo.AdapterName;
    IDXGIAdapter1* Candidate = nullptr;
    for (UINT Index = 0; Factory->EnumAdapters1(Index, &Candidate) != DXGI_ERROR_NOT_FOUND; ++Index)
    {
        DXGI_ADAPTER_DESC1 Desc;
        const bool bMatch = SUCCEEDED(Candidate->GetDesc1(&Desc)) && Wanted.Equals(FString(Desc.Description), ESearchCase::IgnoreCase);
        if (bMatch)
        {
            IDXGIAdapter3* Adapter3 = nullptr;
            if (SUCCEEDED(Candidate->QueryInterface(__uuidof(IDXGIAdapter3), reinterpret_cast<void**>(&Adapter3))))
            {
                Adapter = Adapter3;
            }
        }
        Candidate->Release();
        Candidate = nullptr;
        if (bMatch)
        {
            break;
        }
    }
    Factory->Release();
#endif
}

FIbnGpuMemory::~FIbnGpuMemory()
{
#if PLATFORM_WINDOWS
    if (Adapter != nullptr)
    {
        static_cast<IDXGIAdapter3*>(Adapter)->Release();
        Adapter = nullptr;
    }
#endif
}

bool FIbnGpuMemory::Query(uint64& OutUsedBytes) const
{
#if PLATFORM_WINDOWS
    if (Adapter == nullptr)
    {
        return false;
    }
    DXGI_QUERY_VIDEO_MEMORY_INFO Local{}, NonLocal{};
    IDXGIAdapter3* Adapter3 = static_cast<IDXGIAdapter3*>(Adapter);
    if (FAILED(Adapter3->QueryVideoMemoryInfo(0, DXGI_MEMORY_SEGMENT_GROUP_LOCAL, &Local)) || FAILED(Adapter3->QueryVideoMemoryInfo(0, DXGI_MEMORY_SEGMENT_GROUP_NON_LOCAL, &NonLocal)))
    {
        return false;
    }
    OutUsedBytes = Local.CurrentUsage + NonLocal.CurrentUsage;
    return true;
#else
    OutUsedBytes = 0;
    return false;
#endif
}
