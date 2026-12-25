# Curalith demo

**Three models read a patient's record. You are the physician: [noitcnuf.github.io/curalith-demo](https://noitcnuf.github.io/curalith-demo/)** (English and Turkish)

[![The demo page: three models disagree about a line at the edge of the optic disc, shown enlarged beside them](docs/card.png)](https://noitcnuf.github.io/curalith-demo/)

[Curalith](https://www.curalith.com) is a clinical reporting product I build. Several models read the same notes, measurements and images, and the physician gets a draft report. Its code stays closed. This repository is a small example written from scratch to show one idea in it: what happens between the models' answers and the report.

The patient is invented and the images are drawings. **It is not a medical device and must not be used in care. No physician has reviewed its medical content.**

## What it shows

1. **The record comes first.** Each finding names its source: words in the note, one cell of the measurements, or a place on an image. A finding its source does not bear out is dropped before the models are compared.
2. **No vote.** Two of the three models say the pressure in the left eye is 17 and under control. That value is from the previous visit; it is 22 now. Counting votes would have picked the mistake.
3. **A disagreement is a question.** When findings that fit the record still differ, the draft leaves a gap and asks the physician, who picks a reading or writes one. The report cannot be signed until every question is settled.
4. **Calculations are not left to the models.** Changes and yearly rates come from ordinary code.
5. **What nobody knows is written down**, next to the tests that would settle it.

| Rule | What it drops |
|---|---|
| `has_source` | a finding with no source |
| `quote_in_note` | words the note does not contain |
| `value_in_cell` | an old value given as today's, or the other eye's value |
| `region_on_image` | a finding on a part of an image that is not there |
| `no_loose_number` | a number in the sentence that its source does not hold |

The tests take each rule out in turn and check that a wrong finding then gets through.

## Run it

Node 22.18 or newer. The engine and the tests need no packages.

```
node --test          # the tests
node build.ts        # writes docs/index.html from src/ and web/
npm ci && npx tsc    # type check
```

The page runs the same `src/engine.ts` that the tests run; the build only takes the types out.

## What it does not do

- No model runs here. What the models "say" was written for this demo with Claude, four mistakes included.
- The rules check where a finding comes from, not whether its reasoning is sound. A wrong conclusion that quotes the right number would pass and reach the physician.
- One patient, three visits. Real records are longer and messier.

## Sources

- Thinning of 5 µm or more between two scans is not specific for progression: [PMC7375168](https://pmc.ncbi.nlm.nih.gov/articles/PMC7375168/)
- A disc haemorrhage as a risk factor for progression: [PMC8714862](https://pmc.ncbi.nlm.nih.gov/articles/PMC8714862/)
- A weaker OCT signal goes with a thinner measured layer: [PMC4550770](https://pmc.ncbi.nlm.nih.gov/articles/PMC4550770/)

## Türkçe

Curalith, hekime rapor taslağı hazırlayan bir klinik raporlama ürünü. Kodu kapalı. Bu depo, modellerin yanıtlarıyla rapor arasında ne olduğunu göstermek için uydurma bir hastayla sıfırdan yazıldı. [Sayfada](https://noitcnuf.github.io/curalith-demo/?lang=tr) hekim sizsiniz: kayda uymayan bulgular elenmiş, modellerin çeliştiği iki soru sizi bekliyor. Modellerin yazdıkları Claude ile hazırlandı, canlı bir model çalışmıyor. Tıbbi cihaz değildir, hasta bakımında kullanılamaz.

Neşet Özeren · [LinkedIn](https://www.linkedin.com/in/nesetozeren)

The wordmark uses eight letters of [Dancing Script](https://github.com/googlefonts/DancingScript), © 2016 The Dancing Script Project Authors, [SIL Open Font License 1.1](https://openfontlicense.org).
