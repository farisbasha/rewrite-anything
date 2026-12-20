// Diagnostic (lane xamarin-maui, never merged): open Material screens of the MAUI port and print its crash, if any.
import { execSync } from 'node:child_process';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', timeout: 60000 }); } catch (e) { return `ERR ${e.message}\n${e.stdout ?? ''}`; } };
for (const route of ['scenarios/todo/add', 'scenarios/login', 'controls/control?control=Button&template=']) {
  sh('adb logcat -c');
  sh('adb shell am force-stop dev.rewriteanything.xappy_maui');
  console.log(`== ${route}`);
  console.log(sh(`adb shell am start -W -a android.intent.action.VIEW -d 'xappymaui://${route}' dev.rewriteanything.xappy_maui`));
  execSync('sleep 8');
  console.log(sh("adb shell pidof dev.rewriteanything.xappy_maui") || 'not running');
  const log = sh('adb logcat -d -v brief');
  const lines = log.split('\n');
  console.log('-- crash buffer'); console.log(sh('adb logcat -d -b crash -v raw').replace(/\t/g, '    ').split('\n').filter((l) => l.trim()).slice(0, 80).map((l) => '> ' + l).join('\n'));
  const app = lines.filter((l) => /AndroidRuntime|FATAL|mono-rt|E\/DOTNET|E\/monodroid|W\/DOTNET|E\/TextInputLayout/.test(l) && !/API key|^\s*$/.test(l));
  console.log('-- app errors'); console.log(app.slice(0, 80).join('\n') || 'nothing');
  sh('adb logcat -c -b crash');
}
