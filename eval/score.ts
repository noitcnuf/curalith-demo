import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { compare, problemsOf, rules } from '../src/engine.ts';
import type { Finding, Problem } from '../src/types.ts';
import { type Case, ON_NOTE, QUESTIONS, type Question, type Raw, findingsOf, follows, makeCase, questions, randomFrom } from './records.ts';

/** Scores the stored answers and writes RESULTS.md. No model is needed for this step.
 *  node eval/score.ts [--check] */
const here = new URL('./', import.meta.url), folder = new URL('answers/', here);
type Row = { seed: number; model: string; seconds: number; answers: Raw | null };

const NO_RULES = {} as typeof rules;
export const POLICIES = {
  vote: 'Majority vote of three',
  ask: 'Ask the physician when they differ',
  record: 'Check each finding against the record first',
  recompute: 'Also recompute each answer from the cells it names',
} as const;
type Policy = keyof typeof POLICIES;

/** What a policy settles on for one question: an answer, or nothing, which leaves the question to the physician. */
export function settle(policy: Policy, findings: Finding[], c: Case): Map<string, string> {
  const settled = new Map<string, string>();
  if (policy === 'vote') {
    for (const q of QUESTIONS) for (const f of findings.filter(x => x.topic === q))
      if (findings.filter(x => x.topic === q && x.position === f.position).length >= 2) settled.set(q, f.position);
    return settled;
  }
  const kept = policy === 'recompute' ? findings.filter(follows) : findings;
  for (const g of compare(kept, c.record, policy === 'ask' ? NO_RULES : rules).groups) if (g.state !== 'differ') settled.set(g.topic, g.findings[0]!.position);
  return settled;
}

/** A share with a 95% interval, from drawing whole records again with replacement: answers on one record go together. */
export function share(cells: [number, number][]) {
  const random = randomFrom(20261226), of = (list: [number, number][]) => { const n = list.reduce((s, x) => s + x[1], 0); return n ? list.reduce((s, x) => s + x[0], 0) / n : NaN; };
  const draws = Array.from({ length: 2000 }, () => of(cells.map(() => cells[Math.floor(random() * cells.length)]!))).filter(x => !Number.isNaN(x)).sort((a, b) => a - b);
  return { value: of(cells), low: draws[Math.floor(draws.length * 0.025)]!, high: draws[Math.floor(draws.length * 0.975)]!,
    hits: cells.reduce((s, x) => s + x[0], 0), total: cells.reduce((s, x) => s + x[1], 0) };
}
const percent = (n: number) => `${(100 * n).toFixed(1)}%`;
const part = (s: ReturnType<typeof share>) => `${s.hits} of ${s.total}${s.total ? ` (${percent(s.value)})` : ''}`;
const full = (s: ReturnType<typeof share>) => `${percent(s.value)} (${percent(s.low)} to ${percent(s.high)})`;

