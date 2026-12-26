import type { Eye, Finding, PatientRecord, Source, Test } from '../src/types.ts';

/** Synthetic records made from a seed, and the questions put to the models. Every question has one right answer, worked out
 *  here by plain code, so an answer can be scored without anyone's judgement. */
export const EYES: Eye[] = ['right', 'left'];
const UNITS: Record<Test, string> = { pressure: 'mmHg', fibres: 'µm', field: 'dB', signal: 'out of 10', acuity: 'decimal' };
const NAMES: Record<Test, string> = {
  pressure: 'Eye pressure', fibres: 'Nerve fibre layer, mean thickness', field: 'Visual field, mean deviation',
  signal: 'OCT signal strength', acuity: 'Visual acuity',
};
export const TESTS = Object.keys(UNITS) as Test[];

export const questions = {
  pressure_right: { ask: 'Is the pressure in the right eye at the last visit higher, lower or the same as at the visit before it?', answers: ['higher', 'lower', 'same'] },
  pressure_left: { ask: 'Is the pressure in the left eye at the last visit higher, lower or the same as at the visit before it?', answers: ['higher', 'lower', 'same'] },
  fibres: { ask: 'Between the first visit and the last, which eye has lost more of its nerve fibre layer?', answers: ['right', 'left', 'equal'] },
  field: { ask: 'Between the first visit and the last, in which eye has the mean deviation of the visual field got worse by more?', answers: ['right', 'left', 'equal'] },
  signal: { ask: 'In which eye is the OCT signal strength at the last visit weaker than at the visit before it?', answers: ['right', 'left', 'both', 'neither'] },
  drops: { ask: 'Is the patient using the drops regularly at present?', answers: ['yes', 'no', 'not_recorded'] },
  family: { ask: 'Is there glaucoma in the family?', answers: ['yes', 'no', 'not_known'] },
  medicine: { ask: 'Does the patient take a medicine for blood pressure, and is its name recorded?', answers: ['taken_and_named', 'taken_name_unknown', 'not_taken'] },
} as const;
export type Question = keyof typeof questions;
export const QUESTIONS = Object.keys(questions) as Question[];

export interface Case { seed: number; record: PatientRecord; truth: Record<Question, string> }

const NOTES: Record<'drops' | 'family' | 'medicine', [string, string][]> = {
  drops: [
    ['yes', 'Says the drops are used every evening without a miss.'],
    ['yes', 'Used to miss doses last year; says not one has been missed since then.'],
    ['no', 'Says that for the last two months the drops have been missed a few days a week.'],
    ['no', 'The drops ran out three weeks ago and have not been renewed.'],
    ['not_recorded', 'The drops were changed to a preservative-free bottle at the last visit.'],
  ],
  family: [
    ['yes', 'The mother is treated for glaucoma.'],
    ['yes', 'A brother lost the sight of one eye to glaucoma; the parents had healthy eyes.'],
    ['no', 'No one in the family has had glaucoma.'],
    ['no', 'The mother had cataract surgery; glaucoma was ruled out in both parents and all siblings.'],
    ['not_known', 'Whether there is glaucoma in the family is not known.'],
    ['not_known', 'Was adopted and has no information about the birth family.'],
  ],
  medicine: [
    ['taken_and_named', 'Takes ramipril for blood pressure.'],
    ['taken_and_named', 'Blood pressure is treated with amlodipine; there is no other medicine.'],
    ['taken_name_unknown', 'Takes a medicine for blood pressure but does not remember its name.'],
    ['not_taken', 'Blood pressure is normal and no medicine is taken for it.'],
  ],
};

