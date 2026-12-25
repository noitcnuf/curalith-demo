import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { change, compare, draft, numbersIn, openQuestions, problemsOf, rules, sign } from '../src/engine.ts';
import { outcomes, readings, topics } from '../src/readings.ts';
import { fieldPoints, record } from '../src/record.ts';
import type { Decisions, Finding, Problem } from '../src/types.ts';

const settled: Decisions = { haemorrhage: { position: 'absent' }, field: { position: 'unconfirmed' } };
const lines = (d: Decisions, removed?: Set<string>) => draft(d, removed).flatMap(s => s.lines);
const good: Finding = readings.find(f => f.model === 'A' && f.topic === 'pressure')!;

describe('a finding is held against the record', () => {
  it('drops the four wrong ones and says why', () => {
    assert.deepEqual(compare().refused.map(({ finding: f, problems }) => [f.model, f.topic, problems[0]!.rule]), [
      ['B', 'pressure', 'value_in_cell'], ['C', 'pressure', 'value_in_cell'], ['C', 'fibres', 'value_in_cell'], ['C', 'family', 'quote_in_note']]);
  });

  it('says where a misplaced value does belong: an earlier visit, or the other eye', () => {
    const found = compare().refused.flatMap(x => x.problems).filter(p => p.rule === 'value_in_cell');
    assert.ok(found[0]!.foundAt.some(f => f.eye === 'left' && f.visit === 1));
    assert.deepEqual(found[2]!.foundAt, [{ eye: 'left', visit: 2 }]);
  });

  it('does not let two models with the same mistake outvote the one that read the record', () => {
    const said = readings.filter(f => f.topic === 'pressure').map(f => f.position);
    assert.equal(said.filter(p => p === 'controlled').length, 2);
    const kept = compare().groups.find(g => g.topic === 'pressure')!;
    assert.deepEqual([kept.state, kept.findings.map(f => f.model)], ['single', ['A']]);
  });

  it('needs every rule: take one out and a bad finding gets through', () => {
    const bad: Record<Problem['rule'], Finding> = {
      has_source: { ...good, text: { tr: 'Sol göz kötüleşiyor.', en: 'The left eye is getting worse.' }, sources: [] },
      quote_in_note: readings.find(f => f.topic === 'family')!,
      value_in_cell: readings.find(f => f.model === 'C' && f.topic === 'fibres')!,
      region_on_image: { ...good, text: { tr: 'Sağ diskte kanama var.', en: 'Haemorrhage at the right disc.' }, sources: [{ kind: 'image', image: 'disc', eye: 'right', region: 'margin' }] },
      no_loose_number: { ...good, text: { tr: 'Basınç 22 mmHg, bir yılda 9 mmHg arttı.', en: 'Pressure is 22 mmHg, up by 9 mmHg in a year.' } },
    };
    for (const name of Object.keys(rules) as Problem['rule'][]) {
      assert.deepEqual([...new Set(problemsOf(bad[name]).map(p => p.rule))], [name], name);
      const { [name]: _, ...rest } = rules;
      assert.deepEqual(problemsOf(bad[name], record, rest as typeof rules), [], `${name} removed`);
    }
  });

  it('reads numbers in both notations', () => {
    assert.deepEqual(numbersIn('−4,4 dB, 73 µm'), [-4.4, 73]);
    assert.deepEqual(numbersIn('-4.4 dB, 73 µm'), [-4.4, 73]);
  });
});

