---
version: 0.0.31
title: "Give a bot a shell to work through your files, and get quicker answers on a call"
description: >-
  OpenKumi 0.0.31 adds Shell, a superpower you activate for one bot at a time: the bot can then run Bash-style commands, Python 3 and SQLite on copies of its files, offline and boxed in, to add up a bank export, compare two lists or pack a folder into a ZIP. On a call, a bot now looks up your to-dos and your calendar itself and answers in about ten seconds, where it used to start a subagent and take about half a minute. A bot's browser now closes after 10 minutes nobody used it, and gives its memory back.
seoDescription: "OpenKumi 0.0.31: Shell lets a bot run scripts offline on copies of its files, and calls answer to-do and calendar questions in about ten seconds."
publishedAt: 2026-12-17
intro: >-
  Hi, Kumi here. Some jobs are mostly counting: a year of bank statements, two lists to compare, a folder of receipts to sort. Activate Shell for one of us, and we write a small script for it and run it on copies of the files, offline, without asking you before every step. And when you call us to ask what is on today, we look it up ourselves now, so you hear the answer before you have put the kettle on.
summary:
  - "**Shell**: activate it for a bot, and it can run Bash-style commands, Python 3 and SQLite on copies of its files."
  - "**Offline and boxed in**: no internet, none of your computer's programs, and the originals stay as they are."
  - "**Only new results come back**, in a folder of their own, and only from a run that worked."
  - "**On a call**, a bot looks up your to-dos and calendar itself and answers in about ten seconds."
  - "**A bot's browser closes** after 10 minutes nobody used it, and opens again still signed in."
cover: ./shell.webp
coverAlt: >-
  Kumi's conversation in the desktop app. The question Which subscriptions am I paying for, and what do they cost me a year?, with the file bank-export-2026.csv attached. Under it, the step Run a command in the sandbox, and the file recurring-2026.csv. Then Kumi's answer: six subscriptions, about €1,006 a year together, in a table from Urban Gym at €418.80 a year to iCloud+ at €35.88.
features:
  - id: shell
    title: Give a bot a shell, to work through its files
    short: Shell
    on: [bots, server]
    prs: [212]
    docs: /superpowers/#shell
    docsLabel: Shell, in the docs
  - id: calls
    title: Ask about your to-dos and your calendar on a call, and hear the answer sooner
    short: Quicker answers on calls
    on: [iphone, car, bots]
    prs: [211]
    docs: /calls/#what-a-bot-can-do-on-a-call
    docsLabel: What a bot can do on a call, in the docs
data: Your data stays as it is. Updating from 0.0.30 needs no step of its own.
---

::::feature{id="shell"}

Plenty of questions come down to counting. Which subscriptions you pay for, out of a year of bank statements. Which customers are on this month's list and not last month's. A folder of receipts, sorted by month and packed into a ZIP. A bot could read the file, but adding up hundreds of rows by reading them is slow, and easy to get wrong.

Now you can activate **Shell** for a bot. The bot gets one more tool: it writes a short script, in Bash-style commands, Python 3 or SQL, and runs it on copies of the files it picks from its workspace. What the script makes comes back as new files, and the bot tells you what it found.

![Kumi's conversation in the desktop app. The question Which subscriptions am I paying for, and what do they cost me a year?, with the file bank-export-2026.csv attached. Under it, the step Run a command in the sandbox, and the file recurring-2026.csv. Then Kumi's answer: six subscriptions, about €1,006 a year together, in a table from Urban Gym at €418.80 a year to iCloud+ at €35.88, with a note that the Daily Courier went up from €7.99 to €9.99 in July.](./shell.webp "Kumi works through a year of payments, and keeps the list in a file.")

Each run starts in a fresh, empty box with copies of the files the bot picked, and nothing else. It has no internet and none of your computer's programs, and it can't install anything. The script can change the copies as it likes: your files stay as they were. Only files it writes into its `out/` folder are kept, in a new folder in the bot's files, and only when the run worked. A run that fails or is stopped saves nothing.

On the computer, click the step in the conversation to see the files the bot took, the script it ran, and what the script printed.

