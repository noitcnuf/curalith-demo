import { compare, draft, openQuestions, say, sign } from './engine.ts';
import { outcomes, topics } from './readings.ts';
import { fieldPoints, record } from './record.ts';
import type { Decision, Decisions, Eye, Finding, Group, Language, Line, Problem, Section, Source, Test, Text } from './types.ts';

const T = {
  tr: {
    title: 'Curalith demo: modellerin çeliştiği yerde hekim karar verir',
    h1: 'Modellerin çeliştiği yerde hekim karar verir',
    lead: (refused: number, open: number) => `Örnek bir glokom vakasını üç model birbirinden bağımsız değerlendirdi. Kayıtla uyuşmayan ${refused} bulgu elendi. Modellerin farklı sonuca vardığı ${open} soruda karar sizin.`,
    chart: 'Hasta kaydı', note: 'Not', cells: 'Ölçümler', images: 'Görüntüler', right: 'Sağ', left: 'Sol', eye: { right: 'sağ göz', left: 'sol göz' },
    disc: 'Fundus', field: 'Görme alanı, son test', drawn: 'Şematik çizimdir, klinik görüntü değildir.', close: 'Kapat', openChart: 'Hasta kaydını aç',
    decide: 'Hekim kararı bekleyen sorular', holds: (m: string) => `Model ${m}`, own: 'Kendi değerlendirmemi yazacağım', ownLabel: 'Değerlendirmeniz',
    out: 'Kayıtla doğrulanmayan bulgular', outLead: 'Bu bulgular, modeller karşılaştırılmadan önce elendi. İki model göz içi basıncında aynı hatayı yaptı; çoğunluk oyu esas alınsaydı hatalı değer kabul edilirdi.',
    draft: 'Rapor taslağı', draftLead: 'Kararlarınıza göre güncellenir. Hesaplamaları modeller değil, ayrı bir yazılım modülü yapar. Tedavi önerisi içermez.',
    sections: { measured: 'Ölçümler ve hesaplar', assessment: 'Değerlendirme', tests: 'Tekrarlanması önerilen tetkikler', unknown: 'Kayıtta bulunmayan bilgiler' },
    from: { calculation: 'hesap', models: 'model', physician: 'hekim kararı', literature: 'literatür', record: 'kayıt' },
    waiting: (n: number) => `${n} soru karar bekliyor`, remove: 'Çıkar', restore: 'Geri al', removed: 'Rapordan çıkarıldı',
    sign: 'Raporu onayla', cannot: 'Karar bekleyen soru varken rapor onaylanamaz.', signed: 'Rapor onaylandı', reopen: 'Yeniden aç',
    log: 'Hekim kararları', see: { note: 'Notu göster', cell: 'Ölçümü göster', image: 'Görüntüyü göster' }, paper: 'Yayını aç',
    foot: 'Örnek vakadır, gerçek hasta verisi içermez. Tıbbi cihaz değildir ve hasta bakımında kullanılamaz; tıbbi içeriği bir hekim tarafından incelenmemiştir. Model bulguları Claude ile hazırlanmıştır, sayfada canlı bir model çalışmaz. Bu sayfa Curalith’in kodu değil, çalışma ilkesini gösteren küçük bir örnektir.',
    measured: 'Bu yaklaşımı beş açık modelle ölçtüm. Üç modelin çoğunluk oyunda hata oranı %13. Değerler kayıtla karşılaştırılıp sonuçlar yazılımla yeniden hesaplandığında oran %2,5’e iniyor, soruların %13’ü hekime yönlendiriliyor.', measurement: 'Ölçümü aç',
    code: 'Kod ve testler', who: 'Neşet Özeren, LinkedIn', product: 'curalith.com',
  },
  en: {
    title: 'Curalith demo: where the models disagree, the physician decides',
    h1: 'Where the models disagree, the physician decides',
    lead: (refused: number, open: number) => `Three models independently reviewed a sample glaucoma case. ${refused} findings that the record does not support were removed. On ${open} questions the models disagree, and the decision is yours.`,
    chart: 'Patient record', note: 'Note', cells: 'Measurements', images: 'Images', right: 'Right', left: 'Left', eye: { right: 'right eye', left: 'left eye' },
    disc: 'Fundus', field: 'Visual field, latest test', drawn: 'Schematic drawing, not a clinical image.', close: 'Close', openChart: 'Open the patient record',
    decide: 'Questions awaiting a physician’s decision', holds: (m: string) => `Model ${m}`, own: 'I will write my own assessment', ownLabel: 'Your assessment',
    out: 'Findings the record does not support', outLead: 'These were removed before the models were compared. Two models made the same error about intraocular pressure; a majority vote would have accepted it.',
    draft: 'Draft report', draftLead: 'It is updated with your decisions. Calculations are performed by separate code, not by the models. It contains no treatment recommendation.',
    sections: { measured: 'Measurements and calculations', assessment: 'Assessment', tests: 'Tests to repeat', unknown: 'Not documented in the record' },
    from: { calculation: 'calculated', models: 'model', physician: 'physician’s decision', literature: 'literature', record: 'record' },
    waiting: (n: number) => (n === 1 ? '1 question awaits a decision' : `${n} questions await a decision`), remove: 'Remove', restore: 'Put back', removed: 'Removed from the report',
    sign: 'Sign the report', cannot: 'The report cannot be signed while a question is open.', signed: 'The report is signed', reopen: 'Reopen',
    log: 'Physician’s decisions', see: { note: 'Show the note', cell: 'Show the measurement', image: 'Show the image' }, paper: 'Open the paper',
    foot: 'Sample case; contains no real patient data. This is not a medical device and must not be used in patient care; its medical content has not been reviewed by a physician. The model findings were written with Claude and no model runs on this page. It is not Curalith’s code but a small example of how it works.',
    measured: 'I measured this approach with five open models. A majority vote of three had an error rate of 13%. Checking the values against the record and recomputing the answers in code reduced it to 2.5%, with 13% of the questions referred to the physician.', measurement: 'Open the measurement',
    code: 'Code and tests', who: 'Neşet Özeren on LinkedIn', product: 'curalith.com',
  },
};
const TESTS: Record<Test, { name: Text; unit: string }> = {
  pressure: { name: { tr: 'Göz içi basıncı', en: 'Intraocular pressure' }, unit: 'mmHg' },
  fibres: { name: { tr: 'RNFL kalınlığı', en: 'RNFL thickness' }, unit: 'µm' },
  field: { name: { tr: 'Görme alanı, ortalama sapma', en: 'Visual field, mean deviation' }, unit: 'dB' },
  signal: { name: { tr: 'OCT sinyal gücü', en: 'OCT signal strength' }, unit: '/ 10' },
  acuity: { name: { tr: 'Görme keskinliği', en: 'Visual acuity' }, unit: '' },
};
const EYES: Eye[] = ['right', 'left'];

