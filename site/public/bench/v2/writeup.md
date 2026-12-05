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
  <Figure id="v1" caption="" />              Video: gpt-6.2-astra on renewal-migration-01
  <Figure id="v2-components" caption="" />   Profit, VP report, speed, gates and score per model
  <Figure id="v2-leaderboard" caption="" />  Score with 95% interval, profit share, scripted baselines
  <Figure id="v2-pairs" caption="" />        Mean score on each base book and its one-fact variant
  Data: `node bench/build-data-v2.mjs` (in site/) rebuilds data/ from bench/v2-eval/results.json.
  Add title="..." to any Figure to replace its default title. Figures are numbered in page order.

TEXT
  ## Heading            A section. Every ## also appears in the contents list (left on desktop, top menu on mobile).
  ### Subheading        A smaller heading.
  *A whole paragraph in stars* becomes an italic note.
  **bold**, *italic*, `code`, [link](https://...), lists, > pull quote, --- rule, | tables |.
  The older ```chart, ```compare, ```transcript and ```stats blocks still work (see ?demo).
-->

## Summary

<figure class="demo-video">
<div class="figure-img"><iframe src="https://www.youtube-nocookie.com/embed/EzL6mrQD-48" title="Verity Bench demo video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>
<figcaption>Two minute demo. <a href="https://youtu.be/EzL6mrQD-48">Watch on YouTube</a></figcaption>
</figure>

[write here]

## How a task works

[write here]

<Figure id="v1" caption="" />

[write here]

## What varies across tasks

[write here]

## How we grade

[write here]

<Figure id="v2-components" caption="" />

## Results

[write here]

<Figure id="v2-leaderboard" caption="" />

## Do sellers notice when facts change?

[write here]

<Figure id="v2-pairs" caption="" />

## Can sellers learn from feedback?

[write here]


## Where sellers fail

[write here]

## Limitations

[write here]

## Methodology

[write here]

