---
when: phase=port|fix|prove, mode=app
level: should
check: review
evidence: React Native v0.63.4 ReactAndroid/.../views/text/CustomStyleSpan.java, .../views/textinput/ReactEditText.java, .../uimanager/ReactYogaConfigProvider.java, .../uimanager/ReactShadowNodeImpl.java and .../views/textinput/ReactTextInputShadowNode.java, v0.88.2 .../views/textinput/ReactEditText.kt, ReactCommon/yoga/yoga/algorithm/PixelGrid.cpp, v0.88.2 .../views/text/internal/span/CustomStyleSpan.kt, ReactCommon/.../view/YogaLayoutableShadowNode.cpp and ReactAndroid/src/main/jni/react/fabric/FabricMountingManager.cpp (opened); coronika runs 50291776033 and 50291788772; issue #639
---
# Text drawn by React Native 0.6x and 0.8x

React Native 0.88 draws and places text differently from 0.6x on Android, in ways no application or Expo setting changes. When
the port must look like the old app (a migration that is checked against the original), build React Native from source with a
small patch that restores 0.63's rules (text.01, text.04), as `examples/coronika-expo` does
(`patches/react-native+0.88.2.patch`, `expo-build-properties` `android.buildReactNativeFromSource`, `patch-package`). Every hunk
of the patch cites the 0.63 source it restores. The patch is tied to the exact `react-native` version in `package.json`
(`0.88.2`, pinned; `patch-package` warns on any other and fails where a hunk no longer applies), so a version bump means re-deriving each hunk. Without it, expect the text widths below. Never cancel them per element
(`letterSpacing`, offsets): that is a value read from a result, not a rule.

| id | React Native 0.63 | React Native 0.88 (Expo SDK 58) | Why |
|---|---|---|---|
| text.01 | glyph advances hinted: rounded to whole pixels (`CustomStyleSpan.java` sets only `setSubpixelText(true)`; `ReactEditText.java` sets no paint flag) | linear advances keep their fraction (`CustomStyleSpan.kt` sets `isSubpixelText` and `isLinearText`; `ReactEditText.kt` sets both flags for a custom font) | **Calibrated** on coronika (JetBrains Mono, 0.6 em): per glyph 17.0 vs 17.4 px at 29 px, 23.0 vs 22.8 at 38, 23.0 vs 23.4 at 39, 26.0 vs 25.8 at 43, 27.0 vs 27.0 at 45; element widths 1 to 2.3 dp apart, text-dense screens 66 to 98 % ink. The patch sets `isLinearText = false` in `CustomStyleSpan.kt` and clears both flags in `ReactEditText.kt`, as 0.63 did: every frame width then matched (run 50983195699). |
| text.02 | `fontFamily` = the font file's name, linked by `react-native.config.js` | the same name through the `expo-font` config plugin | Heights, line boxes and left edges matched in every coronika frame. |
| text.03 | a `TextInput`'s text inset by its padding only; the border is drawn over the padding (`ReactTextInputShadowNode` sends `getPadding()`) | inset by border + padding (`contentInsets` in `YogaLayoutableShadowNode` / `FabricMountingManager`) | Give the border back in the padding (`padding - borderWidth` on each side) wherever a `TextInput` has a border; values from the original's own style. Coronika's search field: the placeholder sat one border width (vw(0.8), 8 px) to the right on the port (runs 50992521180, 51001605572). |
| text.04 | Yoga without pixel rounding (`ReactYogaConfigProvider.java`: `setPointScaleFactor(0f)`), each edge rounded to the nearest pixel when mounted (`ReactShadowNodeImpl.dispatchUpdates`, `Math.round`) | Yoga rounds to the pixel grid and floors a text node's left and top (`PixelGrid.cpp`, `textRounding`) | Centred and end-aligned text sits 1 px left or up wherever its position has a fraction of .5 or more (coronika: 0.3 to 0.4 dp on `day-empty`, `directory`, `menu`, `ventilation`, run 50983195699). The patch sets `textRounding = false`, so text nodes round like every other node, as 0.63 placed them (run 50992521180). `PixelGrid.cpp` is shared C++, so the patch also changes iOS builds: proven on Android only; check 0.63's iOS rounding before an iOS port uses it. |
