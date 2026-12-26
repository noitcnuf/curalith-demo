import { outcomes, readings } from './readings.ts';
import { record } from './record.ts';
import type { Decisions, Eye, Finding, Group, Language, Line, PatientRecord, Problem, Section, Source, Test, Text } from './types.ts';

export const LANGUAGES: Language[] = ['tr', 'en'];

/** Every number a sentence states, in either language's notation: 4,4 and 4.4, with a minus sign or without. */
export const numbersIn = (sentence: string): number[] =>
  [...sentence.matchAll(/[−-]?\d+(?:[.,]\d+)?/g)].map(m => Number(m[0].replace('−', '-').replace(',', '.')));

export type Rule = (finding: Finding, record: PatientRecord) => Problem[];

/** What a finding must pass before anyone reads it. Each rule asks the record, never another model. */
export const rules: Record<Problem['rule'], Rule> = {
  has_source: f => (f.sources.length ? [] : [{ rule: 'has_source' }]),

  quote_in_note: (f, r) => f.sources.flatMap((s): Problem[] => {
    if (s.kind !== 'note') return [];
    const sentence = r.note.find(n => n.id === s.id)?.text;
    return sentence && LANGUAGES.every(l => s.quote[l] && sentence[l].includes(s.quote[l])) ? [] : [{ rule: 'quote_in_note', id: s.id }];
  }),

  value_in_cell: (f, r) => f.sources.flatMap((s): Problem[] => {
    if (s.kind !== 'cell') return [];
    const recorded = r.measurements[s.test][s.eye][s.visit]!;
    if (recorded === s.value) return [];
    const foundAt = (['right', 'left'] as Eye[]).flatMap(eye =>
      r.measurements[s.test][eye].flatMap((v, visit) => (v === s.value ? [{ eye, visit }] : [])));
    return [{ rule: 'value_in_cell', claimed: s.value, recorded, test: s.test, eye: s.eye, visit: s.visit, foundAt }];
  }),

  region_on_image: (f, r) => f.sources.flatMap((s): Problem[] =>
    (s.kind === 'image' && !r.regions[s.image][s.eye].includes(s.region) ? [{ rule: 'region_on_image' }] : [])),

  no_loose_number: f => {
    const known = f.sources.flatMap(s => (s.kind === 'cell' ? [s.value] : []));
    const loose = new Set(LANGUAGES.flatMap(l => numbersIn(f.text[l])).filter(n => !known.includes(n)));
    return [...loose].map(number => ({ rule: 'no_loose_number', number }));
  },
};

export const problemsOf = (f: Finding, r: PatientRecord = record, using = rules): Problem[] =>
  Object.values(using).flatMap(rule => rule(f, r));

/** The findings the record bears out, by topic, and the ones it does not. A finding that fails is out before the models
 *  are compared, so two models with the same mistake do not outvote the one that read the record. */
export function compare(findings: Finding[] = readings, r: PatientRecord = record, using = rules) {
  const refused: { finding: Finding; problems: Problem[] }[] = [];
  const byTopic = new Map<string, Finding[]>();
  for (const f of findings) {
    const problems = problemsOf(f, r, using);
    if (problems.length) refused.push({ finding: f, problems });
    else byTopic.set(f.topic, [...(byTopic.get(f.topic) ?? []), f]);
  }
  const groups = [...byTopic].map(([topic, list]): Group => ({
    topic, findings: list,
    state: new Set(list.map(f => f.position)).size > 1 ? 'differ' : new Set(list.map(f => f.model)).size > 1 ? 'agree' : 'single',
  }));
  return { groups, refused };
}

/** Change of one measurement in one eye. Plain arithmetic on the record: no model supplies these numbers. */
export function change(test: Test, eye: Eye, r: PatientRecord = record) {
  const values = r.measurements[test][eye], years = r.visits.map(d => (Date.parse(d) - Date.parse(r.visits[0]!)) / (365.25 * 864e5));
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  const t = mean(years), v = mean(values);
  const perYear = years.reduce((sum, x, i) => sum + (x - t) * (values[i]! - v), 0) / years.reduce((sum, x) => sum + (x - t) ** 2, 0);
  const tidy = (n: number) => Math.round(n * 10) / 10 + 0;
  return { first: values[0]!, last: values.at(-1)!, since_first: tidy(values.at(-1)! - values[0]!), since_previous: tidy(values.at(-1)! - values.at(-2)!), per_year: tidy(perYear) };
}

export const say = (n: number, language: Language, decimals = 0): string =>
  n.toLocaleString(language === 'tr' ? 'tr-TR' : 'en-GB', { minimumFractionDigits: decimals, maximumFractionDigits: 1 }).replace('-', '−');

const cells = (test: Test, eye: Eye, visits: number[]): Source[] =>
  visits.map(visit => ({ kind: 'cell', test, eye, visit, value: record.measurements[test][eye][visit]! }));
const both = (make: (l: Language) => string): Text => ({ tr: make('tr'), en: make('en') });

const isSettled = (topic: string, decisions: Decisions): boolean => {
  const d = decisions[topic];
  return d !== undefined && ('own' in d ? d.own.trim() !== '' : d.position in (outcomes[topic] ?? {}));
};

