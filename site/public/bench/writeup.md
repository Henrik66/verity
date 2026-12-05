---
title: Verity Bench
byline: Frontier AI Evals Revenue Track | Pranav Balakrishnan, Arsh Singh, Henrik Gombos.
date:
hero:
site: https://frontieraievals.com
site_name: Frontier AI Evals
---

<!--
HOW THIS FILE BECOMES THE PAGE. Comments like this one never show.
To see every component rendered, open the page with ?demo on the end (it reads demo/demo.md).

TOP BLOCK
  title    The headline.
  byline   The line under it.
  date     Shown small above the headline. Leave empty to hide.
  hero     Optional image or video (.mp4) shown wide under the headline. Put the file in this folder.

TEXT
  ## Heading            A section. Every ## also appears in the contents list on the left.
  ### Subheading        A smaller heading.
  *A whole paragraph in stars* becomes an italic note, the kind that explains a figure.
  **bold**, *italic*, `code`, [link](https://...), lists, > pull quote, --- rule.
  ![alt](image.png)     A wide image.
  | a | b |             A table.

BIG NUMBERS
  ```stats
  Label | Value
  ```

CHART (bar, line or scatter). Each "tab:" adds a pill above the card. Click legend items to hide series.
  ```chart
  type: bar
  title: Gross profit per book
  unit: %                (or prefix: $)
  caption: One italic line under the chart.
  tab: First view
  | Model | Without reasons | With reasons |
  | Model A | 41 | 55 |
  tab: Second view
  | ... |
  ```
  type: line    first column is the x label, other columns are series.
  type: scatter one row per point: | Series | x | y | optional note |. Points of a series are joined.
                Also: x: and y: axis titles, xprefix: $, min:, max:, dashed: Series name, lines: no.
  Bars: the last series is white and the others grey, or name one with highlight:.

SIDE BY SIDE (images, or .md/.txt files shown as documents). Each "tab:" is a pill.
  ```compare
  tab: Account 07
  Without reasons: a-1.png, a-2.png
  With reasons: report-b.md
  caption: What we gave both models, in italics under the panels.
  ```

CONVERSATION. The first speaker sits left, the second right. "Action:" lines show as tool calls, "> text" as a centred aside.
  ```transcript
  tab: Account 07
  title: Halden Freight
  Seller: ...
  Buyer: ...
  Action: quote.submit(...)
  > The buyer never states its budget.
  ```
-->

Writeup to come.
