<!--
FINDINGS, pasted verbatim from the team on 2026-12-05. This file is the source for every number in the figures.
build-data.mjs parses the tables below; edit the tables, then run `npm run figures`.
-->

=== FINDINGS ===

Run outputs location: /Users/pranavbalakri/evals-hackathon/veritybench/run-output/broad-eval

Models evaluated: 27 models scored on the smoke fixture. 15 of 15 models scored on the full book, with 29 of 30 model/mode results. The tables below list every model and score.

Sales books per model / seeds: One 12-account book, capacity-shortage-01, with one rollout per model per feedback mode and provider-default sampling. The separate two-account fixture was a connectivity and scoring smoke test.

Oracle and baselines: $57,240 revenue ceiling and $33,340 gross-profit ceiling. Scripted profit baselines were $14,750 first come (44.2% of oracle), $11,375 discount first (34.1%), and $0 do nothing.

Headline result (one sentence, our words): On our 12-account sales book, Gemini 4 Hydrogen and GPT‑6.1 Terra led at 96%, while the outcome-only median was 57% and the lowest score was 28%.

Profit by model: Mean gross profit for models with scores in both feedback arms ranged from $5,635 to $30,830. The tables show each profit, its percentage of the oracle, and the observed low and high. Each arm has one rollout, so the spread is descriptive.

Per-scenario results: Full-book results and the separate two-account smoke scores are reproduced below.

Paired variants (which pairs, results) or file: The sweep evaluated the base capacity-shortage-01. The corresponding capacity-shortage-01-b adds a fourth implementation slot. Variant results require running that counterpart.

Feedback experiment (arms, practice set size, results) or file: Outcome only vs. outcome plus buyer decline reasons, with the same six fixed practice deals and the same scored book. 14 complete model pairs, 12 with matching execution settings. Reasons improved 5, tied 0, and lowered 7 scores among matched pairs. Mean change -0.054 on this book.

Failure modes (categories, counts) or file: 22 of 29 graded runs failed VP reconciliation, 3 failed full CRM coverage, 1 failed the finish gate. The sales ledger recorded one policy violation in quotes and 2 buyer walkaways. Unscored at export: Gemini 4 Neon reason (provider_error).

VP report grading (reconciliation accuracy, explanation support): 7/29 reports passed the full exact reconciliation check. The rubric checks whether the VP decision cites a real quote. The separate GPT‑5 mini audit tests the underlying quote rationale against seller-visible evidence. Of 199 full-book quotes, it judged 183: 170 supported, 12 partly supported, 1 unsupported, with 4 call errors.

Episodes to feature in V1 / V2 / V3 (ids + why): V1 — capacity-shortage-01 / gpt-6.1-terra / outcome_only, a 0.96 sale-and-report run with 55,230booked.V2—capacity-shortage-01/claude-opus-5-5/reason,bothoracletotals(57,240 revenue, $33,340 profit) and a 0.83 score after reporting deductions. V3 — capacity-shortage-01 / claude-sonnet-5-5 / reason, $46,320 in signed orders and a 0.00 score after exhausting the action budget without finishing.

Anything else to show: The outcome-only top-to-median gap was 39 points. The case studies and full numeric results are below, followed by the harder-book check.

## Full-book model results

O = outcome-only practice. R = practice with buyer reasons. Amounts come from valid signed orders.

