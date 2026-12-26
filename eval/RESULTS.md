# Results

Written by `node eval/score.ts` from the answers in `eval/answers`. 100 synthetic records, 8 questions each, 5 models, 4000 answers asked for.
Intervals are 95%, from drawing whole records again 2,000 times.

## Three models together

A question counts as settled when the policy gives an answer without the physician: two of three for the vote, no disagreement among the findings that are left for the others. Averaged over the 10 ways to choose three of the 5 models.

| | Questions settled without the physician | Wrong among the settled | Wrong lines in a draft, per 100 questions |
|---|---|---|---|
| Majority vote of three | 97.8% (97.2% to 98.3%) | 13.2% (11.3% to 15.1%) | 12.9 |
| Ask the physician when they differ | 65.3% (63.2% to 67.6%) | 5.6% (4.1% to 7.3%) | 3.6 |
| Check each finding against the record first | 73.5% (71.5% to 75.4%) | 10.5% (8.5% to 12.8%) | 7.7 |
| Also recompute each answer from the cells it names | 87.3% (85.7% to 88.8%) | 2.5% (1.6% to 3.6%) | 2.2 |

## One model at a time

| Model | Answers read | Wrong | Wrong ones the record check stops | and with recomputing | Right ones the record check stops | and with recomputing |
|---|---|---|---|---|---|---|
| `gemma4:e4b` | 800 of 800 | 12.4% (10.1% to 15.0%) | 1 of 99 (1.0%) | 80 of 99 (80.8%) | 11 of 701 (1.6%) | 14 of 701 (2.0%) |
| `granite4.2:8b` | 800 of 800 | 33.8% (30.6% to 36.9%) | 74 of 270 (27.4%) | 226 of 270 (83.7%) | 73 of 530 (13.8%) | 130 of 530 (24.5%) |
| `llama3.1:8b` | 800 of 800 | 21.8% (19.3% to 24.3%) | 8 of 174 (4.6%) | 147 of 174 (84.5%) | 21 of 626 (3.4%) | 181 of 626 (28.9%) |
| `ministral-3:8b` | 800 of 800 | 4.5% (3.1% to 5.9%) | 1 of 36 (2.8%) | 8 of 36 (22.2%) | 203 of 764 (26.6%) | 203 of 764 (26.6%) |
| `qwen3.5:4b` | 800 of 800 | 24.3% (21.4% to 26.8%) | 11 of 194 (5.7%) | 165 of 194 (85.1%) | 71 of 606 (11.7%) | 143 of 606 (23.6%) |

Recomputing stops every wrong answer about a measurement by construction: the values are checked first, and the rest is arithmetic. What it measures is the price, the right answers it also stops because the finding did not name every cell it needed.

## What each rule stops

A finding can break more than one rule.

| Rule | Wrong findings | Right answers with a bad source |
|---|---|---|
| `has_source` | 0 | 0 |
| `quote_in_note` | 7 | 27 |
| `value_in_cell` | 13 | 6 |
| `region_on_image` | 0 | 0 |
| `no_loose_number` | 76 | 346 |

## Being wrong together

If two models failed independently, question by question, both would be wrong on the same question 354 times over the 10 pairs. It happened 646 times, and in 538 of those both gave the same wrong answer.
All 5 models gave the same wrong answer to 16 of the 800 questions, 14 of them about the note.

| Pair | Both wrong | Expected if independent | Same wrong answer |
|---|---|---|---|
| `gemma4:e4b`, `granite4.2:8b` | 77 | 39.8 | 71 |
| `gemma4:e4b`, `llama3.1:8b` | 73 | 34.7 | 57 |
| `gemma4:e4b`, `ministral-3:8b` | 21 | 6.5 | 20 |
| `gemma4:e4b`, `qwen3.5:4b` | 63 | 30.4 | 58 |
| `granite4.2:8b`, `llama3.1:8b` | 102 | 68.6 | 79 |
| `granite4.2:8b`, `ministral-3:8b` | 22 | 13.2 | 20 |
| `granite4.2:8b`, `qwen3.5:4b` | 128 | 84.3 | 106 |
| `llama3.1:8b`, `ministral-3:8b` | 27 | 9.6 | 24 |
| `llama3.1:8b`, `qwen3.5:4b` | 99 | 54.6 | 71 |
| `ministral-3:8b`, `qwen3.5:4b` | 34 | 11.8 | 32 |

