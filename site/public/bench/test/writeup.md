---
title: Verity Bench
subtitle:
byline: Frontier AI Evals Revenue Track | Pranav Balakrishnan, Arsh Singh, Henrik Gombos.
date: December 5, 2026
hero: v1-loop
site: https://frontieraievals.com
site_name: Frontier AI Evals
---

<!--
HOW THIS FILE BECOMES THE PAGE. Comments like this one never show.
All prose lives in this file. Figures, videos and the replay are drawn from data/figures.json and media/,
which `npm run figures` (in site/) rebuilds from bench/findings.md and the run outputs.
To see every older component rendered, open the page with ?demo on the end (it reads demo/demo.md).

TOP BLOCK
  title     The headline.
  subtitle  One line under the headline. Empty shows a [write subtitle] slot in dev and nothing in production.
  byline    The authors line.
  date      Shown small above the headline. Leave empty to hide.
  hero      v1-loop plays the first seconds of video V1, muted and looping. Or an image or .mp4 file in this folder.

WRITING SLOTS
  [write here]          A paragraph that is only this marker shows as a yellow slot on localhost (or with ?dev)
                        and disappears in production (or with ?prod). Replace it with your text.

FIGURES. One per line, on its own. caption="" is your caption; empty shows a [write caption] slot in dev only.
  <Figure id="profit-by-model" caption="" />      Gross profit per model as % of oracle, with baselines
  <Figure id="scenario-breakdown" caption="" />   Model x book heatmap; click a cell for its episodes
  <Figure id="paired-variants" caption="" />      The same model on the two hard books (two vs three slots)
  <Figure id="feedback-experiment" caption="" />  Outcome only vs outcome + buyer reason, plus notepad excerpts
  <Figure id="failure-modes" caption="" />        Failing runs per model and category; click for episodes
  <Figure id="score-components" caption="" />     Six score components for every full-book run
  <Figure id="vp-audit" caption="" />             Quote outcomes, rationale audit, VP reconciliation
  <Figure id="smoke-scores" caption="" />         All 27 models on the two-account smoke fixture
  <Figure id="episode-replay" caption="" />       The interactive replay (play, scrub, speed, episode picker)
  <Figure id="v1" caption="" />  <Figure id="v2" caption="" />  <Figure id="v3" caption="" />   Videos
  Add title="..." to any Figure to replace its default title. Figures are numbered in page order.

TEXT
  ## Heading            A section. Every ## also appears in the contents list (left on desktop, top menu on mobile).
  ### Subheading        A smaller heading.
  *A whole paragraph in stars* becomes an italic note.
  **bold**, *italic*, `code`, [link](https://...), lists, > pull quote, --- rule, | tables |.
  The older ```chart, ```compare, ```transcript and ```stats blocks still work (see ?demo).
-->

## Summary

[write here]

## How a task works

[write here]

<Figure id="v1" caption="" />

[write here]

<Figure id="episode-replay" caption="" />

## What varies across tasks

[write here]

<Figure id="scenario-breakdown" caption="" />

## How we grade

[write here]

<Figure id="score-components" caption="" />

<Figure id="vp-audit" caption="" />

## Results

[write here]

<Figure id="profit-by-model" caption="" />

## Do sellers notice when facts change?

[write here]

<Figure id="paired-variants" caption="" />

<Figure id="v2" caption="" />

## Can sellers learn from feedback?

[write here]

<Figure id="feedback-experiment" caption="" />

<Figure id="v3" caption="" />

## Where sellers fail

[write here]

<Figure id="failure-modes" caption="" />

## Limitations

[write here]

## Methodology

[write here]

<Figure id="smoke-scores" caption="" />
