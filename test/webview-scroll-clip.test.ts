import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { compareFrames, type Element } from '../src/modes/app/comparators/frames.js';
import { measureLikeOriginal } from '../src/modes/app/comparators/webview-frames.js';
import { extractAndroidElements, parseUiDump } from '../src/modes/app/drivers/android/uidump.js';

// Chromium reports a web node unclipped by its scroll containers (GetUnclippedRootFrameBoundsRect, clamped only to the
// WebView viewport); an Android View is clipped to its ancestors (View#getBoundsOnScreen(bounds, true)). The original's
// own scroll containers (scrollable="true" in its capture) now clip its nodes, as #786 clips both sides.
const DSF = 2.625;
const screen = { w: 1080, h: 2400 };
const filter = { topPt: 0, bottomPt: 2400 / DSF };

const node = (cls: string, bounds: string, label = '', inner = '', scrollable = false) =>
  `<node class="${cls}" package="app" text="${label}" content-desc="" scrollable="${scrollable}" bounds="${bounds}"${
    inner ? `>${inner}</node>` : '/>'
  }`;
const dump = (inner: string) =>
  `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?><hierarchy rotation="0">${node(
    'android.widget.FrameLayout',
    '[0,0][1080,2400]',
    '',
    inner,
  )}</hierarchy>`;
// the original's WebView (run 50687132181, about): host, root web node, ion-content's scroll node ending at the tab bar
const web = (scrollBottom: number, inner: string, scrollable = true) =>
  node(
    'android.webkit.WebView',
    '[0,128][1080,2337]',
    '',
    node(
      'android.webkit.WebView',
      '[0,128][1080,2339]',
      'Ionic Conference App',
      node('android.view.View', `[0,128][1080,${scrollBottom}]`, '', inner, scrollable),
    ),
  );
const original = (xml: string, label: string) =>
  extractAndroidElements(parseUiDump(xml), DSF, screen, filter).find((e) => e.label === label);
const status = (o: Element, port: Element) =>
  compareFrames([o], measureLikeOriginal([o], [port]), 2).rows[0].status;

describe('WebView original: frames clipped to its own scroll containers', () => {
  // about "Password": [42,2172][543,2225] under a scroll node that ends at 2191 (the tab bar's top)
  const about = dump(web(2191, node('android.widget.TextView', '[42,2172][543,2225]', 'Password')));

  it('clips a row half under the tab bar to its visible strip', () => {
    const e = original(about, 'Password');
    assert.deepEqual({ y: e?.y, h: e?.h }, { y: 827.4, h: 7.2 });
  });

  it('matches a native port row in the same place, clipped by its own ScrollView', () => {
    const e = original(about, 'Password');
    assert.ok(e);
    const port: Element = { label: 'Password', x: 16, y: 827.4, w: 190.9, h: 7.2 };
    assert.equal(status(e, port), 'ok');
  });

  it('was off before: the unclipped original against the same port row', () => {
    const unclipped = original(
      dump(web(2191, node('android.widget.TextView', '[42,2172][543,2225]', 'Password'), false)),
      'Password',
    );
    assert.ok(unclipped);
    assert.equal(unclipped.h, 20.2);
    assert.equal(status(unclipped, { label: 'Password', x: 16, y: 827.4, w: 190.9, h: 7.2 }), 'off');
  });

  it('clips a card mostly under the tab bar (speakers "Eva Eagle", 65.5 dp tall, 8 dp visible)', () => {
    const xml = dump(
      web(2191, node('android.view.View', '[49,2167][1031,2339]', 'Eva Eagle profile picture Eva Eagle')),
    );
    const e = original(xml, 'Eva Eagle profile picture Eva Eagle');
    assert.deepEqual({ y: e?.y, h: e?.h }, { y: 825.5, h: 9.1 });
  });

  it('leaves out a row the scroll container hides completely, as Android leaves out the port view', () => {
    const xml = dump(web(2191, node('android.view.View', '[0,2192][1080,2339]', 'Ionic Workshop')));
    assert.equal(original(xml, 'Ionic Workshop'), undefined);
  });

  it('still fails a port row 10 dp shorter inside the viewport', () => {
    const xml = dump(web(2191, node('android.view.View', '[0,1918][1080,2086]', 'Ionic Pro')));
    const e = original(xml, 'Ionic Pro');
    assert.ok(e);
    assert.equal(e.h, 64);
    assert.equal(status(e, { label: 'Ionic Pro', x: 0, y: e.y, w: 411.4, h: e.h - 10 }), 'off');
  });

  it('applies no rule when the capture marks no scroll container', () => {
    const xml = dump(web(2191, node('android.widget.TextView', '[42,2172][543,2225]', 'Password'), false));
    assert.equal(original(xml, 'Password')?.h, 20.2);
  });

  it('a scroll container that runs under the bars clips nothing there (ion-content fullscreen)', () => {
    const xml = dump(web(2338, node('android.view.View', '[0,2188][1080,2339]', 'Ionic Workshop')));
    assert.deepEqual(
      { y: original(xml, 'Ionic Workshop')?.y, h: original(xml, 'Ionic Workshop')?.h },
      { y: 833.5, h: 57.1 },
    );
  });

  it('leaves a native capture as it was: uiautomator already reports clipped View bounds', () => {
    const xml = dump(
      node(
        'android.widget.ScrollView',
        '[0,128][1080,2191]',
        '',
        node('android.widget.TextView', '[42,2172][543,2225]', 'Password'),
        true,
      ),
    );
    assert.equal(original(xml, 'Password')?.h, 20.2);
  });
});
