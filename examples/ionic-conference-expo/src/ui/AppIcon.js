// src/assets/img/appicon.svg of the original (viewBox 0 0 512 512, three shapes in #3880FF), drawn with react-native-svg.
// As <img src="assets/img/appicon.svg"> it has no intrinsic size, only a 1:1 ratio, so Chrome sizes it to the line's width
// (CSS 2.1 10.3.2) and `max-width: 150px` makes it 150 x 150.
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { h } from './core';

const BLUE = '#3880FF';

export const AppIcon = ({ size = 150, label = 'Ionic Logo' }) =>
  h(
    View,
    { accessible: true, accessibilityRole: 'image', accessibilityLabel: label, style: { width: size, height: size } },
    h(
      Svg,
      { width: size, height: size, viewBox: '0 0 512 512' },
      h(Path, { fill: BLUE, d: 'M256 139.3c-64.3 0-116.7 52.3-116.7 116.7 0 64.3 52.3 116.7 116.7 116.7S372.7 320.3 372.7 256 320.3 139.3 256 139.3z' }),
      h(Circle, { fill: BLUE, cx: 423.5, cy: 96.5, r: 53.2 }),
      h(Path, {
        fill: BLUE,
        d: 'M489 149.9l-2.2-4.9-3.6 4c-8.7 9.9-19.8 17.5-32.1 22.1l-3.4 1.3 1.4 3.3c10.6 25.5 16 52.5 16 80.2 0 115.3-93.8 209.2-209.2 209.2S46.8 371.3 46.8 256 140.7 46.8 256 46.8c31.3 0 61.5 6.8 89.6 20.2l3.3 1.6 1.4-3.3c5.1-12 13.3-22.7 23.6-31l4.2-3.4-4.8-2.5C336.8 9.6 297.3 0 256 0 114.8 0 0 114.8 0 256s114.8 256 256 256 256-114.8 256-256c0-36.9-7.7-72.6-23-106.1z',
      }),
    ),
  );

/** .login-logo / .signup-logo / .support-logo: min-height 200px, padding 20px 0, centred. The image sits on the
 * baseline of a 1rem line (strut ascent 15, descent 4), so the line is 154px and the block 194px, below its 200px
 * min-height: the logo's top is 20px down. */
export const LogoBlock = () =>
  h(View, { style: { minHeight: 200, paddingVertical: 20, alignItems: 'center' } }, h(AppIcon, null));
