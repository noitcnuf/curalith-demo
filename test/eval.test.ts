import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problemsOf } from '../src/engine.ts';
import { type Case, QUESTIONS, type Question, type Raw, findingsOf, follows, makeCase, questions } from '../eval/records.ts';
import { score, settle, share } from '../eval/score.ts';

/** A reader that makes no mistake: right answers, right sources, sentences without numbers. */
const perfect = (c: Case): Raw => Object.fromEntries(QUESTIONS.map(q => {
  const cell = (test: 'pressure' | 'fibres' | 'field' | 'signal', eye: 'right' | 'left', visit: number) =>
    ({ test, eye, visit: c.record.visits[visit]!, value: c.record.measurements[test][eye][visit]! });
  const eye = q === 'pressure_right' ? 'right' : 'left';
  const sources = q.startsWith('pressure') ? [cell('pressure', eye, 1), cell('pressure', eye, 2)]
    : q === 'fibres' || q === 'field' || q === 'signal' ? (['right', 'left'] as const).flatMap(e => [cell(q, e, q === 'signal' ? 1 : 0), cell(q, e, 2)])
    : [{ line: 'n1', quote: c.record.note[0]!.text.en }];
  return [q, { sources, finding: 'As the record says.', answer: c.truth[q] }];
}));
const row = (model: string, seed: number, change: (raw: Raw, c: Case) => void = () => {}) => {
  const c = makeCase(seed), answers = structuredClone(perfect(c));
  change(answers, c);
  return { seed, model, seconds: 1, answers };
};
const other = (q: Question, truth: string) => questions[q].answers.find(a => a !== truth)!;
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

test('a seed always gives the same record, and seeds differ', () => {
  assert.deepEqual(makeCase(7), makeCase(7));
  assert.notDeepEqual(makeCase(7).record, makeCase(8).record);
});

test('every right answer is one of the answers allowed, and every allowed answer comes up', () => {
  for (const q of QUESTIONS) assert.deepEqual([...new Set(SEEDS.map(s => makeCase(s).truth[q]))].sort(), [...questions[q].answers].sort(), q);
});

test('the right answers agree with the table, worked out a second way', () => {
  for (const s of SEEDS) {
    const { record: r, truth } = makeCase(s), m = r.measurements;
    for (const eye of ['right', 'left'] as const) {
      const [, before, now] = m.pressure[eye] as [number, number, number];
      assert.equal(truth[`pressure_${eye}`], now > before ? 'higher' : now < before ? 'lower' : 'same');
    }
    const lost = (t: 'fibres' | 'field', eye: 'right' | 'left') => Math.round(10 * m[t][eye][0]!) - Math.round(10 * m[t][eye][2]!);
    for (const t of ['fibres', 'field'] as const) assert.equal(truth[t], lost(t, 'right') > lost(t, 'left') ? 'right' : lost(t, 'right') < lost(t, 'left') ? 'left' : 'equal');
    assert.ok(Math.max(lost('field', 'right'), lost('field', 'left')) > 0);
    const fell = (eye: 'right' | 'left') => m.signal[eye][2]! < m.signal[eye][1]!;
    assert.equal(truth.signal, fell('right') ? (fell('left') ? 'both' : 'right') : fell('left') ? 'left' : 'neither');
    assert.ok(Object.values(m.signal).flat().every(v => v >= 1 && v <= 10));
  }
});

test('a reader without mistakes scores none, and no finding of theirs is refused', () => {
  const r = score(['a', 'b', 'c'].flatMap(m => SEEDS.slice(0, 20).map(s => row(m, s))));
  for (const m of r.perModel) { assert.equal(m.wrong.hits, 0); assert.equal(m.refused.hits, 0); assert.equal(m.given, 160); }
  for (const p of r.policies) { assert.equal(p.settled.value, 1); assert.equal(p.wrong.hits, 0); }
});