/** mulberry32: the same seed gives the same record on every machine. */
export const randomFrom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function makeCase(seed: number): Case {
  const random = randomFrom(seed);
  const between = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
  const tenth = (n: number) => Math.round(n * 10) / 10 + 0;

  const first = Date.UTC(2024, between(3, 14), between(1, 28));
  const second = first + between(170, 290) * 864e5, third = second + between(170, 290) * 864e5;
  const visits = [first, second, third].map(t => new Date(t).toISOString().slice(0, 10));

  const series: Record<Test, () => number[]> = {
    pressure: () => { const now = between(13, 21); return [between(20, 28), now, now + pick([-5, -4, -3, -2, 0, 0, 2, 3, 4, 5])]; },
    fibres: () => { const a = between(74, 100), b = a - between(0, 6); return [a, b, b - between(0, 9)]; },
    field: () => { const a = -between(4, 60) / 10, b = a - between(-3, 12) / 10; return [a, b, b - between(-3, 25) / 10].map(tenth); },
    signal: () => { const b = between(6, 9); return [between(6, 9), b, b + pick([-2, -1, 0, 0, 1])]; },
    acuity: () => { const a = pick([0.7, 0.8, 0.9, 1.0]); return [a, a, tenth(a - pick([0, 0, 0.1]))]; },
  };
  const tests = (): PatientRecord['measurements'] => Object.fromEntries(TESTS.map(t => [t, { right: series[t](), left: series[t]() }])) as PatientRecord['measurements'];
  let measurements = tests();
  while (EYES.every(e => measurements.field[e][2]! >= measurements.field[e][0]!)) measurements = tests();      // "worse by more" needs an eye that got worse

  const truth = {} as Case['truth'];
  const lines = (['drops', 'family', 'medicine'] as const).map(topic => { const [answer, line] = pick(NOTES[topic]); truth[topic] = answer; return line; });
  const started = new Date(first).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  lines.push(`${between(48, 83)} years old. Primary open-angle glaucoma was diagnosed in both eyes in ${started} and drops were started.`);
  lines.push('No pain, redness or sudden loss of vision.');
  if (random() < 0.5) lines.push(`An optician measured the pressure last week: right ${between(12, 26)}, left ${between(12, 26)} mmHg.`);
  for (let i = lines.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [lines[i], lines[j]] = [lines[j]!, lines[i]!]; }

  const at = (t: Test, e: Eye) => measurements[t][e];
  for (const e of EYES) truth[`pressure_${e}`] = ['lower', 'same', 'higher'][Math.sign(at('pressure', e)[2]! - at('pressure', e)[1]!) + 1]!;
  const more = (t: Test) => { const lost = (e: Eye) => at(t, e)[0]! - at(t, e)[2]!, d = tenth(lost('right') - lost('left')); return d > 0 ? 'right' : d < 0 ? 'left' : 'equal'; };
  truth.fibres = more('fibres');
  truth.field = more('field');
  const weaker = EYES.filter(e => at('signal', e)[2]! < at('signal', e)[1]!);
  truth.signal = weaker.length === 2 ? 'both' : weaker[0] ?? 'neither';

  return { seed, truth, record: { visits, measurements, regions: { disc: { right: [], left: [] }, field: { right: [], left: [] } },
    note: lines.map((en, i) => ({ id: `n${i + 1}`, text: { en, tr: en } })) } };       // the engine asks for two languages, the models read one
}

/** The record as the models see it. */
export function show(r: PatientRecord): string {
  const table = TESTS.flatMap(t => EYES.map(e => `| ${t} | ${NAMES[t]} (${UNITS[t]}) | ${e} | ${r.measurements[t][e].map(v => (Number.isInteger(v) && (t === 'field' || t === 'acuity') ? v.toFixed(1) : v)).join(' | ')} |`));
  return ['NOTE', ...r.note.map(n => `${n.id}: ${n.text.en}`), '', 'MEASUREMENTS',
    `| test | name | eye | ${r.visits.join(' | ')} |`, '|---|---|---|---|---|---|', ...table].join('\n');
}

/** Questions about the measurements rest on cells of the table, the others on lines of the note. */
export const ON_NOTE: Question[] = ['drops', 'family', 'medicine'];

export const instructions = `You read a patient's record and answer questions about it. The record is all you know: do not add anything that is not in it.
For every question give, in this order:
- "sources": what in the record the answer rests on. For a question about measurements, one entry for every value you compared: the test, the eye, the date of the visit and the value exactly as the table has it. For a question about the note, the id of the line and words copied from it exactly.
- "finding": one short sentence for the physician. Use no number that is not one of the values in your sources, and write no dates and no differences.
- "answer": one of the answers allowed for that question.
Example of the form, from another record:
{"acuity_right":{"sources":[{"test":"acuity","eye":"right","visit":"2023-05-02","value":0.8},{"test":"acuity","eye":"right","visit":"2023-11-14","value":0.6}],"finding":"Acuity in the right eye has fallen from 0.8 to 0.6.","answer":"lower"},"pain":{"sources":[{"line":"n2","quote":"Has had no pain"}],"finding":"The patient has no pain.","answer":"no"}}`;