![The step Run a command in the sandbox, unfolded under the question: the input files/inbox/bank-export-2026.csv, then the Python script that groups the payments by payee and keeps those paid again and again for the same amount, then what came back: Exit 0, Saved 1 file, and what the script printed, eight payments with how many times each was made and what it costs now, the Daily Courier marked was 7.99.](./shell-run.webp "Unfold the step to see what the bot ran, and what came of it.")

Open **Settings → Superpowers → Shell** and press **Activate superpower** beside each bot that should have it, or find Shell on a bot's own **Superpowers** tab. It is off for every bot until you activate it.

![Your bots, on Shell's page in Settings → Superpowers: Kumi, Active. Nothing to sign in to., with Deactivate superpower; then Researcher, Inbox, Chef and Travel, each Not active, with Activate superpower.](./shell-on.webp "Shell is activated bot by bot.")

:::try
Activate **Shell** for a bot, attach a bank export or any table as a CSV, and ask:

> Which subscriptions am I paying for, and what do they cost me a year?
:::

:::know
- The bot runs its scripts without asking you before each one. That is what the box is for: the originals can't be changed, and nothing reaches the internet. Stop the bot, or deactivate Shell, to stop a run.
- What a script prints goes back to the bot, and from there to the AI provider the bot runs on, as anything else the bot reads does.
- The computer that runs the bots needs macOS or Linux, and on Linux, bubblewrap. It doesn't run on Windows.
- The first run downloads the interpreter and Python from npm, checks them and keeps them for the next time.
- A run lasts up to a minute. Each file can be up to 8 MiB, and a run takes in and saves up to 20 MB and 500 files and folders each way.
- Python has part of its standard library, `csv` and `zipfile` among it, and nothing can be installed on top.
:::

::::

::::feature{id="calls"}

"What's on my list today?" is the kind of thing you ask on a call while you put your shoes on. Until now, a bot on a call only passed work on: it started a subagent, waited for its report, and then answered that. For a list of three to-dos, that took about half a minute.

Now the bot looks up a few things itself, there and then: your to-dos and projects in **Todoist**, and your events in **Google Calendar** or **Apple Calendar**, when it has those superpowers. You hear the answer about ten seconds after you stop talking, and most of that is the bot's model thinking.

![Kumi's conversation after a call. On a call: What's on my to-do list today?, the step Todoist: find-tasks-by-date, and Kumi's answer: book the passport appointment, call the plumber about the boiler, and pick up Sam's cake before six. Then On a call: And is my afternoon free?, the step Apple Calendar: find events, and Kumi's answer: a call with Ana at two and dinner at Lina's at half past seven, free in between. Under it, the record of the call: Talked with Kumi for 1 min.](./call.webp "Asked on a call, looked up by the bot itself, and kept in the conversation.")

A call still changes nothing on a few spoken words alone. With its superpowers, a bot on a call can only read: nothing is added, changed, completed or deleted, and no mail is read. When you ask for a change, or for anything else, the bot passes it on to a subagent, as before. That subagent is now quicker too: it runs on the light model of the bot's engine, Claude Haiku on Claude Code, and reports in about three sentences, to be said. What it may do with each superpower is still what you set on that superpower's page.

:::try
Call a bot that has Todoist or a calendar, and ask:

> What's on my to-do list today?
:::

:::know
- A call needs Codex signed in with a ChatGPT plan on the computer that runs OpenKumi, for the voice, whatever the bot itself runs on.
- A look that hasn't answered within 8 seconds is stopped, and the bot passes it on to a subagent instead.
- A bot on Codex has no light model OpenKumi knows of yet, so its subagents from a call stay on the bot's own model. They still keep their report short.
:::

::::

## Fixes

- **A bot's browser.** It kept running until OpenKumi stopped, even when nobody had used it for hours: on one Mac, five bots' browsers held about 1.6 GB. Now it closes after 10 minutes nobody used it, and opens again the next time the bot browses, still signed in. It stays open while you watch it or have control of it, while the bot waits for you in it, and while the conversation or run using it is at work. A bot with **Show the browser window** on keeps its browser. (#214)
- **Starting a bot's browser while it was closing.** It could start a second Chrome on the same profile, which failed. Pressing **Stop** on a bot's page could already cause this. A start now waits until the old browser has gone. (#214)
