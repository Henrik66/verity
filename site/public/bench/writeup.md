---
title: VerityBench
subtitle: Evaluating Sales Agents Under Constraints
byline: Pranav Balakrishnan, Arsh Singh, Henrik Gombos
date: December 5, 2026
hero:
site: https://frontieraievals.com
site_name: Frontier AI Evals
---

<!--
HOW THIS FILE BECOMES THE PAGE. Comments like this one never show.
The prose is the team's write-up, as written. Figures come from data/figures.json and media/, which
`node bench/build-data-v2.mjs --page main` (in site/) rebuilds from bench/v2-eval/results.json.

FIGURES. One per line, on its own. caption="" is your caption; empty shows a [write caption] slot in dev only.
  <Figure id="env-diagram" caption="" />     The agent and the four things it answers to
  <Figure id="v1" caption="" />              Video: gpt-6.2-astra on renewal-migration-01
  <Figure id="v2-components" caption="" />   Profit, VP report, speed, gates and score per model
  <Figure id="v2-leaderboard" caption="" />  Score by model, colored and filterable by provider
  <Figure id="v2-scatter" caption="" />      Profit against VP report, point size = speed
  <Figure id="v2-pairs" caption="" />        Mean score on each base book and its one-fact variant

WRITING SLOTS
  A paragraph that is only [write here] (or [write ...]) shows as a yellow slot on localhost or with ?dev,
  and disappears in production.
-->

<figure class="demo-video">
<div class="figure-img"><iframe src="https://www.youtube-nocookie.com/embed/EzL6mrQD-48" title="Verity Bench demo video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>
<figcaption>Two minute demo. <a href="https://youtu.be/EzL6mrQD-48">Watch on YouTube</a></figcaption>
</figure>

Full results: [26 models on 36 tasks](/v2/)

You can access VerityBench here: [https://github.com/Henrik66/veritybench/](https://github.com/Henrik66/veritybench/)

**Note:** The runs for non-open-weights models here were run locally in Docker. They have been rerun in Valkyrie, but the results here reflect information from the Docker runs.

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

<Figure id="v1" caption="" />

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

<Figure id="v2-components" caption="" />

## Results

In the latest VerityBench run, 26 models completed evaluation across 36 cold-start sales tasks.

The highest-scoring model achieved 88.9/100, while the difference between the highest and lowest scores was 88.6 points.

Performance varied substantially across models, suggesting that sales-agent capability is far from uniform. The results also provide a basis for examining differences between model families and identifying where agents struggle to balance profitability, reporting accuracy, and execution speed.

One of the most important findings is that **models struggle to optimize revenue under our constraints.**

<Figure id="v2-leaderboard" caption="" />

Each of the 18 sales books also has a matched variant in which one fact changes. Averaged across all 26 models, that single change moved the mean score by less than 0.05 on 13 of the 18 pairs, and the variant scored higher on 12 pairs and lower on 6. The largest shifts were a drop on procurement-review-01, from 0.673 to 0.505, and a gain on buyer-shortage-01, from 0.500 to 0.615. Each model ran each book once, so these differences rest on one rollout per model.

<Figure id="v2-pairs" caption="" />

## Experimental Procedure

[write here: Describe model access, agent harness, system prompts, tool availability, task randomization, execution limits, repetitions, and scoring reproducibility.]

All reported results correspond to VerityBench v1 and the evaluation run described above. The benchmark and its evaluation implementation are available publicly in the VerityBench repository.

<hr class="repo-divider">

You can access VerityBench here: [https://github.com/Henrik66/veritybench/](https://github.com/Henrik66/veritybench/)