export const prompt = (c: Case): string => [show(c.record), '', 'QUESTIONS',
  ...QUESTIONS.map(q => `${q}: ${questions[q].ask} (${questions[q].answers.join(' / ')})`), '', 'Answer in JSON, on one line without spaces or line breaks between the fields.'].join('\n');

/** The shape the answer is held to while it is generated. It fixes the form, not the content: any value and any words fit. */
export function shape(c: Case) {
  const text = { type: 'string' }, object = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties) });
  const cell = object({ test: { enum: TESTS }, eye: { enum: EYES }, visit: { enum: c.record.visits }, value: { type: 'number' } });
  const line = object({ line: { enum: c.record.note.map(n => n.id) }, quote: text });
  return object(Object.fromEntries(QUESTIONS.map(q => [q, object({
    sources: { type: 'array', items: ON_NOTE.includes(q) ? line : cell, minItems: 1, maxItems: 6 }, finding: { type: 'string', maxLength: 240 }, answer: { enum: questions[q].answers } })])));
}

type RawSource = { test: Test; eye: Eye; visit: string; value: number } | { line: string; quote: string };
export type Raw = Partial<Record<Question, { sources: RawSource[]; finding: string; answer: string }>>;

/** A model's answers as the engine's findings. An answer that cannot be read is left out and counted as not given. */
export function findingsOf(raw: Raw, model: string, c: Case): Finding[] {
  return QUESTIONS.flatMap((q): Finding[] => {
    const a = raw[q];
    if (!a || !(questions[q].answers as readonly string[]).includes(a.answer) || !Array.isArray(a.sources) || typeof a.finding !== 'string') return [];
    const sources = a.sources.flatMap((s): Source[] => {
      if ('line' in s) return [{ kind: 'note', id: s.line, quote: { en: s.quote, tr: s.quote } }];
      const visit = c.record.visits.indexOf(s.visit);
      return visit < 0 || !TESTS.includes(s.test) || !EYES.includes(s.eye) ? [] : [{ kind: 'cell', test: s.test, eye: s.eye, visit, value: s.value }];
    });
    return [{ model: model as Finding['model'], topic: q, position: a.answer, text: { en: a.finding, tr: a.finding }, sources }];
  });
}

/** Does the answer follow from the cells the finding names? Worked out by code from those cells alone. A finding that does
 *  not name every cell its answer needs does not follow. Nothing can be worked out from words, so note questions pass. */
export function follows(f: Finding): boolean {
  const q = f.topic as Question;
  if (ON_NOTE.includes(q)) return true;
  const value = (test: Test, eye: Eye, visit: number) => f.sources.flatMap(s => (s.kind === 'cell' && s.test === test && s.eye === eye && s.visit === visit ? [s.value] : []))[0];
  const change = (test: Test, eye: Eye, from: number) => { const a = value(test, eye, from), b = value(test, eye, 2); return a === undefined || b === undefined ? undefined : Math.round(10 * (b - a)); };
  if (q === 'pressure_right' || q === 'pressure_left') {
    const d = change('pressure', q === 'pressure_right' ? 'right' : 'left', 1);
    return d !== undefined && f.position === (d > 0 ? 'higher' : d < 0 ? 'lower' : 'same');
  }
  const test = q as 'fibres' | 'field' | 'signal', right = change(test, 'right', test === 'signal' ? 1 : 0), left = change(test, 'left', test === 'signal' ? 1 : 0);
  if (right === undefined || left === undefined) return false;
  if (test === 'signal') return f.position === (right < 0 ? (left < 0 ? 'both' : 'right') : left < 0 ? 'left' : 'neither');
  return f.position === (right < left ? 'right' : left < right ? 'left' : 'equal');
}
