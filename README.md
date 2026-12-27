<div align="center">

<img src="docs/banner.svg" alt="Strata. Learning, laid down in layers." width="100%">

[![CI](https://github.com/Henilt31/strata/actions/workflows/ci.yml/badge.svg)](https://github.com/Henilt31/strata/actions/workflows/ci.yml)
![framework](https://img.shields.io/badge/framework-Next.js_16-000000)
![ui](https://img.shields.io/badge/ui-React_19_+_Tailwind_v4-4a88d0)
![language](https://img.shields.io/badge/language-TypeScript-3178c6)
![analysis](https://img.shields.io/badge/analysis-Python-c98524)
![storage](https://img.shields.io/badge/storage-JSONL_+_git-d9614a)
![database](https://img.shields.io/badge/database-none-74827e)
![external AI](https://img.shields.io/badge/external_AI-none-1f9e8a)
[![license](https://img.shields.io/badge/license-MIT-75a02f)](LICENSE)

**Turn any Markdown outline into a daily plan, recall what you learned before it fades,<br>and keep every step as a real git commit you own.**

[![Get started](https://img.shields.io/badge/Get_started-14211f?style=for-the-badge)](#get-started)
[![How it works](https://img.shields.io/badge/How_it_works-1f9e8a?style=for-the-badge)](#how-it-works)
[![Write a roadmap](https://img.shields.io/badge/Write_a_roadmap-c98524?style=for-the-badge)](#write-a-roadmap)
[![Keep it private](https://img.shields.io/badge/Keep_it_private-d9614a?style=for-the-badge)](#privacy-and-access)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/today-dark.png">
  <img src="docs/today.png" alt="The Today page: a plan that fits the hour available, beside a core sample where each coloured layer is a day of study">
</picture>
<p align="center"><sub>Screenshots show generated sample data. Your copy starts empty.</sub></p>

## What is Strata?

Strata is a learning tracker for one person. You give it a roadmap, it plans each day around the time you have, and every task you finish settles into a **core sample**: a column of rock where each layer is a day of study. Thickness is time, pattern is topic, and layers fade as you forget what is in them. Recall something and its layer comes back.

- **Plans that fit your day.** Set the minutes you have for each weekday. Missed days never pile up as overdue work, and rest days never break a run.
- **Recall before you forget.** Finished tasks and practice problems return on a schedule taken from a forgetting curve.
- **Roadmaps in plain Markdown.** Any outline works. Move or reword a task and your progress goes with it.
- **Nothing is ever overwritten.** Every action is one line in a ledger and one git commit. Anything can be undone, including an undo.
- **Statistics that know when to stay quiet.** Forecasts and patterns appear only once your own data can support them.
- **Yours alone.** No account, no database, no analytics, no AI service. It runs on your computer.

## Contents

[Get started](#get-started) · [Tour](#tour) · [How it works](#how-it-works) · [Write a roadmap](#write-a-roadmap) · [Recall](#recall) · [Depth and finds](#depth-and-finds) · [Insights](#insights) · [Green squares](#green-squares-on-github) · [Badges](#badges-for-your-profile) · [Privacy](#privacy-and-access) · [Configuration](#configuration) · [Hosting](#hosting) · [Project layout](#project-layout) · [Development](#development)

## Get started

You need [Node.js](https://nodejs.org) 20.9 or newer, [git](https://git-scm.com), and [Python](https://www.python.org) 3.9 or newer (standard library only, used for forecasts).

```bash
git clone https://github.com/Henilt31/strata.git
cd strata
npm install
npm run build
npm start
```

Open **http://127.0.0.1:4242**, then pick a starter roadmap or paste your own.

## Tour

| Page | What you do there |
|---|---|
| **Today** | Work through a plan that fits your time, beside your core sample |
| **Roadmaps** | Read them as a list or a dependency map, and edit them with a live preview |
| **Recall** | Explain what is fading, then grade yourself |
| **Practice** | Log problems from anywhere and see which patterns still need help |
| **Journal** | Review the day in a minute and the week in five |
| **Insights** | Study time, calendar, tracks, finish forecast, and what goes together |
| **Finds** | 16 fossils to unearth, and how deep you have dug |
| **Library** | Links worth keeping, plus every reference in your roadmaps |
| **Ledger** | The full history with its commit hashes, undo, and export |
| **Settings** | Weekly time, time zone, badges, and your git remote |

A timer sits in the sidebar on every page.

<table>
<tr>
<td width="50%"><img src="docs/map.png" alt="Dependency map of a roadmap with finished, open and locked tasks"><br><sub><b>Map.</b> Curves show which task unlocks which.</sub></td>
<td width="50%"><img src="docs/finds.png" alt="Finds page with coloured ammonite fossils for milestones reached and outlines for those still buried"><br><sub><b>Finds.</b> Each milestone is its own species, drawn from a spiral.</sub></td>
</tr>
</table>

## How it works

<img src="docs/flow.svg" alt="A finished task passes the owner check and validation, is appended to the ledger as one line, and becomes one git commit, optionally pushed to a private GitHub repository. A reducer replays every event to compute depth, rhythm, plan, recall, charts and finds." width="100%">

The ledger is the only thing Strata stores. Points, runs, schedules and charts are computed from it on every read, so they cannot drift apart or be counted twice.

```text
ledger/                  its own git repository, never part of this one
└── events/
    ├── 2026-12.jsonl    one line per action
    └── 2027-01.jsonl
```

- **Simultaneous actions are safe.** Writes go through one queue: read, check, append, commit.
- **A crash costs at most one line.** Each entry is flushed to disk before git runs, and an unreadable line is skipped and reported instead of blocking the rest.
- **Changing the rules is fair.** Decide that deep tasks are worth more, and your whole history is re-valued the same way.

## Write a roadmap

A bare list is a valid roadmap. Every mark below is optional.

```markdown
---
start: 2027-01-04
---
# Learn Rust
> Read real Rust code without fear.

## Foundations #language
### Ownership
- Read about ownership and borrowing ~30m !light ^own [The Book](https://doc.rust-lang.org/book/)
- Write a linked list without help ~2h !deep after:own
```

| Mark | Meaning | If left out |
|---|---|---|
| `~45m`, `~2h` | Time estimate | 40 minutes |
| `!light`, `!steady`, `!deep` | Effort | Steady |
| `#topic` | Track, on a task or a whole heading | General |
| `^name` | Names a task, so progress survives any rewording | Matched by its wording |
| `after:name` | Locked until that task is finished | Open |
| `[label](https://…)` | Reference shown beside the task | None |

Before you save an edit, the preview tells you which tasks are kept, reworded, new or removed. Dependency loops are reported and broken rather than locking you out. Three original roadmaps in [`starters/`](starters) show the format: backend, algorithms, and data analysis.

## Recall

Each memory has a *stability* `S`: the number of days until you would recall it nine times out of ten. The chance of recalling it after `t` days follows the power curve popularised by FSRS:

```text
R(t) = 1 / (1 + t / 9S)
```

How sure you feel when you finish a task sets the first `S`. Each recall then adjusts it, and remembering something you had nearly lost strengthens it the most. By default, things come back when `R` reaches 90%. This is a compact model and is not fitted to your data the way full FSRS is.

## Depth and finds

Work is measured in metres. Tasks earn 4, 8 or 14 for light, steady or deep effort, and you can change those values. Practice, recall and open study earn smaller amounts. As you go deeper you pass through 19 real divisions of geological time, from the Holocene to the Tonian.

## Insights

<img src="docs/insights.png" alt="Insights page with study time per week and a calendar of study days">

- **Finish dates** come from replaying randomly chosen weeks of your own history 1,000 times. You see the most likely date and the range covering 8 in 10 outcomes. Needs 10 days of history.
- **What goes together** tests pairs such as sleep and focus with Spearman's rho, a permutation test, and a Holm correction for testing several at once. Needs 14 reviewed days. A clear link still does not prove cause.

## Green squares on GitHub

Your ledger is an ordinary git repository, so its commits can count on your contribution graph:

1. Create an empty **private** repository on GitHub. Your ledger contains your journal.
2. In **Settings → Git**, paste its address and choose **Push now**, or turn on pushing after every entry.
3. Check that the author email shown there belongs to your GitHub account.
4. On your GitHub profile, turn on private contributions to show the squares without the contents.

## Badges for your profile

Four SVG badges are available at `/badge/core.svg`, `/badge/rhythm.svg`, `/badge/depth.svg` and `/badge/progress.svg`. Each is off until you turn it on, and shows totals only, never titles or journal text. To embed them elsewhere, Strata has to be [hosted](#hosting) somewhere public.

## Privacy and access

- **On your computer:** with no passphrase set, Strata answers only requests addressed to localhost.
- **On a server:** set `STRATA_PASSPHRASE`. Every private page and API then needs a signed, http-only session, and repeated wrong attempts are throttled.
- **Writes** are accepted only from Strata's own pages and checked against a strict schema.
- **This repository holds no personal data.** `ledger/` is ignored by git here.

## Configuration

Everything is optional. See [`.env.example`](.env.example).

| Variable | Purpose |
|---|---|
| `STRATA_PASSPHRASE` | Required before exposing Strata beyond localhost. 12 or more characters |
| `STRATA_DATA` | Where the ledger lives. Defaults to `./ledger` |
| `STRATA_PYTHON` | Python command for forecasts. Defaults to `python` on Windows, `python3` elsewhere |

## Hosting

Strata writes to disk and runs `git`, so it needs a machine with permanent storage: your own computer or a small server, behind HTTPS. **Serverless hosts such as Vercel do not work today**, because they have no permanent disk. Storage through the GitHub API would make that possible and is the main idea for a future version.

## Project layout

| Path | What it holds |
|---|---|
| [`engine/`](engine) | Pure logic: events, Markdown compiler, reducer, memory, schedule, stats |
| [`server/`](server) | Ledger, git, access control, and the bridge to Python |
| [`analysis/`](analysis) | Forecasts and associations in Python |
| [`app/`](app), [`components/`](components) | Interface and API routes |
| [`starters/`](starters) | Roadmaps to begin with |
| [`tests/`](tests) | Engine and server tests, run against real temporary git repositories |

## Development

```bash
npm run dev          # http://127.0.0.1:4242 with live reload
npm test             # engine and server
npm run test:py      # statistics
npm run typecheck
```

To try things without touching your own record, point `STRATA_DATA` at another folder.

## License

[MIT](LICENSE)