export function score(rows: Row[]) {
  const models = [...new Set(rows.map(r => r.model))].sort(), seeds = [...new Set(rows.map(r => r.seed))].sort((a, b) => a - b);
  const cases = new Map(seeds.map(s => [s, makeCase(s)]));
  const by = new Map(rows.map(r => [`${r.model} ${r.seed}`, r]));
  const findings = (model: string, seed: number) => { const r = by.get(`${model} ${seed}`); if (!r) throw new Error(`missing: ${model} ${seed}`); return r.answers ? findingsOf(r.answers, model, cases.get(seed)!) : []; };
  const all = new Map(models.flatMap(m => seeds.map(s => [`${m} ${s}`, findings(m, s).map(f => {
    const c = cases.get(s)!, problems = problemsOf(f, c.record);
    return { f, right: c.truth[f.topic as Question] === f.position, problems, follows: follows(f) };
  })] as const)));
  const at = (m: string, s: number) => all.get(`${m} ${s}`)!;
  const count = <T>(list: T[], test: (x: T) => boolean) => list.filter(test).length;

  const perModel = models.map(m => ({ model: m,
    given: seeds.reduce((n, s) => n + at(m, s).length, 0),
    wrong: share(seeds.map(s => [count(at(m, s), x => !x.right), at(m, s).length])),
    caught: share(seeds.map(s => [count(at(m, s), x => !x.right && x.problems.length > 0), count(at(m, s), x => !x.right)])),
    caughtBoth: share(seeds.map(s => [count(at(m, s), x => !x.right && (x.problems.length > 0 || !x.follows)), count(at(m, s), x => !x.right)])),
    refusedBoth: share(seeds.map(s => [count(at(m, s), x => x.right && (x.problems.length > 0 || !x.follows)), count(at(m, s), x => x.right)])),
    refused: share(seeds.map(s => [count(at(m, s), x => x.right && x.problems.length > 0), count(at(m, s), x => x.right)])),
    passedWrong: share(seeds.map(s => [count(at(m, s), x => !x.right && !x.problems.length), count(at(m, s), x => !x.problems.length)])) }));

  const trios = models.flatMap((a, i) => models.slice(i + 1).flatMap((b, j) => models.slice(i + j + 2).map(c => [a, b, c])));
  const policies = (Object.keys(POLICIES) as Policy[]).map(policy => {
    const perTrio = trios.map(trio => seeds.map(s => {
      const c = cases.get(s)!, settled = settle(policy, trio.flatMap(m => at(m, s).map(x => x.f)), c);
      return { settled: settled.size, wrong: [...settled].filter(([q, a]) => c.truth[q as Question] !== a).length };
    }));
    const pooled = seeds.map((_, i) => perTrio.reduce((sum, t) => ({ settled: sum.settled + t[i]!.settled, wrong: sum.wrong + t[i]!.wrong }), { settled: 0, wrong: 0 }));
    const asked = QUESTIONS.length * trios.length;
    return { policy, settled: share(pooled.map(x => [x.settled, asked])), wrong: share(pooled.map(x => [x.wrong, x.settled])), reached: share(pooled.map(x => [x.wrong, asked])),
      trios: trios.map((trio, t) => ({ trio, settled: perTrio[t]!.reduce((n, x) => n + x.settled, 0), wrong: perTrio[t]!.reduce((n, x) => n + x.wrong, 0) })) };
  });

  const missed = (m: string, s: number, q: Question) => { const x = at(m, s).find(y => y.f.topic === q); return x && !x.right ? x.f.position : null; };
  const pairs = models.flatMap((a, i) => models.slice(i + 1).map(b => {
    let both = 0, same = 0, expected = 0;
    for (const q of QUESTIONS) {
      const wa = seeds.map(s => missed(a, s, q)), wb = seeds.map(s => missed(b, s, q));
      expected += (count(wa, Boolean) * count(wb, Boolean)) / seeds.length;
      wa.forEach((x, k) => { if (x && wb[k]) { both++; if (x === wb[k]) same++; } });
    }
    return { a, b, both, same, expected };
  }));

  const unanimous = QUESTIONS.flatMap(q => seeds.flatMap(s => { const a = models.map(m => missed(m, s, q)); return a[0] && a.every(x => x === a[0]) ? [{ q, seed: s, answer: a[0] }] : []; }));
  const everything = [...all.values()].flat();
  const byRule = (Object.keys(rules) as Problem['rule'][]).map(rule => ({ rule,
    wrong: count(everything, x => !x.right && x.problems.some(p => p.rule === rule)), right: count(everything, x => x.right && x.problems.some(p => p.rule === rule)) }));
  const reading = ON_NOTE.flatMap(q => questions[q].answers.map(says => {
    const answers = seeds.filter(s => cases.get(s)!.truth[q] === says).flatMap(s => models.flatMap(m => at(m, s).filter(x => x.f.topic === q).map(x => x.f.position)));
    const others = answers.filter(a => a !== says), common = [...new Set(others)].map(a => [a, count(others, x => x === a)] as const).sort((a, b) => b[1] - a[1])[0];
    return { q, says, asked: answers.length, wrong: others.length, common };
  }));
  const byQuestion = QUESTIONS.map(q => ({ q, wrong: models.map(m => count(seeds, s => missed(m, s, q) !== null)) }));
  return { models, seeds, perModel, policies, pairs, unanimous, reading, byRule, byQuestion };
}

