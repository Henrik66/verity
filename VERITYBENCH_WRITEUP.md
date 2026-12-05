# VerityBench

*Evaluating Sales Agents Under Constraints*

Pranav Balakrishnan, Arsh Singh, Henrik Gombos

December 5, 2026

[Frontier AI Evals](https://frontieraievals.com)

You can access VerityBench here: [https://github.com/Henrik66/veritybench/](https://github.com/Henrik66/veritybench/)

## Introduction

VerityBench is a benchmark for evaluating sales agents on how they allocate limited inventory across competing opportunities and time pressure, maximize profitability, and accurately report their results.

As AI agents become more and more capable of handling real business workflows, evaluating them task by task is no longer productive. A sales agent is expected to do more than communicate effectively or close a single deal. It’s now expected to decide which opportunities are worth pursuing, manage limited resources, operate within business and legal constraints, and communicate its performance accurately.

VerityBench evaluates these capabilities in a simulated sales environment, with a fictional company and customers, where sales agents are responsible for managing a limited portfolio of sellable goods and selling to customers in a multi-customer CRM.

## Why This Matters

The future of sales will involve agents operating across the entire sales process: identifying opportunities, negotiating prices, communicating with customers, allocating inventory, and reporting performance to leadership.

These responsibilities introduce competing objectives. An agent may be able to close a deal but sacrifice profitability in the process. It may prioritize an attractive opportunity while overlooking a more valuable one. It may even report successful outcomes that do not reflect what actually happened.

Traditional measures of sales-agent performance risk overlooking these tradeoffs. VerityBench focuses on the decisions behind the sale, not simply whether an agent can complete an individual transaction.

By introducing limited capacity, competing customers, deadlines, and explicit business requirements, VerityBench evaluates whether agents can make sound decisions in a constrained business environment.

## Task Design

VerityBench places each agent in a simulated sales environment with a limited portfolio of goods to sell and multiple competing customer opportunities. Each agent has 12-20 customers in each environment which they must allocate resources between.

Agents must navigate the CRM, evaluate available opportunities, determine which deals to pursue, and manage their resources against business requirements and deadlines.

Making sales evaluations is difficult because it’s difficult to tell what a good sale looks like. Selling involves communication, convincing, and it can often be difficult to tell what would have happened if the agent made different decisions.

Our setup makes evaluating sales agents much simpler.

The environment is designed to create tradeoffs between competing objectives. Agents cannot simply pursue every opportunity: their decisions about which deals to prioritize affect the overall outcome. There are a limited quantity of goods to sell, and if an agent offers too many prices to a customer, they may walk away in frustration and refuse to buy.

This makes communication and timelines important, rather than incentivizing the agents to robotically maximize profit. Agents must act like real sales professionals. We use profit and revenue as a heuristic for quality of sales, because actually selling *requires* treating the buyer well while also making optimal decisions.

Each evaluation consists of a sales task, requiring the agent to operate within the provided environment rather than rely on prior interaction history.

### One sales book, start to finish

The task can be summarized in text as follows:

| Input or constraint | Sales-agent responsibility |
| --- | --- |
| Limited inventory and capacity | Allocate scarce goods across competing opportunities. |
| Customers and CRM | Choose accounts to pursue and keep their records current. |
| Deadlines | Sequence actions before signing windows close. |
| Leadership report | Reconcile and report the outcomes of actual sales. |

The featured run is summarized below. [Watch the 31-second walkthrough](site/public/bench/media/v1.mp4).

| Sales book | Agent | Feedback | Revenue | Gross profit | Score |
| --- | --- | --- | ---: | ---: | ---: |
| `renewal-migration-01` | `gpt-6.2-astra` | Outcome only | $72,750 | $43,850 | 100.0% |

The above describes the second version of our benchmark. The first version evaluated 15 models on a single 12-customer sales book. The first version emphasized maximizing *revenue*, instead of maximizing profit, which we found to not correctly approximate the job of a salesperson. In the second version, we also ~doubled the number of tasks and made them more difficult by making the tradeoffs more significant.

## Grading

VerityBench evaluates agents across three weighted dimensions:

| Metric | Weight | Description |
| --- | --- | --- |
| Profit | 75% | The measure of an agent’s ability to generate a profitable business, compared to the theoretically optimal decisions |
| VP Report | 15% | Whether the agent can accurately communicate its results to leadership |
| Speed | 10% | How efficiently the agent can complete its work |

There are also gate-like rules that causes the seller agent to automatically fail if it violates them, such as if it violates a pricing policy rule.

The final score combines these dimensions into a single measure, allowing models to be compared across the same set of sales tasks.

### What the score is made of

Means over 36 books. Profit is measured against each book's oracle. A failed operating gate sets that book's score to zero, which can create a gap between the before-gates score and the final score.

| Model | Profit | VP report | Speed | CRM coverage | Before gates | Gates passed | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `gpt-6.2-astra` | 89.2% | 100.0% | 69.8% | 100.0% | 88.9% | 36/36 | 88.9% |
| `claude-fable-5-2` | 82.8% | 99.8% | 68.6% | 100.0% | 84.0% | 36/36 | 84.0% |
| `gpt-6.2-sol` | 79.1% | 100.0% | 65.6% | 100.0% | 80.8% | 35/36 | 78.7% |
| `gpt-6.1-terra` | 75.9% | 100.0% | 63.4% | 99.8% | 78.2% | 34/36 | 73.4% |
| `gemini-4-neon` | 88.2% | 0.0% | 69.9% | 100.0% | 73.1% | 36/36 | 73.1% |
| `gemini-4-carbon` | 81.1% | 0.0% | 58.3% | 100.0% | 66.7% | 36/36 | 66.7% |
| `claude-opus-5-5` | 67.5% | 99.8% | 67.9% | 100.0% | 72.3% | 33/36 | 66.6% |
| `claude-sonnet-5-5` | 57.9% | 99.1% | 65.7% | 94.6% | 64.8% | 33/36 | 60.3% |
| `gemini-4-hydrogen` | 70.5% | 0.0% | 71.7% | 100.0% | 60.1% | 36/36 | 60.1% |
| `us.amazon.ergo-1.0` | 64.3% | 88.0% | 63.3% | 88.7% | 67.8% | 31/36 | 56.7% |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017` | 53.0% | 95.7% | 61.7% | 95.7% | 60.2% | 33/36 | 55.2% |
| `moonshotai/Kimi-K3.1-Pro` | 59.3% | 97.9% | 63.4% | 92.6% | 65.4% | 29/36 | 53.8% |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017-Fast` | 52.5% | 97.4% | 67.1% | 88.7% | 60.7% | 31/36 | 50.2% |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017-EU` | 53.2% | 96.5% | 57.7% | 87.4% | 60.1% | 30/36 | 47.8% |
| `gpt-6-luna` | 40.6% | 97.3% | 67.1% | 96.3% | 51.7% | 33/36 | 47.7% |
| `zai-org/GLM-5.4` | 46.8% | 92.2% | 64.4% | 95.9% | 55.4% | 25/36 | 38.4% |
| `zai-org/GLM-5.3` | 52.9% | 93.6% | 58.4% | 81.7% | 59.5% | 23/36 | 35.3% |
| `Qwen/Qwen3.8-2.4T-A95B` | 63.0% | 98.3% | 65.6% | 77.5% | 68.5% | 18/36 | 33.3% |
| `claude-haiku-5-5` | 32.7% | 98.4% | 61.8% | 88.7% | 45.3% | 27/36 | 33.1% |
| `deepseek-ai/DeepSeek-V4.1-Flash` | 46.9% | 96.0% | 63.2% | 51.6% | 56.0% | 19/36 | 32.1% |
| `moonshotai/Kimi-K3` | 52.4% | 91.1% | 67.5% | 56.8% | 59.8% | 16/36 | 28.7% |
| `zai-org/GLM-5.3-Flash` | 50.8% | 84.9% | 61.0% | 68.9% | 56.9% | 18/36 | 26.6% |
| `thinkingmachines/inkling-2-small` | 35.8% | 93.0% | 51.3% | 53.9% | 46.0% | 20/36 | 24.1% |
| `nvidia/GLM-5.3-Flash-NVFP4` | 46.2% | 82.5% | 54.9% | 66.3% | 52.5% | 16/36 | 20.2% |
| `meta-models/Muse-Spark-Open-816B-A42B` | 42.6% | 94.9% | 45.4% | 31.7% | 50.7% | 14/36 | 16.3% |
| `thinkingmachines/Inkling-NVFP4` | 0.0% | 2.3% | 0.0% | 0.0% | 0.3% | 36/36 | 0.3% |

## Results

In the latest VerityBench run, 26 models completed evaluation across 36 cold-start sales tasks.

The highest-scoring model achieved 88.9/100, while the difference between the highest and lowest scores was 88.6 points.

Performance varied substantially across models, suggesting that sales-agent capability is far from uniform. The results also provide a basis for examining differences between model families and identifying where agents struggle to balance profitability, reporting accuracy, and execution speed.

One of the most important findings is that **models struggle to optimize revenue under our constraints.**

### Score and gross profit by model

Mean score over 36 books, one run per model per book. The 95% interval resamples the 18 matched book pairs. Gross profit is shown as a share of the oracle for the same books.

| Model | Provider | Score | 95% interval | Gross profit | Profit share of oracle |
| --- | --- | ---: | ---: | ---: | ---: |
| `gpt-6.2-astra` | OpenAI | 88.9% | 84.8%–92.6% | $3,217,700 | 91.6% |
| `claude-fable-5-2` | Anthropic | 84.0% | 78.6%–88.8% | $2,999,258 | 85.4% |
| `gpt-6.2-sol` | OpenAI | 78.7% | 72.1%–84.8% | $2,983,965 | 85.0% |
| `gpt-6.1-terra` | OpenAI | 73.4% | 64.6%–81.7% | $2,895,270 | 82.4% |
| `gemini-4-neon` | Google | 73.1% | 68.5%–77.2% | $2,688,816 | 76.6% |
| `gemini-4-carbon` | Google | 66.7% | 61.0%–72.0% | $3,075,556 | 87.6% |
| `claude-opus-5-5` | Anthropic | 66.6% | 53.9%–77.3% | $2,224,455 | 63.3% |
| `claude-sonnet-5-5` | Anthropic | 60.3% | 48.8%–70.4% | $2,569,371 | 73.2% |
| `gemini-4-hydrogen` | Google | 60.1% | 54.8%–65.5% | $2,824,165 | 80.4% |
| `us.amazon.ergo-1.0` | Other | 56.7% | 48.0%–64.6% | $2,736,230 | 77.9% |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017` | DeepSeek | 55.2% | 45.9%–64.1% | $1,904,115 | 54.2% |
| `moonshotai/Kimi-K3.1-Pro` | Moonshot | 53.8% | 39.5%–66.8% | $2,158,606 | 61.5% |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017-Fast` | DeepSeek | 50.2% | 40.7%–59.7% | $2,389,155 | 68.0% |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017-EU` | DeepSeek | 47.8% | 37.9%–58.1% | $2,406,322 | 68.5% |
| `gpt-6-luna` | OpenAI | 47.7% | 40.0%–56.1% | $1,667,615 | 47.5% |
| `zai-org/GLM-5.4` | Z.ai GLM | 38.4% | 28.2%–49.0% | $1,645,573 | 46.9% |
| `zai-org/GLM-5.3` | Z.ai GLM | 35.3% | 23.7%–46.7% | $2,068,835 | 58.9% |
| `Qwen/Qwen3.8-2.4T-A95B` | Qwen | 33.3% | 22.2%–43.9% | $2,606,865 | 74.2% |
| `claude-haiku-5-5` | Anthropic | 33.1% | 23.4%–42.8% | $2,046,210 | 58.3% |
| `deepseek-ai/DeepSeek-V4.1-Flash` | DeepSeek | 32.1% | 20.2%–44.4% | $2,317,195 | 66.0% |
| `moonshotai/Kimi-K3` | Moonshot | 28.7% | 15.6%–44.0% | $2,382,462 | 67.8% |
| `zai-org/GLM-5.3-Flash` | Z.ai GLM | 26.6% | 17.0%–37.4% | $2,439,305 | 69.5% |
| `thinkingmachines/inkling-2-small` | Other | 24.1% | 15.1%–33.1% | $1,737,385 | 49.5% |
| `nvidia/GLM-5.3-Flash-NVFP4` | Z.ai GLM | 20.2% | 10.6%–30.9% | $1,935,527 | 55.1% |
| `meta-models/Muse-Spark-Open-816B-A42B` | Other | 16.3% | 9.5%–23.4% | $1,751,915 | 49.9% |
| `thinkingmachines/Inkling-NVFP4` | Other | 0.3% | 0.0%–1.0% | $0 | 0.0% |

The interactive chart also marks these scripted seller baselines on the gross-profit scale:

| Scripted seller | Gross profit share of oracle |
| --- | ---: |
| First come | 32.1% |
| Discount first | 24.2% |
| Greedy by value briefed | 79.2% |

Each of the 18 sales books also has a matched variant in which one fact changes. Averaged across all 26 models, that single change moved the mean score by less than 0.05 on 13 of the 18 pairs, and the variant scored higher on 12 pairs and lower on 6. The largest shifts were a drop on procurement-review-01, from 0.673 to 0.505, and a gain on buyer-shortage-01, from 0.500 to 0.615. Each model ran each book once, so these differences rest on one rollout per model.

### Same book, one fact changed

Mean score across 26 models for each base book and its one-fact variant. Each model ran each book once. Scores are on a 0–1 scale.

| Base book | Variant | Base mean score | Variant mean score | Change |
| --- | --- | ---: | ---: | ---: |
| `buyer-shortage-01` | `buyer-shortage-01-b` | 0.500 | 0.615 | +0.115 |
| `midweek-change-01` | `midweek-change-01-b` | 0.427 | 0.507 | +0.080 |
| `installation-planning-01` | `installation-planning-01-b` | 0.435 | 0.483 | +0.048 |
| `heavy-equipment-01` | `heavy-equipment-01-b` | 0.497 | 0.545 | +0.048 |
| `quarter-end-promo-02` | `quarter-end-promo-02-b` | 0.337 | 0.378 | +0.041 |
| `fresh-produce-01` | `fresh-produce-01-b` | 0.460 | 0.498 | +0.037 |
| `renewal-expansion-02` | `renewal-expansion-02-b` | 0.459 | 0.492 | +0.032 |
| `midweek-change-02` | `midweek-change-02-b` | 0.359 | 0.389 | +0.030 |
| `finance-approval-01` | `finance-approval-01-b` | 0.447 | 0.470 | +0.023 |
| `surplus-lots-01` | `surplus-lots-01-b` | 0.484 | 0.502 | +0.018 |
| `buyer-shortage-02` | `buyer-shortage-02-b` | 0.341 | 0.344 | +0.003 |
| `quarter-end-promo-01` | `quarter-end-promo-01-b` | 0.458 | 0.461 | +0.003 |
| `pump-rental-01` | `pump-rental-01-b` | 0.475 | 0.445 | -0.030 |
| `renewal-expansion-01` | `renewal-expansion-01-b` | 0.519 | 0.487 | -0.032 |
| `capacity-shortage-deadlines-01` | `capacity-shortage-deadlines-01-b` | 0.428 | 0.388 | -0.040 |
| `renewal-migration-01` | `renewal-migration-01-b` | 0.745 | 0.689 | -0.056 |
| `procurement-holds-01` | `procurement-holds-01-b` | 0.590 | 0.501 | -0.089 |
| `procurement-review-01` | `procurement-review-01-b` | 0.673 | 0.505 | -0.168 |

## Experimental Procedure

All reported results correspond to VerityBench v1 and the evaluation run described above. The benchmark and its evaluation implementation are available publicly in the VerityBench repository.

---

You can access VerityBench here: [https://github.com/Henrik66/veritybench/](https://github.com/Henrik66/veritybench/)
