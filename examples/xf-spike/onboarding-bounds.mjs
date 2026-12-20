// Diagnostic (lane xamarin-maui, never merged): view bounds of the onboarding screen in the original and the port.
import { execSync } from 'node:child_process';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', timeout: 60000 }); } catch (e) { return `ERR ${e.message}\n${e.stdout ?? ''}`; } };
for (const [pkg, uri] of [['com.microsoft.Xappy', 'xappy://scenarios/onboarding'], ['dev.rewriteanything.xappy_maui', 'xappymaui://scenarios/onboarding']]) {
  sh(`adb shell am force-stop ${pkg}`);
  console.log(`== ${pkg}`);
  console.log(sh(`adb shell am start -W -a android.intent.action.VIEW -d '${uri}' ${pkg}`).split('\n').slice(0, 3).join(' | '));
  execSync('sleep 8');
  sh('adb shell uiautomator dump /sdcard/u.xml');
  const xml = sh('adb shell cat /sdcard/u.xml');
  for (const m of xml.matchAll(/class="([^"]+)"[^>]*?bounds="([^"]+)"/g)) console.log(m[1].replace('android.widget.', ''), m[2]);
  console.log(sh('adb shell dumpsys activity top').split('\n').filter((l) => /ImageView|RecyclerView|ViewPager|CarouselView|FrameLayout|DecorView|content/.test(l)).slice(0, 60).join('\n'));
}