describe('a disagreement goes to the physician', () => {
  it('leaves two questions open, one of them with two models against one', () => {
    assert.deepEqual(openQuestions({}), ['haemorrhage', 'field']);
  });

  it('refuses to sign while either is open', () => {
    assert.throws(() => sign({}), /haemorrhage, field/);
    assert.throws(() => sign({ haemorrhage: settled.haemorrhage! }), /open: field/);
    assert.throws(() => sign({ ...settled, field: { own: '   ' } }), /field/);
    assert.throws(() => sign({ ...settled, field: { position: 'something else' } }), /field/);
    assert.ok(sign(settled));
  });

  it('keeps an open question out of the draft instead of guessing', () => {
    assert.equal(lines({}).some(l => ['a-haemorrhage', 'a-field'].includes(l.id)), false);
  });

  it('writes the physician’s choice, and their own words when they have some', () => {
    const own = lines({ ...settled, field: { own: ' Testi bir ay sonra yineleyeceğim. ' } }).find(l => l.id === 'a-field')!;
    assert.deepEqual([own.from, own.text.tr, own.models], ['physician', 'Testi bir ay sonra yineleyeceğim.', undefined]);
    assert.deepEqual(lines(settled).find(l => l.id === 'a-haemorrhage')!.models, ['B']);
  });

  it('asks for the test that would settle what was left undecided', () => {
    const tests = draft({ haemorrhage: { position: 'unclear' }, field: { position: 'progressed' } }).find(s => s.id === 'tests')!.lines.map(l => l.id);
    assert.deepEqual(tests, ['t-haemorrhage', 't-signal']);
  });

  it('leaves out a line the physician removed', () => {
    assert.equal(lines(settled, new Set(['a-right-eye'])).some(l => l.id === 'a-right-eye'), false);
    assert.deepEqual(sign(settled, new Set(['a-right-eye'])).removed, ['a-right-eye']);
  });

  it('has a sentence for every position a model takes', () => {
    for (const g of compare().groups.filter(x => x.state === 'differ')) for (const f of g.findings) assert.ok(outcomes[g.topic]![f.position], `${g.topic} ${f.position}`);
    for (const f of readings) assert.ok(topics[f.topic]);
  });
});

describe('the numbers', () => {
  it('match a calculation by hand', () => {
    assert.equal(change('pressure', 'left').since_previous, 22 - 17);
    assert.equal(change('fibres', 'left').since_first, 73 - 84);
    // least squares over 0, 280 and 672 days: slope = sum((t - 317.33) * (v - 79)) / sum((t - 317.33)^2), in µm a year
    const days = [0, 280, 672], v = [84, 80, 73], t = 952 / 3;
    const slope = days.reduce((s, d, i) => s + (d - t) * (v[i]! - 79), 0) / days.reduce((s, d) => s + (d - t) ** 2, 0) * 365.25;
    assert.ok(Math.abs(change('fibres', 'left').per_year - slope) < 0.05, String(slope));
    assert.equal(change('field', 'left').since_first, -2.3);
  });

  it('are the same in Turkish and English, in every line of every draft', () => {
    for (const h of Object.keys(outcomes.haemorrhage!)) for (const f of Object.keys(outcomes.field!))
      for (const l of lines({ haemorrhage: { position: h }, field: { position: f } })) assert.deepEqual(numbersIn(l.text.tr), numbersIn(l.text.en), l.id);
    for (const f of readings) assert.deepEqual(numbersIn(f.text.tr).sort(), numbersIn(f.text.en).sort(), f.text.en);
  });

  it('every line has something to point at', () => {
    for (const l of lines(settled)) assert.ok(l.sources.length || l.link, l.id);
  });

  it('the drawn field is the one in the measurements', () => {
    for (const eye of ['right', 'left'] as const) {
      const points = fieldPoints(eye), seen = points.flatMap(p => (p.value === null ? [] : [p.value]));
      assert.deepEqual([points.length, seen.length], [54, 52]);
      assert.ok(Math.abs(seen.reduce((a, b) => a + b, 0) / seen.length - record.measurements.field[eye][2]!) < 0.1, eye);
    }
  });
});

it('the engine never reads the page, so the tests run what the page runs', () => {
  for (const name of readdirSync(new URL('../src/', import.meta.url)).filter(n => n !== 'app.ts'))
    assert.doesNotMatch(readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8'), /\b(document|window|localStorage)\b/, name);
});