## Wrong answers by question

Out of 100 records.

| Question | `gemma4:e4b` | `granite4.2:8b` | `llama3.1:8b` | `ministral-3:8b` | `qwen3.5:4b` |
|---|---|---|---|---|---|
| `pressure_right` | 6 | 39 | 13 | 2 | 45 |
| `pressure_left` | 7 | 62 | 3 | 1 | 25 |
| `fibres` | 25 | 36 | 50 | 0 | 28 |
| `field` | 20 | 31 | 36 | 2 | 15 |
| `signal` | 21 | 54 | 43 | 3 | 47 |
| `drops` | 19 | 34 | 26 | 28 | 32 |
| `family` | 1 | 14 | 3 | 0 | 2 |
| `medicine` | 0 | 0 | 0 | 0 | 0 |

## Reading the note

No check here looks at what a line means, so these get through all of them. All 5 models together.

| Question | Right answer | Wrong | Most common wrong answer |
|---|---|---|---|
| `drops` | `yes` | 19 of 225 | `not_recorded` (16) |
| `drops` | `no` | 15 of 160 | `not_recorded` (15) |
| `drops` | `not_recorded` | 105 of 115 | `yes` (103) |
| `family` | `yes` | 9 of 215 | `not_known` (8) |
| `family` | `no` | 7 of 95 | `not_known` (5) |
| `family` | `not_known` | 4 of 190 | `no` (4) |
| `medicine` | `taken_and_named` | 0 of 250 |  |
| `medicine` | `taken_name_unknown` | 0 of 135 |  |
| `medicine` | `not_taken` | 0 of 115 |  |

## Each choice of three

Wrong among the settled questions, and how many were settled out of 800.

| Models | Majority vote of three | Ask the physician when they differ | Check each finding against the record first | Also recompute each answer from the cells it names |
|---|---|---|---|---|
| `gemma4:e4b`, `granite4.2:8b`, `llama3.1:8b` | 117 of 781 (15.0%) | 45 of 496 (9.1%) | 47 of 554 (8.5%) | 15 of 697 (2.2%) |
| `gemma4:e4b`, `granite4.2:8b`, `ministral-3:8b` | 77 of 793 (9.7%) | 17 of 514 (3.3%) | 58 of 620 (9.4%) | 15 of 712 (2.1%) |
| `gemma4:e4b`, `granite4.2:8b`, `qwen3.5:4b` | 153 of 785 (19.5%) | 41 of 496 (8.3%) | 63 of 562 (11.2%) | 17 of 704 (2.4%) |
| `gemma4:e4b`, `llama3.1:8b`, `ministral-3:8b` | 63 of 784 (8.0%) | 19 of 610 (3.1%) | 56 of 652 (8.6%) | 16 of 723 (2.2%) |
| `gemma4:e4b`, `llama3.1:8b`, `qwen3.5:4b` | 106 of 777 (13.6%) | 40 of 555 (7.2%) | 57 of 579 (9.8%) | 17 of 719 (2.4%) |
| `gemma4:e4b`, `ministral-3:8b`, `qwen3.5:4b` | 70 of 794 (8.8%) | 20 of 588 (3.4%) | 56 of 625 (9.0%) | 17 of 734 (2.3%) |
| `granite4.2:8b`, `llama3.1:8b`, `ministral-3:8b` | 85 of 776 (11.0%) | 19 of 469 (4.1%) | 59 of 565 (10.4%) | 18 of 671 (2.7%) |
| `granite4.2:8b`, `llama3.1:8b`, `qwen3.5:4b` | 160 of 777 (20.6%) | 48 of 466 (10.3%) | 69 of 527 (13.1%) | 19 of 640 (3.0%) |
| `granite4.2:8b`, `ministral-3:8b`, `qwen3.5:4b` | 118 of 778 (15.2%) | 20 of 482 (4.1%) | 68 of 574 (11.8%) | 21 of 703 (3.0%) |
| `llama3.1:8b`, `ministral-3:8b`, `qwen3.5:4b` | 81 of 775 (10.5%) | 23 of 552 (4.2%) | 85 of 618 (13.8%) | 21 of 678 (3.1%) |