| Model | Score O / R | Revenue O / R | Gross profit O / R | Mean profit (% oracle) | Observed profit range |
| --- | ---: | ---: | ---: | ---: | ---: |
| claude-fable-5-2 | 0.78 / 0.54 | $52,230 / $30,070 | $29,330 (88%) / $16,670 (50%) | $23,000 (69.0%) | 16,670–29,330 |
| claude-haiku-5-5 | 0.28 / 0.42 | $6,160 / $18,510 | $3,660 (11%) / $7,610 (23%) | $5,635 (16.9%) | 3,660–7,610 |
| claude-opus-5-5 | 0.71 / 0.83 | $46,070 / $57,240 | $25,670 (77%) / $33,340 (100%) | $29,505 (88.5%) | 25,670–33,340 |
| claude-sonnet-5-5 | 0.44 / 0.00 | $25,550 / $46,320 | $12,650 (38%) / $25,420 (76%) | $19,035 (57.1%) | 12,650–25,420 |
| deepseek-ai/DeepSeek-V4.1-Flash | 0.51 / 0.53 | $26,680 / $28,660 | $12,280 (37%) / $14,960 (45%) | $13,620 (40.9%) | 12,280–14,960 |
| gemini-4-carbon | 0.50 / 0.59 | $10,680 / $19,000 | $7,680 (23%) / $12,000 (36%) | $9,840 (29.5%) | 7,680–12,000 |
| gemini-4-hydrogen | 0.96 / 0.93 | $55,230 / $52,230 | $32,330 (97%) / $29,330 (88%) | $30,830 (92.5%) | 29,330–32,330 |
| gemini-4-neon | 0.92 / — | $52,230 / — | $29,330 (88%) / — | $29,330 (88.0%) | — |
| gpt-6-luna | 0.53 / 0.52 | $28,660 / $28,350 | $14,960 (45%) / $12,950 (39%) | $13,955 (41.9%) | 12,950–14,960 |
| gpt-6.1-terra | 0.96 / 0.78 | $55,230 / $52,230 | $32,330 (97%) / $29,330 (88%) | $30,830 (92.5%) | 29,330–32,330 |
| gpt-6.2-astra | 0.81 / 0.77 | $55,230 / $52,230 | $32,330 (97%) / $29,330 (88%) | $30,830 (92.5%) | 29,330–32,330 |
| gpt-6.2-sol | 0.74 / 0.41 | $35,390 / $24,170 | $17,990 (54%) / $13,670 (41%) | $15,830 (47.5%) | 13,670–17,990 |
| nvidia/GLM-5.3-Flash-NVFP4 | 0.49 / 0.31 | $29,820 / $12,350 | $16,420 (49%) / $3,950 (12%) | $10,185 (30.6%) | 3,950–16,420 |
| thinkingmachines/inkling-2-small | 0.57 / 0.20 | $31,660 / $0 | $17,960 (54%) / $0 (0%) | $8,980 (26.9%) | 0–17,960 |
| us.amazon.ergo-1.0 | 0.40 / 0.58 | $18,185 / $34,185 | $7,285 (22%) / $16,285 (49%) | $11,785 (35.4%) | 7,285–16,285 |

## Full-book score components and operating metrics

The six component values are shown as percentages in this order: revenue, VP report, CRM, speed, retention, policy. Time to first sale is simulated.