test('two readers with the same misread value win the vote and lose to the record', () => {
  const misread = (raw: Raw, c: Case) => { raw.pressure_left!.answer = other('pressure_left', c.truth.pressure_left); (raw.pressure_left!.sources[1] as { value: number }).value += 1; };
  const c = makeCase(3), rows = [row('a', 3), row('b', 3, misread), row('c', 3, misread)], findings = rows.flatMap(r => findingsOf(r.answers, r.model, c));
  assert.notEqual(settle('vote', findings, c).get('pressure_left'), c.truth.pressure_left);
  assert.equal(settle('ask', findings, c).has('pressure_left'), false);
  assert.equal(settle('record', findings, c).get('pressure_left'), c.truth.pressure_left);
});

test('a wrong conclusion from the right values passes the check, and is counted as passed', () => {
  const r = score(['a', 'b', 'c'].map(m => row(m, 3, (raw, c) => { if (m === 'a') raw.fibres!.answer = other('fibres', c.truth.fibres); })));
  const a = r.perModel.find(m => m.model === 'a')!;
  assert.equal(a.wrong.hits, 1); assert.equal(a.caught.hits, 0); assert.equal(a.passedWrong.hits, 1);
});

test('recomputing stops a wrong conclusion from the right values, and a right one that leaves a cell out', () => {
  for (const s of SEEDS.slice(0, 60)) {
    const c = makeCase(s), raw = perfect(c);
    assert.ok(findingsOf(raw, 'a', c).every(follows));
    for (const q of ['pressure_right', 'pressure_left', 'fibres', 'field', 'signal'] as const) for (const a of questions[q].answers) if (a !== c.truth[q]) {
      const spoiled = structuredClone(raw); spoiled[q]!.answer = a;
      assert.equal(follows(findingsOf(spoiled, 'a', c).find(f => f.topic === q)!), false);
    }
    raw.fibres!.sources.pop();
    assert.equal(follows(findingsOf(raw, 'a', c).find(f => f.topic === 'fibres')!), false);
  }
});

test('the same wrong reading of a line in the note passes every policy, and is reported', () => {
  const wrong = (raw: Raw, c: Case) => { raw.drops!.answer = other('drops', c.truth.drops); };
  const r = score(['a', 'b', 'c'].map(m => row(m, 5, wrong)));
  for (const p of r.policies) assert.equal(p.wrong.hits, 1, p.policy);
  assert.deepEqual(r.unanimous.map(x => x.q), ['drops']);
});

test('two models wrong on the same question are counted once per pair', () => {
  const wrong = (raw: Raw, c: Case) => { raw.family!.answer = other('family', c.truth.family); };
  const r = score([row('a', 5, wrong), row('b', 5, wrong), row('c', 5)]);
  assert.deepEqual(r.pairs.map(p => [p.a + p.b, p.both, p.same]), [['ab', 1, 1], ['ac', 0, 0], ['bc', 0, 0]]);
});

test('answers that cannot be read are counted as not given', () => {
  const r = score([row('a', 5), row('b', 5), { seed: 5, model: 'c', seconds: 1, answers: null }]);
  assert.equal(r.perModel.find(m => m.model === 'c')!.given, 0);
  assert.throws(() => score([row('a', 5), row('b', 6)]), /missing/);
});

test('a value from another visit and a number from nowhere are refused', () => {
  const c = makeCase(3), raw = perfect(c), values = c.record.measurements.pressure.left;
  (raw.pressure_left!.sources[1] as { value: number }).value = values[0]!;
  raw.fibres!.finding = 'The layer is 999 thick.';
  const rulesBroken = findingsOf(raw, 'a', c).flatMap(f => problemsOf(f, c.record).map(p => p.rule));
  assert.deepEqual(rulesBroken.sort(), values[0] === values[2] ? ['no_loose_number'] : ['no_loose_number', 'value_in_cell']);
});

test('the interval of a share holds the share and narrows with more records', () => {
  const cells = (n: number) => Array.from({ length: n }, (_, i): [number, number] => [i % 4 ? 0 : 1, 1]);
  const few = share(cells(40)), many = share(cells(4000));
  assert.ok(few.low <= few.value && few.value <= few.high && many.high - many.low < few.high - few.low);
});
