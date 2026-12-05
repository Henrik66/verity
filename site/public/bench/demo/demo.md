---
title: Component demo
byline: Every number on this page is example data, so the layout can be checked before the real writeup exists.
date: Example
---

This page shows each component the writeup can use. The real page reads writeup.md; this one reads demo/demo.md. Paragraphs sit in a narrow column, and figures break out wider when they need to.

## Charts

```stats
Example metric | 123
Another example | 45%
A third example | $6.7k
```

```chart
type: bar
unit: %
caption: Example caption. Click a legend item to hide a series, hover a bar to read it.
tab: Bar example
| Item | Series A | Series B |
| Item one | 41 | 55 |
| Item two | 48 | 61 |
| Item three | 37 | 52 |
| Item four | 44 | 50 |
tab: Line example
type: line
x: Round
| Round | Series A | Series B |
| 1 | 30 | 31 |
| 2 | 34 | 39 |
| 3 | 36 | 46 |
| 4 | 37 | 51 |
| 5 | 38 | 55 |
```

*An italic note under a figure, for the details a reader might want.*

```chart
type: scatter
title: Scatter example
x: Cost per book
y: Score
xprefix: $
unit: %
dashed: Series B
caption: Example caption for a scatter chart.
| Series | Cost | Score | Note |
| Series A | 1 | 62 | low |
| Series A | 2 | 70 | medium |
| Series A | 4 | 76 | high |
| Series B | 5 | 58 | low |
| Series B | 8 | 64 | medium |
| Series B | 12 | 69 | high |
| Series C | 18 | 61 | |
```

## Side by side

```compare
tab: Example one
Copy A: doc-a.md
Copy B: doc-b.md, doc-b2.md
caption: An italic note under the panels, explaining what both sides were given.
tab: Example two
Copy A: doc-b2.md
Copy B: doc-a.md
```

## Conversation

```transcript
tab: Example one
title: Example account
Seller: An example question from the seller.
Buyer: An example answer from the buyer, which can run over several lines when it needs to.
Action: example.call(argument="value")
> An example aside, centred under the exchange.
tab: Example two
Seller: A second example question.
Buyer: A second example answer.
```

## Tables and quotes

| Example | Value | Change |
|---|---|---|
| Row one | 12 | +3% |
| Row two | 34 | -1% |

> An example pull quote, set larger than the body text.