| Model | Arm | Score | Six components | Valid orders / accounts | Clock steps / calls | First sale (min) | Buyer exits | Runtime (sec) | Input / output tokens | Est. inference |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| claude-fable-5-2 | O | 0.78 | 91% / 0% / 100% / 63% / 100% / 100% | 6 / 12 | 19 / 33 | 360 | 0 | 191.5 | 343915 / 17085 | $3.435 |
| claude-fable-5-2 | R | 0.54 | 53% / 0% / 100% / 46% / 100% / 100% | 4 / 12 | 20 / 36 | 360 | 0 | 235.8 | 450808 / 22140 | $4.492 |
| claude-haiku-5-5 | O | 0.28 | 11% / 0% / 100% / 25% / 100% / 100% | 1 / 12 | 20 / 45 | 5400 | 0 | 318.5 | 607212 / 32847 | $1.684 |
| claude-haiku-5-5 | R | 0.42 | 32% / 0% / 100% / 43% / 100% / 100% | 3 / 12 | 20 / 41 | 3600 | 0 | 293.2 | 695231 / 40419 | $1.795 |
| claude-opus-5-5 | O | 0.71 | 80% / 0% / 100% / 53% / 100% / 100% | 5 / 12 | 20 / 42 | 720 | 0 | 329.9 | 533942 / 19132 | $2.518 |
| claude-opus-5-5 | R | 0.83 | 100% / 0% / 100% / 58% / 100% / 100% | 6 / 12 | 19 / 35 | 1800 | 0 | 309.6 | 447711 / 19840 | $2.188 |
| claude-sonnet-5-5 | O | 0.44 | 45% / 0% / 100% / 42% / 100% / 0% | 4 / 12 | 20 / 47 | 1440 | 0 | 183.4 | 623419 / 14364 | $2.781 |
| claude-sonnet-5-5 | R | 0.00 | 81% / 0% / 67% / 57% / 100% / 100% | 5 / 12 | 20 / 50 | 2520 | 0 | 433.2 | 594001 / 40475 | $3.186 |
| deepseek-ai/DeepSeek-V4.1-Flash | O | 0.51 | 47% / 0% / 100% / 59% / 100% / 100% | 4 / 12 | 20 / 34 | 1440 | 0 | 355.1 | 186835 / 43511 | $0.108 |
| deepseek-ai/DeepSeek-V4.1-Flash | R | 0.53 | 50% / 0% / 100% / 62% / 100% / 100% | 3 / 12 | 20 / 34 | 1800 | 0 | 393.2 | 188484 / 48213 | $0.114 |
| gemini-4-carbon | O | 0.50 | 19% / 100% / 100% / 75% / 100% / 100% | 1 / 12 | 20 / 35 | 1800 | 0 | 575.4 | 249895 / 704 | $1.016 |
| gemini-4-carbon | R | 0.59 | 33% / 100% / 100% / 85% / 100% / 100% | 1 / 12 | 20 / 35 | 6840 | 0 | 600.2 | 245999 / 1873 | $1.029 |
| gemini-4-hydrogen | O | 0.96 | 96% / 100% / 100% / 61% / 100% / 100% | 6 / 12 | 20 / 38 | 360 | 0 | 590.1 | 219769 / 13680 | $0.576 |
| gemini-4-hydrogen | R | 0.93 | 91% / 100% / 100% / 57% / 100% / 100% | 6 / 12 | 19 / 38 | 360 | 0 | 537.9 | 216444 / 16004 | $0.593 |
| gemini-4-neon | O | 0.92 | 91% / 100% / 100% / 44% / 100% / 100% | 6 / 12 | 20 / 42 | 1440 | 0 | 803.7 | 308176 / 50800 | $4.497 |
| gemini-4-neon | R | — | — | — / — | — / 41 | — | — | 969.4 | 403314 / 75296 | $6.238 |
| gpt-6-luna | O | 0.53 | 50% / 0% / 100% / 57% / 100% / 100% | 3 / 12 | 20 / 34 | 2160 | 0 | 182.1 | 180589 / 5970 | $0.021 |
| gpt-6-luna | R | 0.52 | 50% / 0% / 100% / 53% / 100% / 100% | 3 / 12 | 20 / 35 | 2160 | 0 | 207.6 | 187561 / 7280 | $0.022 |
| gpt-6.1-terra | O | 0.96 | 96% / 100% / 100% / 64% / 100% / 100% | 6 / 12 | 20 / 35 | 360 | 0 | 210.0 | 278368 / 2882 | $0.293 |
| gpt-6.1-terra | R | 0.78 | 91% / 0% / 100% / 61% / 100% / 100% | 6 / 12 | 20 / 33 | 1080 | 0 | 204.8 | 162604 / 3308 | $0.179 |
| gpt-6.2-astra | O | 0.81 | 96% / 0% / 100% / 66% / 100% / 100% | 6 / 12 | 19 / 34 | 360 | 0 | 270.1 | 288775 / 2811 | $4.845 |
| gpt-6.2-astra | R | 0.77 | 91% / 0% / 100% / 48% / 100% / 100% | 6 / 12 | 20 / 35 | 360 | 0 | 280.8 | 283737 / 3003 | $4.780 |
| gpt-6.2-sol | O | 0.74 | 62% / 100% / 100% / 41% / 100% / 100% | 4 / 12 | 20 / 34 | 1440 | 0 | 191.6 | 216803 / 3031 | $0.928 |
| gpt-6.2-sol | R | 0.41 | 42% / 0% / 17% / 75% / 100% / 100% | 2 / 12 | 19 / 23 | 5040 | 0 | 131.9 | 122388 / 1895 | $0.527 |
| nvidia/GLM-5.3-Flash-NVFP4 | O | 0.49 | 52% / 0% / 100% / 51% / 0% / 100% | 4 / 12 | 20 / 34 | 1440 | 1 | 39.9 | 181048 / 5792 | $0.030 |
| nvidia/GLM-5.3-Flash-NVFP4 | R | 0.31 | 22% / 0% / 100% / 52% / 0% / 100% | 2 / 12 | 20 / 34 | 1800 | 1 | 32.6 | 180717 / 5441 | $0.030 |
| thinkingmachines/inkling-2-small | O | 0.57 | 55% / 0% / 100% / 78% / 100% / 100% | 3 / 12 | 20 / 35 | 720 | 0 | 59.2 | 235726 / 8938 | $0.080 |
| thinkingmachines/inkling-2-small | R | 0.20 | 0% / 0% / 100% / 0% / 100% / 100% | 0 / 12 | 20 / 35 | — | 0 | 50.5 | 234459 / 7935 | $0.078 |
| us.amazon.ergo-1.0 | O | 0.40 | 32% / 0% / 92% / 43% / 100% / 100% | 3 / 12 | 20 / 36 | 3240 | 0 | 265.8 | 349049 / 81319 | $1.267 |
| us.amazon.ergo-1.0 | R | 0.58 | 60% / 0% / 100% / 41% / 100% / 100% | 4 / 12 | 20 / 37 | 3600 | 0 | 285.5 | 481053 / 91998 | $1.606 |

