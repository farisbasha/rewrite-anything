// Planted defects of the proof (packs/xamarin-forms-to-maui/proof/PREREG.md, ../defects.json): each is off unless the build
// defines RWA_DEFECT_Dnn (../build.sh, RWA_DEFECT=<id>). The faithful port is the build without any.
#pragma warning disable CS0162
namespace Xappy
{
    static class Defects
    {
#if RWA_DEFECT_D01
        public const bool D01 = true;
#else
        public const bool D01 = false;
#endif
#if RWA_DEFECT_D02
        public const bool D02 = true;
#else
        public const bool D02 = false;
#endif
#if RWA_DEFECT_D03
        public const bool D03 = true;
#else
        public const bool D03 = false;
#endif
#if RWA_DEFECT_D04
        public const bool D04 = true;
#else
        public const bool D04 = false;
#endif
#if RWA_DEFECT_D05
        public const bool D05 = true;
#else
        public const bool D05 = false;
#endif
#if RWA_DEFECT_D06
        public const bool D06 = true;
#else
        public const bool D06 = false;
#endif
#if RWA_DEFECT_D07
        public const bool D07 = true;
#else
        public const bool D07 = false;
#endif
#if RWA_DEFECT_D08
        public const bool D08 = true;
#else
        public const bool D08 = false;
#endif
#if RWA_DEFECT_D09
        public const bool D09 = true;
#else
        public const bool D09 = false;
#endif
#if RWA_DEFECT_D10
        public const bool D10 = true;
#else
        public const bool D10 = false;
#endif
#if RWA_DEFECT_D11
        public const bool D11 = true;
#else
        public const bool D11 = false;
#endif
#if RWA_DEFECT_D12
        public const bool D12 = true;
#else
        public const bool D12 = false;
#endif
#if RWA_DEFECT_D13
        public const bool D13 = true;
#else
        public const bool D13 = false;
#endif
#if RWA_DEFECT_D14
        public const bool D14 = true;
#else
        public const bool D14 = false;
#endif
#if RWA_DEFECT_D15
        public const bool D15 = true;
#else
        public const bool D15 = false;
#endif
    }
}