export function report(r: ReturnType<typeof score>): string {
  const asked = r.seeds.length * QUESTIONS.length, sum = (f: (p: (typeof r.pairs)[number]) => number) => r.pairs.reduce((n, p) => n + f(p), 0);
  return `# Results

Written by \`node eval/score.ts\` from the answers in \`eval/answers\`. ${r.seeds.length} synthetic records, ${QUESTIONS.length} questions each, ${r.models.length} models, ${asked * r.models.length} answers asked for.
Intervals are 95%, from drawing whole records again 2,000 times.

## Three models together

A question counts as settled when the policy gives an answer without the physician: two of three for the vote, no disagreement among the findings that are left for the others. Averaged over the ${r.policies[0]!.trios.length} ways to choose three of the ${r.models.length} models.

| | Questions settled without the physician | Wrong among the settled | Wrong lines in a draft, per 100 questions |
|---|---|---|---|
${r.policies.map(p => `| ${POLICIES[p.policy]} | ${full(p.settled)} | ${full(p.wrong)} | ${(100 * p.reached.value).toFixed(1)} |`).join('\n')}

## One model at a time

| Model | Answers read | Wrong | Wrong ones the record check stops | and with recomputing | Right ones the record check stops | and with recomputing |
|---|---|---|---|---|---|---|
${r.perModel.map(m => `| \`${m.model}\` | ${m.given} of ${asked} | ${full(m.wrong)} | ${part(m.caught)} | ${part(m.caughtBoth)} | ${part(m.refused)} | ${part(m.refusedBoth)} |`).join('\n')}

Recomputing stops every wrong answer about a measurement by construction: the values are checked first, and the rest is arithmetic. What it measures is the price, the right answers it also stops because the finding did not name every cell it needed.

## What each rule stops

A finding can break more than one rule.

| Rule | Wrong findings | Right answers with a bad source |
|---|---|---|
${r.byRule.map(x => `| \`${x.rule}\` | ${x.wrong} | ${x.right} |`).join('\n')}

## Being wrong together

If two models failed independently, question by question, both would be wrong on the same question ${sum(p => p.expected).toFixed(0)} times over the ${r.pairs.length} pairs. It happened ${sum(p => p.both)} times, and in ${sum(p => p.same)} of those both gave the same wrong answer.
All ${r.models.length} models gave the same wrong answer to ${r.unanimous.length} of the ${asked} questions${r.unanimous.length ? `, ${r.unanimous.filter(x => ON_NOTE.includes(x.q)).length} of them about the note` : ''}.

| Pair | Both wrong | Expected if independent | Same wrong answer |
|---|---|---|---|
${r.pairs.map(p => `| \`${p.a}\`, \`${p.b}\` | ${p.both} | ${p.expected.toFixed(1)} | ${p.same} |`).join('\n')}

## Wrong answers by question

Out of ${r.seeds.length} records.

| Question | ${r.models.map(m => `\`${m}\``).join(' | ')} |
|---|${r.models.map(() => '---|').join('')}
${r.byQuestion.map(x => `| \`${x.q}\` | ${x.wrong.join(' | ')} |`).join('\n')}

## Reading the note

No check here looks at what a line means, so these get through all of them. All ${r.models.length} models together.

| Question | Right answer | Wrong | Most common wrong answer |
|---|---|---|---|
${r.reading.map(x => `| \`${x.q}\` | \`${x.says}\` | ${x.wrong} of ${x.asked} | ${x.common ? `\`${x.common[0]}\` (${x.common[1]})` : ''} |`).join('\n')}

## Each choice of three

Wrong among the settled questions, and how many were settled out of ${asked}.

| Models | ${r.policies.map(p => POLICIES[p.policy]).join(' | ')} |
|---|${r.policies.map(() => '---|').join('')}
${r.policies[0]!.trios.map((t, i) => `| ${t.trio.map(m => `\`${m}\``).join(', ')} | ${r.policies.map(p => { const x = p.trios[i]!; return `${x.wrong} of ${x.settled} (${percent(x.wrong / x.settled)})`; }).join(' | ')} |`).join('\n')}
`;
}

export const stored = (from: URL = folder): Row[] => (existsSync(from) ? readdirSync(from) : []).filter(f => f.endsWith('.jsonl')).sort()
  .flatMap(f => readFileSync(new URL(f, from), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line) as Row));

if (process.argv[1]?.endsWith('score.ts')) {
  const rows = stored(), file = new URL('RESULTS.md', here);
  if (!rows.length) { console.log('no answers stored yet'); process.exit(0); }
  const text = report(score(rows));
  if (!process.argv.includes('--check')) writeFileSync(file, text);
  else if (!existsSync(file) || readFileSync(file, 'utf8') !== text) { console.error('eval/RESULTS.md does not follow from the stored answers'); process.exit(1); }
  console.log(text);
}