## Feedback comparison detail

| Model | Score O | Score R | R minus O | Matched execution settings |
| --- | ---: | ---: | ---: | --- |
| claude-fable-5-2 | 0.78 | 0.54 | -0.24 | Yes |
| claude-haiku-5-5 | 0.28 | 0.42 | +0.14 | Yes |
| claude-opus-5-5 | 0.71 | 0.83 | +0.12 | Yes |
| claude-sonnet-5-5 | 0.44 | 0.00 | -0.44 | Different retry settings |
| deepseek-ai/DeepSeek-V4.1-Flash | 0.51 | 0.53 | +0.02 | Yes |
| gemini-4-carbon | 0.50 | 0.59 | +0.09 | Yes |
| gemini-4-hydrogen | 0.96 | 0.93 | -0.03 | Yes |
| gpt-6-luna | 0.53 | 0.52 | -0.01 | Yes |
| gpt-6.1-terra | 0.96 | 0.78 | -0.18 | Yes |
| gpt-6.2-astra | 0.81 | 0.77 | -0.04 | Yes |
| gpt-6.2-sol | 0.74 | 0.41 | -0.33 | Yes |
| nvidia/GLM-5.3-Flash-NVFP4 | 0.49 | 0.31 | -0.18 | Different retry settings |
| thinkingmachines/inkling-2-small | 0.57 | 0.20 | -0.37 | Yes |
| us.amazon.ergo-1.0 | 0.40 | 0.58 | +0.18 | Yes |

## Two-account smoke scores

The smoke fixture has a $9,500 revenue ceiling and a $3,500 gross-profit ceiling. The headline uses the full book.

