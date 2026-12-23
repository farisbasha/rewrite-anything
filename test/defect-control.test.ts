import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  apiFindingKeys,
  checkVerdictKeys,
  failingColumnKeys,
  scoreAgainstControl,
  webReportKeys,
} from '../src/core/packs/defect-control.js';

// #841: a planted defect counts as caught only through what it adds to the control run (the unchanged port).
describe('planted defects scored against the control run', () => {
  it('with a clean control every failing key is beyond it: the old rule "at least one failure"', () => {
    assert.deepEqual(scoreAgainstControl([], ['a', 'b']), {
      result: 'caught',
      beyond: ['a', 'b'],
      shared: [],
    });
    assert.equal(scoreAgainstControl([], []).result, 'missed');
  });

  it('a defect that fails only where the control fails is already failing in control, not caught', () => {
    const s = scoreAgainstControl(['home|pixel', 'post|pixel'], ['home|pixel']);
    assert.equal(s.result, 'already-failing-in-control');
    assert.deepEqual(s.beyond, []);
    assert.deepEqual(s.shared, ['home|pixel']);
  });

  it('a defect that adds one failing key to a dirty control is caught by that key alone', () => {
    const s = scoreAgainstControl(['home|pixel'], ['home|pixel', 'tags|pixel', 'tags|pixel']);
    assert.equal(s.result, 'caught');
    assert.deepEqual(s.beyond, ['tags|pixel']);
    assert.deepEqual(s.shared, ['home|pixel']);
  });

  it('a dirty control can only turn caught into not caught, never the reverse', () => {
    const runs = [[], ['a'], ['a', 'b'], ['c']];
    for (const control of runs)
      for (const defect of runs) {
        const clean = scoreAgainstControl([], defect).result === 'caught';
        if (!clean) assert.notEqual(scoreAgainstControl(control, defect).result, 'caught');
      }
  });

  it('API keys are the ids of the findings that count', () => {
    const keys = apiFindingKeys(
      [
        { id: 'response:s1:status' },
        { id: 'response:s1:waived', waiver: 'w' },
        { id: 'response:s1:noise', noise: true },
        { id: 'response:s1:cascade', cascade: 'x' },
        { id: 'response:flaky-step:value' },
        { summary: 'no id' },
      ],
      { unstableSteps: ['flaky-step'] },
    );
    assert.deepEqual(keys, ['response:s1:status', '(no id) no id']);
  });

  it('web report keys name the report and the state; a state not captured has its own key', () => {
    const keys = webReportKeys('cmp-q.json', {
      states: {
        home: { verdict: 'fail' },
        post: { verdict: 'pass' },
        tags: { verdict: 'fail', notCaptured: true, notLoaded: 'port' },
      },
    });
    assert.deepEqual(keys, ['cmp-q.json|home', 'cmp-q.json|tags|not-captured']);
    // the port's page did not render where the control rendered it (and failed it): beyond the control
    assert.equal(scoreAgainstControl(['cmp-q.json|tags'], keys.slice(1)).result, 'caught');
  });

  it('a failing column and per-check verdicts become keys', () => {
    assert.deepEqual(failingColumnKeys('home@desktop-1280 (pixel), tags@phone (structural)'), [
      'home@desktop-1280 (pixel)',
      'tags@phone (structural)',
    ]);
    assert.deepEqual(failingColumnKeys(''), []);
    // the `-` of a row with no failing state is no key: a missed defect must not match the control's `-`
    assert.deepEqual(failingColumnKeys('-'), []);
    assert.deepEqual(failingColumnKeys(' - '), []);
    assert.deepEqual(failingColumnKeys('home@phone (pixel), -'), ['home@phone (pixel)']);
    assert.equal(scoreAgainstControl(failingColumnKeys('-'), failingColumnKeys('-')).result, 'missed');
    assert.deepEqual(checkVerdictKeys(['s', 'p', 'q'], ['fail', 'pass', 'blank']), ['s|fail', 'q|blank']);
  });
});
