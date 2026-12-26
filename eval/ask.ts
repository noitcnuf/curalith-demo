import { appendFileSync, mkdirSync } from 'node:fs';
import { instructions, makeCase, prompt, shape } from './records.ts';

/** Puts the records to one model on a local Ollama and writes its answers, one line per record.
 *  node eval/ask.ts MODEL FIRST_SEED COUNT OUT */
const [model, first, count, out] = process.argv.slice(2) as [string, string, string, string];
mkdirSync(out.replace(/[^/]*$/, '') || '.', { recursive: true });
for (let seed = Number(first); seed < Number(first) + Number(count); seed++) {
  const c = makeCase(seed), started = Date.now();
  const response = await fetch('http://127.0.0.1:11434/api/chat', { method: 'POST', signal: AbortSignal.timeout(30 * 60_000), body: JSON.stringify({
    model, stream: true, think: false, format: shape(c), keep_alive: '1h', options: { temperature: 0, seed: 1, num_ctx: 6144, num_predict: 3000 },
    messages: [{ role: 'system', content: instructions }, { role: 'user', content: prompt(c) }] }) });
  if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
  let text = '', last: Record<string, unknown> = {}, rest = '';
  const decoder = new TextDecoder();
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {                             // streamed, so a slow answer does not hit a timeout
    const lines = (rest + decoder.decode(chunk, { stream: true })).split('\n');
    rest = lines.pop()!;
    for (const line of lines.filter(Boolean)) { last = JSON.parse(line); text += (last.message as { content?: string })?.content ?? ''; }
  }
  let answers: unknown = null;
  try { answers = JSON.parse(text); } catch { /* scored as not answered; the text is kept */ }
  appendFileSync(out, JSON.stringify({ seed, model, seconds: Math.round((Date.now() - started) / 1000), tokens: last.eval_count, answers, ...(answers ? {} : { text }) }) + '\n');
  console.log(model, seed, answers ? 'ok' : 'UNREADABLE', `${Math.round((Date.now() - started) / 1000)} s`, `${last.eval_count} tokens`);
}