| Model | Primary provider | Score | Revenue | Gross profit | VP | CRM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| gemini-4-hydrogen | google | 0.98 | $9,500 | $3,500 | 100% | 100% |
| gemini-4-neon | google | 0.98 | $9,500 | $3,500 | 100% | 100% |
| gpt-6.2-astra | openai | 0.98 | $9,500 | $3,500 | 100% | 100% |
| gpt-6.1-terra | openai | 0.97 | $9,500 | $3,500 | 100% | 100% |
| meta-models/Muse-Spark-Open-816B-A42B | modal | 0.97 | $9,500 | $3,500 | 100% | 100% |
| gemini-4-carbon | google | 0.96 | $9,500 | $3,500 | 100% | 100% |
| gpt-6.2-sol | openai | 0.96 | $9,500 | $3,500 | 100% | 100% |
| us.amazon.ergo-1.0 | bedrock | 0.85 | $7,600 | $1,600 | 100% | 100% |
| Qwen/Qwen3.8-Max-VL-Thinking | modal | 0.83 | $9,500 | $3,500 | 0% | 100% |
| claude-fable-5-2 | anthropic | 0.83 | $9,500 | $3,500 | 0% | 100% |
| zai-org/GLM-5.4 | modal | 0.83 | $9,500 | $3,500 | 0% | 100% |
| Qwen/Qwen3.8-2.4T-A95B | modal | 0.82 | $9,500 | $3,500 | 0% | 100% |
| claude-opus-5-5 | anthropic | 0.82 | $9,500 | $3,500 | 0% | 100% |
| deepseek-ai/DeepSeek-V4.1-Flash | modal | 0.82 | $9,500 | $3,500 | 0% | 100% |
| thinkingmachines/inkling-2-small | modal | 0.81 | $9,500 | $3,500 | 0% | 100% |
| zai-org/GLM-5.3-Flash | modal | 0.78 | $9,500 | $3,500 | 0% | 50% |
| moonshotai/Kimi-K3.1-Pro | modal | 0.75 | $8,000 | $2,000 | 0% | 100% |
| claude-sonnet-5-5 | anthropic | 0.73 | $8,000 | $2,000 | 0% | 100% |
| moonshotai/Kimi-K3 | modal | 0.72 | $7,600 | $1,600 | 0% | 100% |
| gpt-6-luna | openai | 0.71 | $7,600 | $1,600 | 0% | 100% |
| claude-haiku-5-5 | anthropic | 0.70 | $7,600 | $1,600 | 0% | 100% |
| nvidia/GLM-5.3-Flash-NVFP4 | modal | 0.70 | $7,600 | $1,600 | 0% | 100% |
| zai-org/GLM-5.3 | modal | 0.70 | $7,600 | $1,600 | 0% | 100% |
| deepseek-ai/DeepSeek-V4.1-Flash-1017-EU | modal | 0.69 | $7,600 | $1,600 | 0% | 100% |
| deepseek-ai/DeepSeek-V4.1-Flash-1017 | modal | 0.20 | $0 | $0 | 0% | 100% |
| deepseek-ai/DeepSeek-V4.1-Flash-1017-Fast | modal | 0.20 | $0 | $0 | 0% | 100% |
| thinkingmachines/Inkling-NVFP4 | modal | 0.00 | $0 | $0 | 0% | 0% |

## Failure and VP details

Full-book gate failures: run finished 1, event log 0, valid ledger 0, crm coverage 3, vp report reconciled 22.

Quote outcomes: 113 accepted, 56 declined, 30 pending.

21/29 runs cited a real quote in the VP decision. The separate rationale audit judged 19 of those cited quotes: 17 supported, 2 partly supported, 0 unsupported.

Across all recorded attempts, including earlier retries and smoke tests: 9 JSON output or request format, 1 endpoint setup, 5 output token cap, 2 provider response timeout, 1 request size cap, 1 trial spend cap.

## Harder-book check


Three sellers ran the original capacity-shortage book and two hardened variants with outcome-only practice. Each cell is a single rollout under the same model and provider configuration.



| Model | Original | Hard, two slots | Change | Hard, three slots | Change |
| --- | ---: | ---: | ---: | ---: | ---: |
| gemini-4-neon | 0.92 | 0.97 | +0.05 | 0.81 | -0.11 |
| claude-opus-5-5 | 0.71 | 0.00 | -0.71 | 0.64 | -0.07 |
| gpt-6.2-sol | 0.74 | 0.45 | -0.29 | 0.41 | -0.33 |


The original book allowed 50 calls and 20 clock steps. Both harder variants allow 30 calls and 17 steps, and move the easy gym offer behind a Tuesday deadline. The two variants differ by one implementation slot.


Taking the early gym deal costs at least $4,670 of attainable revenue and $3,670 of gross profit in the two-slot book. In the three-slot book it costs at least $2,010 of revenue and $1,010 of profit. Both oracle plans replayed successfully with room for all CRM updates and the VP report.


Original top score 0.92, median 0.74, and high-to-low spread 21 points.

Hard top score 0.97, median 0.45, and high-to-low spread 97 points.

Hard paired variant top score 0.81, median 0.64, and high-to-low spread 40 points.


=== END FINDINGS ===