/** The questions the models disagree on and the physician has not settled. */
export const openQuestions = (decisions: Decisions, groups: Group[] = compare().groups): string[] =>
  groups.filter(g => g.state === 'differ' && !isSettled(g.topic, decisions)).map(g => g.topic);

/** The draft: measurements and calculations, what the models agree on, what the physician decided, what nobody knows. */
export function draft(decisions: Decisions, removed: ReadonlySet<string> = new Set()): Section[] {
  const { groups } = compare();
  const pressure = change('pressure', 'left'), fibres = change('fibres', 'left'), field = change('field', 'left');
  const measured: Line[] = [
    { id: 'm-pressure', from: 'calculation', sources: cells('pressure', 'left', [1, 2]), text: both(l => l === 'tr'
      ? `Sol göz içi basıncı (GİB) ${pressure.last} mmHg, önceki muayeneye göre ${pressure.since_previous} mmHg yüksek.`
      : `Left intraocular pressure (IOP) is ${pressure.last} mmHg, ${pressure.since_previous} mmHg above the previous visit.`) },
    { id: 'm-fibres', from: 'calculation', sources: cells('fibres', 'left', [0, 1, 2]), text: both(l => l === 'tr'
      ? `Sol retina sinir lifi tabakası (RNFL) ilk muayeneye göre ${-fibres.since_first} µm incelmiş, yılda yaklaşık ${say(-fibres.per_year, l)} µm.`
      : `The left retinal nerve fibre layer (RNFL) has thinned by ${-fibres.since_first} µm since the first visit, about ${say(-fibres.per_year, l)} µm a year.`) },
    { id: 'm-field', from: 'calculation', sources: cells('field', 'left', [0, 1, 2]), text: both(l => l === 'tr'
      ? `Sol görme alanı ortalama sapması (MD) ilk muayeneye göre ${say(-field.since_first, l)} dB düşmüş.`
      : `Mean deviation (MD) of the left visual field has fallen by ${say(-field.since_first, l)} dB since the first visit.`) },
  ];
  const assessment: Line[] = [], tests: Line[] = [];
  for (const g of groups) {
    if (['pressure', 'fibres'].includes(g.topic) && g.state !== 'differ') continue;      // the calculation above says it already
    const sources = g.findings.flatMap(f => f.sources);
    if (g.state !== 'differ') {
      assessment.push({ id: `a-${g.topic}`, from: 'models', models: g.findings.map(f => f.model), text: g.findings[0]!.text, sources: g.findings[0]!.sources });
      continue;
    }
    const d = decisions[g.topic];
    if (!isSettled(g.topic, decisions) || !d) continue;
    if ('own' in d) { assessment.push({ id: `a-${g.topic}`, from: 'physician', text: both(() => d.own.trim()), sources }); continue; }
    const outcome = outcomes[g.topic]![d.position]!;
    assessment.push({ id: `a-${g.topic}`, from: 'physician', text: outcome.line, sources, models: g.findings.filter(f => f.position === d.position).map(f => f.model) });
    if (outcome.test) tests.push({ id: `t-${g.topic}`, from: 'physician', text: outcome.test, sources });
    if (g.topic === 'haemorrhage' && d.position === 'present') assessment.push({
      id: 'l-haemorrhage', from: 'literature', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8714862/', sources: [],
      text: { tr: 'Optik disk hemorajisi, glokom progresyonu için bilinen bir risk faktörüdür.', en: 'Optic disc haemorrhage is a known risk factor for glaucoma progression.' } });
  }
  assessment.push({ id: 'l-fibres', from: 'literature', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7375168/', sources: [],
    text: { tr: 'İki ölçüm arasında 5 µm veya üzeri incelme, tek başına progresyon göstergesi değildir.', en: 'Thinning of 5 µm or more between two measurements is not in itself evidence of progression.' } });
  if (groups.some(g => g.topic === 'signal')) tests.push({ id: 't-signal', from: 'models', models: ['B'], sources: cells('signal', 'left', [1, 2]),
    text: { tr: 'Sol OCT çekiminin daha yüksek sinyal gücüyle tekrarı', en: 'Repeat the left OCT scan with higher signal strength' } });
  const unknown: Line[] = [
    { id: 'u-family', from: 'record', text: { tr: 'Ailede glokom öyküsü', en: 'Family history of glaucoma' }, sources: [{ kind: 'note', id: 'n4', quote: record.note[3]!.text }] },
    { id: 'u-medicine', from: 'record', text: { tr: 'Antihipertansif ilacın adı', en: 'Name of the antihypertensive drug' }, sources: [{ kind: 'note', id: 'n5', quote: record.note[4]!.text }] },
  ];
  return ([{ id: 'measured', lines: measured }, { id: 'assessment', lines: assessment }, { id: 'tests', lines: tests }, { id: 'unknown', lines: unknown }] as Section[])
    .map(s => ({ ...s, lines: s.lines.filter(x => !removed.has(x.id)) }));
}

/** The signed report. While a disagreement is open there is nothing to sign: it is neither averaged nor put to a vote. */
export function sign(decisions: Decisions, removed: ReadonlySet<string> = new Set()) {
  const open = openQuestions(decisions);
  if (open.length) throw new Error(`open: ${open.join(', ')}`);
  return { sections: draft(decisions, removed), decisions: structuredClone(decisions), removed: [...removed] };
}
