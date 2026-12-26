# Curalith demo

**Three models review a sample glaucoma case. You are the physician: [noitcnuf.github.io/curalith-demo](https://noitcnuf.github.io/curalith-demo/)** (English and Turkish)

[![The demo page: three models disagree about a possible haemorrhage at the optic disc margin, shown enlarged beside them](docs/card.png)](https://noitcnuf.github.io/curalith-demo/)

[Curalith](https://www.curalith.com) is a clinical reporting product I build. Several models read the same notes, measurements and images, and the physician gets a draft report. Its code stays closed. This repository is a small example written from scratch to show one idea in it: what happens between the models' answers and the report.

It uses a sample case with schematic drawings and contains no real patient data. **It is not a medical device and must not be used in patient care. Its medical content has not been reviewed by a physician.**

## What it shows

1. **The record comes first.** Each finding names its source: words in the note, one cell of the measurements, or a place on an image. A finding its source does not support is removed before the models are compared.
2. **No vote.** Two of the three models report an intraocular pressure of 17 mmHg in the left eye, under control. That value is from the previous visit; it is 22 mmHg now. A majority vote would have accepted the error.
3. **A disagreement is a question.** When findings that fit the record still differ, the draft leaves a gap and asks the physician, who picks a reading or writes one. The report cannot be signed until every question is settled.
4. **Calculations are not left to the models.** Changes and yearly rates come from ordinary code.
5. **Missing information is listed**, next to the tests that would settle it.

| Rule | What it drops |
|---|---|
| `has_source` | a finding with no source |
| `quote_in_note` | words the note does not contain |
| `value_in_cell` | an old value given as today's, or the other eye's value |
| `region_on_image` | a finding on a part of an image that is not there |
| `no_loose_number` | a number in the sentence that its source does not hold |

The tests take each rule out in turn and check that a wrong finding then gets through.

## Measured with real models

The findings on the page were written for it. To see how the approach holds up, I put 100 synthetic patient records to five open models from different makers (Gemma 4 E4B, Granite 4.2 8B, Llama 3.1 8B, Ministral 3 8B, Qwen 3.5 4B), eight questions a record, each with one right answer. The questions and the scoring were [committed before the run](https://github.com/noitcnuf/curalith-demo/commit/5054c2b70604a1492b2c42bcda25c8495fb956be).

Three models at a time, averaged over the ten ways to choose them:

| What settles a question | Settled without the physician | Wrong among those |
|---|---|---|
| Majority vote | 98% | 13.2% |
| No disagreement; otherwise the physician is asked | 65% | 5.6% |
| The same, after dropping findings that fail the rules above | 73% | 10.5% |
| The same, and code recomputes each answer about a measurement | 87% | 2.5% |

- **Agreement is weak evidence.** Two models were wrong on the same question 646 times. Had they failed independently it would have been about 354. In 538 of the 646 they gave the same wrong answer.
- **The rules alone made things worse than just asking.** I expected them to help. The models hardly ever copied a value wrong (19 of 2,500 findings about measurements); they drew the wrong conclusion from the right values, and the rules do not see that. What the rules mostly stopped was right answers with a number of their own in the sentence, and at times that was the only voice against a mistake.
- **Recomputing is what worked.** Once the values are checked, the rest is arithmetic, so no wrong answer about a measurement gets through. Its price is that some right answers are stopped too and 13% of the questions go to the physician.
- **What is left is reading.** Where the note only said that the bottle of drops had been changed, the models were asked whether the drops are used regularly. The right answer was "not recorded". They said yes in 103 of 115 cases, and no check here catches that.

These are small models at one setting, with synthetic records in English and closed questions. They are not the models Curalith uses, and the numbers say nothing about Curalith. Intervals, single models and every choice of three are in [eval/RESULTS.md](eval/RESULTS.md), the raw answers in [eval/answers](eval/answers).

```
node eval/score.ts   # scores the stored answers again, no model needed
```

To ask the models again, run the `measure` workflow: it uses GitHub's own machines and needs no key.

## Run it

Node 22.18 or newer. The engine and the tests need no packages.

```
node --test          # the tests
node build.ts        # writes docs/index.html from src/ and web/
npm ci && npx tsc    # type check
```

The page runs the same `src/engine.ts` that the tests run; the build only takes the types out.

## What it does not do

- No model runs on the page. What the models "say" there was written for this demo with Claude, four mistakes included.
- The rules check where a finding comes from, not whether its reasoning is sound. A wrong conclusion that quotes the right number passes and reaches the physician; the measurement above shows how often.
- One patient, three visits. Real records are longer and messier.

## Sources

- Thinning of 5 µm or more between two scans is not specific for progression: [PMC7375168](https://pmc.ncbi.nlm.nih.gov/articles/PMC7375168/)
- A disc haemorrhage as a risk factor for progression: [PMC8714862](https://pmc.ncbi.nlm.nih.gov/articles/PMC8714862/)
- A weaker OCT signal goes with a thinner measured layer: [PMC4550770](https://pmc.ncbi.nlm.nih.gov/articles/PMC4550770/)

## Türkçe

Curalith, hekime rapor taslağı hazırlayan bir klinik raporlama ürünü. Kodu kapalı. Bu depo, modellerin yanıtlarıyla rapor arasında ne olduğunu göstermek için örnek bir vakayla sıfırdan yazıldı. [Sayfada](https://noitcnuf.github.io/curalith-demo/?lang=tr) hekim sizsiniz: kayıtla uyuşmayan bulgular elenmiş, modellerin farklı sonuca vardığı iki soru kararınızı bekliyor. Sayfadaki bulgular Claude ile yazıldı, orada canlı bir model çalışmıyor. Gerçek hasta verisi içermez, tıbbi cihaz değildir ve hasta bakımında kullanılamaz.

Beş açık modeli 100 sentetik hasta kaydı üzerinde ölçtüm. Üç modelin çoğunluk oyunda hata oranı %13,2; değerler kayıtla karşılaştırılıp sonuçlar yazılımla yeniden hesaplandığında %2,5'e iniyor. Kalan hataların çoğunda modeller, notta bulunmayan bir bilgiyi kayıtlıymış gibi bildiriyor.

Neşet Özeren · [LinkedIn](https://www.linkedin.com/in/nesetozeren)

The wordmark uses eight letters of [Dancing Script](https://github.com/googlefonts/DancingScript), © 2016 The Dancing Script Project Authors, [SIL Open Font License 1.1](https://openfontlicense.org).
