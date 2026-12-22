---
when: phase=port|fix|prove, mode=app
level: should
check: review
evidence: React Native v0.63.4 ReactAndroid/.../views/text/CustomStyleSpan.java, .../views/textinput/ReactEditText.java, .../uimanager/ReactYogaConfigProvider.java, .../uimanager/ReactShadowNodeImpl.java and .../views/textinput/ReactTextInputShadowNode.java, v0.88.2 .../views/textinput/ReactEditText.kt, ReactCommon/yoga/yoga/algorithm/PixelGrid.cpp, v0.88.2 .../views/text/internal/span/CustomStyleSpan.kt, ReactCommon/.../view/YogaLayoutableShadowNode.cpp and ReactAndroid/src/main/jni/react/fabric/FabricMountingManager.cpp (opened); coronika runs 50291776033 and 50291788772; issue #639
---
# Text drawn by React Native 0.6x and 0.8x

React Native 0.88 draws and places text differently from 0.6x on Android, in ways no application or Expo setting changes.
Keep the new engine: a user's Expo app ships prebuilt React Native, so a port must not build React Native from source or patch
it back to the old rules (main's rule of 18 Dec, confirmed 22 Dec). Report text.01 and text.04 as known differences of the two
engines. Never cancel them per element (`letterSpacing`, offsets): that is a value read from a result, not a rule.

The rows below record what changed, from the sources. A 22 Dec experiment on coronika measured each one by building
React Native 0.88.2 from source with the 0.63 behaviour restored (PORT-LOG 27 and 29): with all of them restored the port
passed 13 of 13 screens and 13 of 13 checkpoints (ledger run 51048193461, kept as a documented experiment), and 4 of 13 and
0 of 13 without (run 51013981440). That patch is not part of the port.

| id | React Native 0.63 | React Native 0.88 (Expo SDK 58) | Why |
|---|---|---|---|
| text.01 | glyph advances hinted: rounded to whole pixels (`CustomStyleSpan.java` sets only `setSubpixelText(true)`; `ReactEditText.java` sets no paint flag) | linear advances keep their fraction (`CustomStyleSpan.kt` sets `isSubpixelText` and `isLinearText`; `ReactEditText.kt` sets both flags for a custom font) | **Calibrated** on coronika (JetBrains Mono, 0.6 em): per glyph 17.0 vs 17.4 px at 29 px, 23.0 vs 22.8 at 38, 23.0 vs 23.4 at 39, 26.0 vs 25.8 at 43, 27.0 vs 27.0 at 45; element widths 1 to 2.3 dp apart, text-dense screens 66 to 98 % ink. A known difference. In the 22 Dec experiment, `isLinearText = false` in `CustomStyleSpan.kt` and neither flag in `ReactEditText.kt` (0.63's behaviour) made every frame width match (run 50983195699), which confirms the cause; the port does not do this. |
| text.02 | `fontFamily` = the font file's name, linked by `react-native.config.js` | the same name through the `expo-font` config plugin | Heights, line boxes and left edges matched in every coronika frame. |
| text.03 | a `TextInput`'s text inset by its padding only; the border is drawn over the padding (`ReactTextInputShadowNode` sends `getPadding()`) | inset by border + padding (`contentInsets` in `YogaLayoutableShadowNode` / `FabricMountingManager`) | Give the border back in the padding (`padding - borderWidth` on each side) wherever a `TextInput` has a border; values from the original's own style. Coronika's search field: the placeholder sat one border width (vw(0.8), 8 px) to the right on the port (runs 50992521180, 51001605572). |
| text.04 | Yoga without pixel rounding (`ReactYogaConfigProvider.java`: `setPointScaleFactor(0f)`), each edge rounded to the nearest pixel when mounted (`ReactShadowNodeImpl.dispatchUpdates`, `Math.round`) | Yoga rounds to the pixel grid and floors a text node's left and top (`PixelGrid.cpp`, `textRounding`) | Centred and end-aligned text sits 1 px left or up wherever its position has a fraction of .5 or more (coronika: 0.3 to 0.4 dp on `day-empty`, `directory`, `menu`, `ventilation`, run 50983195699). A known difference. In the 22 Dec experiment, `textRounding = false` (text nodes rounded like every other node, as 0.63 placed them) removed the offset (run 50992521180), which confirms the cause; the port does not do this. Android only: 0.63's iOS rounding was not checked. |