const { groups, refused } = compare();
const questions = groups.filter(g => g.state === 'differ');
const state = {
  language: ((navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en') as Language,
  decisions: {} as Decisions, removed: new Set<string>(), signed: false, sources: [] as Source[], tab: 'image' as 'note' | 'cell' | 'image', chartOpen: false,
};
try { const saved = localStorage.getItem('curalith-demo-language'); if (saved === 'tr' || saved === 'en') state.language = saved; } catch { /* only a convenience */ }
const asked = new URLSearchParams(location.search).get('lang'); if (asked === 'tr' || asked === 'en') state.language = asked;
const t = () => T[state.language];

type Child = Node | string | null | undefined | false;
type Set_ = Record<string, unknown>;
const make = (space: string | null) => (tag: string, set: Set_ = {}, ...children: (Child | Child[])[]): HTMLElement => {
  const node = (space ? document.createElementNS(space, tag) : document.createElement(tag)) as HTMLElement;
  for (const [k, v] of Object.entries(set)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v as EventListener);
    else if (k.startsWith('aria-') || (v !== false && v != null && v !== true)) node.setAttribute(k, String(v));
    else if (v === true) node.setAttribute(k, '');
  }
  node.append(...children.flat().filter((c): c is Node | string => c !== null && c !== undefined && c !== false));
  return node;
};
const el = make(null), svg = make('http://www.w3.org/2000/svg');
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(state.language === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const month = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(state.language === 'tr' ? 'tr-TR' : 'en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const show = (n: number, test: Test) => say(n, state.language, test === 'acuity' || test === 'field' ? 1 : 0);

/* --- the record ------------------------------------------------------------------------------------------------------ */
const pointed = (test: (s: Source) => boolean) => state.sources.some(test);

function noteView(): HTMLElement {
  return el('div', {}, record.note.map(({ id, text }) => {
    const source = state.sources.find(s => s.kind === 'note' && s.id === id), sentence = text[state.language];
    const quote = source?.kind === 'note' ? source.quote[state.language] : '', at = quote ? sentence.indexOf(quote) : -1;
    if (at < 0) return el('p', { class: source ? 'near' : false }, sentence);          // the quote is not there: the sentence it was said to be in
    return el('p', {}, sentence.slice(0, at), el('mark', {}, quote), sentence.slice(at + quote.length));
  }));
}
function cellView(): HTMLElement {
  return el('div', { class: 'scroll' }, el('table', {},
    el('thead', {}, el('tr', {}, el('th', { scope: 'col' }), record.visits.map(v => el('th', { scope: 'col', class: 'n' }, month(v))))),
    el('tbody', {}, (Object.keys(TESTS) as Test[]).flatMap(test => [
      el('tr', { class: 'test' }, el('th', { colspan: 4, scope: 'colgroup' }, `${TESTS[test].name[state.language]}${TESTS[test].unit ? `, ${TESTS[test].unit}` : ''}`)),
      ...EYES.map(eye => el('tr', {}, el('th', { scope: 'row' }, t()[eye]), record.measurements[test][eye].map((value, visit) => {
        const on = pointed(s => s.kind === 'cell' && s.test === test && s.eye === eye && s.visit === visit);
        return el('td', { class: 'n' }, on ? el('mark', {}, show(value, test)) : show(value, test));
      }))),
    ]))));
}
/** The back of an eye, drawn: the disc lies towards the nose, so the left eye mirrors the right. */
function discView(eye: Eye): HTMLElement {
  const m = eye === 'left' ? 1 : -1, x = (n: number) => 100 + m * (n - 100);         // drawn for the left eye: the disc at the left
  const vessel = (d: [number, number][], w: number, colour: string) => svg('path', { d: `M${d.map(([a, b]) => `${x(a).toFixed(1)} ${b}`).join(' L')}`, fill: 'none', stroke: colour, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const curve = (from: [number, number], bend: [number, number], to: [number, number]): [number, number][] =>
    Array.from({ length: 19 }, (_, i) => { const k = i / 18, q = 1 - k; return [q * q * from[0] + 2 * q * k * bend[0] + k * k * to[0], +(q * q * from[1] + 2 * q * k * bend[1] + k * k * to[1]).toFixed(1)]; });
  const vein = '#7c1d1a', artery = '#b23a2a';
  const on = pointed(s => s.kind === 'image' && s.image === 'disc' && s.eye === eye && s.region === 'margin');
  return svg('svg', { viewBox: on ? '48 84 56 56' : '0 0 200 200', role: 'img', 'aria-label': `${t().disc}, ${t().eye[eye]}` },
    svg('defs', {}, svg('radialGradient', { id: `ground-${eye}`, cx: '50%', cy: '50%', r: '55%' }, svg('stop', { offset: '0%', 'stop-color': '#d8713b' }), svg('stop', { offset: '70%', 'stop-color': '#bd5428' }), svg('stop', { offset: '100%', 'stop-color': '#7a2f16' })),
      svg('linearGradient', { id: 'thinned' }, svg('stop', { offset: '0%', 'stop-color': '#8a3617', 'stop-opacity': .6 }), svg('stop', { offset: '100%', 'stop-color': '#8a3617', 'stop-opacity': 0 })),
      svg('radialGradient', { id: `macula-${eye}` }, svg('stop', { offset: '0%', 'stop-color': '#7d2f14', 'stop-opacity': .75 }), svg('stop', { offset: '100%', 'stop-color': '#7d2f14', 'stop-opacity': 0 }))),
    svg('circle', { cx: 100, cy: 100, r: 97, fill: `url(#ground-${eye})` }),
    svg('circle', { cx: x(138), cy: 104, r: 24, fill: `url(#macula-${eye})` }),
    eye === 'left' && svg('path', { d: 'M78 112 Q104 142 150 150 L146 160 Q98 152 74 116 Z', fill: 'url(#thinned)' }),        // the thinned nerve fibres
    svg('ellipse', { cx: x(66), cy: 100, rx: 16, ry: 18, fill: '#f3c58e' }),
    svg('ellipse', { cx: x(eye === 'left' ? 67.5 : 66), cy: eye === 'left' ? 102.5 : 100, rx: eye === 'left' ? 10.5 : 7.5, ry: eye === 'left' ? 13 : 8.5, fill: '#fdebcb' }),
    vessel(curve([64, 97], [66, 40], [150, 34]), 2.6, vein), vessel(curve([66, 98], [74, 50], [160, 52]), 1.7, artery),
    vessel(curve([64, 103], [66, 162], [148, 168]), 2.6, vein), vessel(curve([66, 102], [78, 152], [162, 146]), 1.7, artery),
    vessel(curve([62, 98], [48, 74], [18, 62]), 1.6, vein), vessel(curve([62, 103], [46, 128], [20, 142]), 1.6, vein),
    vessel(curve([69, 101], [90, 112], [116, 120]), .9, artery), vessel(curve([69, 98], [92, 88], [118, 82]), .9, artery),
    eye === 'left' && svg('path', { d: 'M75.4 110.2 Q78.4 113.4 79.6 118.6 Q76.6 115.6 73.8 112 Z', fill: '#8c1f1a' }),                    // the line in question
    on && svg('circle', { cx: 76.8, cy: 114.4, r: 8, fill: 'none', stroke: '#fde68a', 'stroke-width': .7, 'stroke-dasharray': '2 1.5' }));
}
function fieldView(eye: Eye): HTMLElement {
  const on = pointed(s => s.kind === 'image' && s.image === 'field' && s.eye === eye && s.region === 'upper');
  const shade = (v: number) => { const k = Math.min(1, Math.max(0, -v / 14)); const c = Math.round(236 - 200 * k); return `rgb(${c},${c},${Math.min(255, c + 6)})`; };
  return svg('svg', { viewBox: '-33 -27 66 54', role: 'img', 'aria-label': `${t().field}, ${t().eye[eye]}` },
    fieldPoints(eye).map(p => svg('rect', { x: p.x - 2.8, y: -p.y - 2.8, width: 5.6, height: 5.6, fill: p.value === null ? '#111827' : shade(p.value) })),
    on && svg('rect', { x: -10, y: -18.4, width: 40.4, height: 18.2, fill: 'none', stroke: '#f59e0b', 'stroke-width': 1.1 }));
}
function imageView(): HTMLElement {
  const zoomed = pointed(s => s.kind === 'image' && s.image === 'disc');
  const one = (draw: (e: Eye) => HTMLElement, name: string, eyes: Eye[]) => el('div', { class: 'images' }, eyes.map(eye => el('figure', {}, draw(eye), el('figcaption', {}, `${name}, ${t().eye[eye]}`))));
  return el('div', {}, one(discView, t().disc, zoomed ? ['left'] : EYES), !zoomed && one(fieldView, t().field, EYES), el('p', { class: 'small' }, t().drawn));
}
function chart(): HTMLElement {
  const tabs = { note: t().note, cell: t().cells, image: t().images };
  return el('aside', { class: `card chart${state.chartOpen ? ' open' : ''}`, 'aria-label': t().chart },
    el('div', { class: 'row' }, el('h2', {}, t().chart), el('button', { type: 'button', class: 'link close', onclick: () => { state.chartOpen = false; render(); } }, t().close)),
    el('div', { class: 'tabs', role: 'group', 'aria-label': t().chart }, (['note', 'cell', 'image'] as const).map(k =>
      el('button', { type: 'button', 'aria-pressed': k === state.tab, onclick: () => { state.tab = k; state.sources = []; render(); } }, tabs[k]))),
    state.tab === 'note' ? noteView() : state.tab === 'cell' ? cellView() : imageView());
}

/* --- the findings ---------------------------------------------------------------------------------------------------- */
const see = (sources: Source[]) => sources.length > 0 && el('button', { type: 'button', class: 'link', 'data-see': JSON.stringify(sources), onclick: () => {
  state.sources = sources; state.tab = sources[0]!.kind; state.chartOpen = true; render();
} }, t().see[sources[0]!.kind]);
const names = (models: string[]) => (models.length === 1 ? t().holds(models[0]!) : `Model ${models.slice(0, -1).join(', ')} ${state.language === 'tr' ? 've' : 'and'} ${models.at(-1)}`);
const settle = (topic: string, d: Decision) => { state.decisions[topic] = d; state.signed = false; render(); };

function question(g: Group): HTMLElement {
  const chosen = state.decisions[g.topic], own = chosen && 'own' in chosen;
  const positions = [...new Set(g.findings.map(f => f.position))];
  return el('article', { class: `card question${openQuestions(state.decisions).includes(g.topic) ? '' : ' settled'}` },
    el('h3', {}, topics[g.topic]![state.language]),
    el('ul', { class: 'readings' }, g.findings.map(f => el('li', {}, el('b', {}, t().holds(f.model)), el('span', {}, f.text[state.language])))),
    el('p', {}, see(uniqueSources(g.findings))),
    el('div', { class: 'choices', role: 'group', 'aria-label': topics[g.topic]![state.language] },
      positions.map(p => el('button', { type: 'button', 'data-choice': `${g.topic}:${p}`, 'aria-pressed': !!chosen && 'position' in chosen && chosen.position === p, onclick: () => settle(g.topic, { position: p }) },
        outcomes[g.topic]![p]!.choice[state.language])),
      el('button', { type: 'button', 'data-choice': `${g.topic}:own`, 'aria-pressed': !!own, onclick: () => { settle(g.topic, { own: own ? chosen.own : '' }); document.getElementById(`own-${g.topic}`)?.focus(); } }, t().own)),
    own && el('label', { class: 'own' }, t().ownLabel, el('textarea', { id: `own-${g.topic}`, rows: 2, oninput: (e: Event) => {
      state.decisions[g.topic] = { own: (e.target as HTMLTextAreaElement).value }; state.signed = false; renderReport();
    } }, chosen.own)));
}
const uniqueSources = (findings: Finding[]): Source[] => [...new Map(findings.flatMap(f => f.sources).map(s => [JSON.stringify(s), s])).values()].filter((s, _, all) => s.kind === all.find(x => x.kind === 'image')?.kind || !all.some(x => x.kind === 'image'));

function explain(p: Problem): string {
  const tr = state.language === 'tr';
  if (p.rule === 'value_in_cell') {
    const title = TESTS[p.test].name[state.language], unit = TESTS[p.test].unit;
    const name = /^\p{Lu}{2}/u.test(title) ? title : title[0]!.toLocaleLowerCase(tr ? 'tr' : 'en') + title.slice(1);      // an abbreviation keeps its capitals
    const other = p.foundAt.find(f => f.eye === p.eye) ?? p.foundAt[0];
    const where = !other ? '' : other.eye !== p.eye
      ? (tr ? ` ${show(p.claimed, p.test)} değeri ${t().eye[other.eye]}e ait.` : ` The value ${show(p.claimed, p.test)} belongs to the ${t().eye[other.eye]}.`)
      : (tr ? ` ${show(p.claimed, p.test)} değeri ${day(record.visits[other.visit]!)} tarihli muayeneden.` : ` The value ${show(p.claimed, p.test)} is from the visit of ${day(record.visits[other.visit]!)}.`);
    return (tr ? `Kayıtta ${t().eye[p.eye]} için ${name} ${show(p.recorded, p.test)} ${unit}.` : `In the record, ${name} of the ${t().eye[p.eye]} is ${show(p.recorded, p.test)} ${unit}.`) + where;
  }
  if (p.rule === 'quote_in_note') return tr ? 'Notta böyle bir ifade yok. Notta aile öyküsünün bilinmediği belirtiliyor.' : 'The note does not state this. It states that the family history is unknown.';
  return p.rule;
}
const dropped = () => el('section', {}, el('h2', {}, t().out), el('p', { class: 'lead' }, t().outLead),
  el('ul', { class: 'list' }, refused.map(({ finding: f, problems }) => el('li', {}, el('p', {}, el('b', {}, `${t().holds(f.model)}: `), el('s', {}, f.text[state.language])),
    el('p', { class: 'why' }, explain(problems[0]!), ' ', see(f.sources.map((s): Source => (s.kind === 'cell' ? { ...s, value: record.measurements[s.test][s.eye][s.visit]! } : s))))))));

/* --- the report ------------------------------------------------------------------------------------------------------ */
function report(): HTMLElement {
  const open = openQuestions(state.decisions), sections = draft(state.decisions), lines = sections.flatMap(s => s.lines);
  const line = (x: Line) => {
    const gone = state.removed.has(x.id);
    if (gone && state.signed) return null;
    const by = x.from === 'models' && x.models ? names(x.models) : t().from[x.from];
    return el('li', { class: gone ? 'gone' : false }, el('span', {}, x.text[state.language]), el('span', { class: 'by' }, by, ' ',
      x.link ? el('a', { href: x.link }, t().paper) : see(x.sources), ' ',
      !state.signed && el('button', { type: 'button', class: 'link quiet', 'data-remove': x.id, onclick: () => { gone ? state.removed.delete(x.id) : state.removed.add(x.id); render(); } }, gone ? t().restore : t().remove)));
  };
  const did = [...questions.filter(g => !open.includes(g.topic)).map(g => {
    const d = state.decisions[g.topic]!;
    return `${topics[g.topic]![state.language]} ${'own' in d ? `“${d.own.trim()}”` : outcomes[g.topic]![d.position]!.choice[state.language]}`;
  }), ...lines.filter(x => state.removed.has(x.id)).map(x => `${t().removed}: ${x.text[state.language]}`)];
  return el('section', { id: 'report', class: `card report${state.signed ? ' signed' : ''}` },
    el('h2', {}, state.signed ? t().signed : t().draft), !state.signed && el('p', { class: 'lead' }, t().draftLead),
    sections.filter(s => s.lines.length || (s.id === 'assessment' && open.length)).map((s: Section) => el('div', {}, el('h3', {}, t().sections[s.id]), el('ul', {}, s.lines.map(line),
      s.id === 'assessment' && open.map(topic => el('li', { class: 'open' }, topics[topic]![state.language]))))),
    state.signed && did.length > 0 && el('div', { class: 'did' }, el('h3', {}, t().log), el('ul', {}, did.map(x => el('li', {}, x)))),
    el('div', { class: 'row end' }, state.signed ? el('button', { type: 'button', class: 'main', onclick: () => { state.signed = false; render(); } }, t().reopen)
      : [el('button', { type: 'button', class: 'main', id: 'sign', disabled: open.length > 0, onclick: () => { sign(state.decisions, state.removed); state.signed = true; render(); document.getElementById('report')?.scrollIntoView({ block: 'start' }); } }, t().sign),
        open.length > 0 && el('span', { class: 'why' }, t().cannot)]));
}
function renderReport(): void { document.getElementById('report')!.replaceWith(report()); }

function render(): void {
  const active = document.activeElement as HTMLElement | null, y = scrollY;
  const key = active && ['data-choice', 'data-see', 'data-remove', 'data-language'].flatMap(k => { const v = active.getAttribute(k); return v ? [[k, v] as const] : []; })[0];
  document.documentElement.lang = state.language; document.title = t().title;
  document.querySelectorAll<HTMLElement>('[data-language]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.language === state.language)));
  document.getElementById('main')!.replaceChildren(
    el('h1', {}, t().h1), el('p', { class: 'lead' }, t().lead(refused.length, questions.length)),
    el('div', { class: 'work' }, el('div', { class: 'reading' }, el('section', {}, el('h2', {}, t().decide), questions.map(question)), dropped(), report()), chart()),
    el('button', { type: 'button', class: 'main opener', onclick: () => { state.chartOpen = true; render(); } }, t().openChart),
    el('footer', {}, el('p', {}, t().measured, ' ', el('a', { href: 'https://github.com/noitcnuf/curalith-demo#measured-with-real-models' }, t().measurement)), el('p', {}, t().foot), el('p', {}, el('a', { href: 'https://github.com/noitcnuf/curalith-demo' }, t().code), ' · ', el('a', { href: 'https://www.curalith.com' }, t().product), ' · ', el('a', { href: 'https://www.linkedin.com/in/nesetozeren' }, t().who))));
  if (key) [...document.querySelectorAll<HTMLElement>(`[${key[0]}]`)].find(n => n.getAttribute(key[0]) === key[1])?.focus({ preventScroll: true });
  scrollTo(0, y);
}
document.querySelectorAll<HTMLElement>('[data-language]').forEach(b => b.addEventListener('click', () => {
  state.language = b.dataset.language as Language; try { localStorage.setItem('curalith-demo-language', state.language); } catch { /* only a convenience */ } render();
}));
addEventListener('keydown', e => { if (e.key === 'Escape' && state.chartOpen) { state.chartOpen = false; render(); } });
render();
