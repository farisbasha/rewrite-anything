// Android's pixel rules, for a device whose density is [dpr] px per dp (420 dpi: 2.625).
//   getDimensionPixelSize  (layout sizes, margins, padding, text sizes): (int)(dp * density + 0.5), at least 1
//   getDimensionPixelOffset (InsetDrawable insets, offsets):             (int)(dp * density)
// A Flutter size is logical pixels; every size the port gives Flutter is one of these whole device-pixel values / dpr, so every
// edge lands on a device pixel as a View's does (packs/android-views-to-flutter/mappings/layout.md, layout.01).
double dpr = 2.625;

int pxSize(double dp) {
  if (dp == 0) return 0;
  final v = (dp * dpr + 0.5).floor();
  return v == 0 ? (dp > 0 ? 1 : -1) : v;
}

int pxOffset(double dp) => (dp * dpr).truncate();

/// A dimension as a Flutter length (logical px), rounded like getDimensionPixelSize.
double dp(double v) => pxSize(v) / dpr;

/// A device-pixel count as a Flutter length.
double lg(int px) => px / dpr;
