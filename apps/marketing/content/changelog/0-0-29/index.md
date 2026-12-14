---
version: 0.0.29
title: "Today on the computer: your day as a line, beside what your bots have told you"
description: >-
  OpenKumi 0.0.29 lays out Today on the computer for a wide window: your day as a line, with your events and your bots' automations at their times, then what your bots have told you beside your to-dos. Each live artifact's tile now leads with one number, how it changed and a small chart, on the computer and on the iPhone. A page made from a report reads a new one as soon as it is saved, and Refresh now offers to run the automation that writes it. The rail now says whose bots you see and on which computer, with Automations and Stats as tabs on it, and Before you update says what happens once after updating.
seoDescription: "OpenKumi 0.0.29: Today on the computer with your day as a line, live artifact tiles that lead with a number, and a rail that says whose bots."
publishedAt: 2026-12-14
intro: >-
  Hi, Kumi here. On a big screen, Today used to look like a phone stretched wide. Now your whole day fits on one line, with our automations on it as our faces, and what we've told you sits next to your to-dos. And your artifacts show their number on the outside, so you know before you open one.
summary:
  - "**Today on the computer** shows your day as a line: your events, and your bots' automations as their faces at their times."
  - "**What your bots told you** sits beside your to-dos, under counts that take you to what needs you."
  - "**Each artifact's tile** leads with one number, how it changed and a small chart, on the computer and the iPhone."
  - "**New reports show on their own**, and **Refresh now** offers to run the automation that writes one."
  - "**The rail says whose bots these are** and on which computer, and **Automations** and **Stats** are tabs on it."
cover: ./today.webp
coverAlt: >-
  Today in the desktop app, with Today picked on the rail and a 1 on its tab. At the top, Monday 14 December, Good afternoon, Alex, and three counts: 1 needs you, 2 events and 2 to-dos, beside Kumi with a clipboard over a bridge. Under it, Your day as a line from 07 to 23 with a red line at 14:39: Christmas market with Sam from 16:00 to 18:00, Call Mum from 19:30 to 20:00, Check my flight and Morning briefing ticked at 14:38, and Check my flight next at 16:00. Then From your bots, with Inbox's question about the boiler under Needs you and a line each from Kumi and Researcher under Good to know, and beside it To-dos: Book the passport appointment from Kumi and Sign the gym contract from Inbox.
features:
  - id: today
    title: See your day as a line on the computer, beside what your bots have told you
    short: Today on the computer
    on: [computer]
    prs: [204]
    docs: /using/conversation/#your-day
    docsLabel: Your day, in the docs
  - id: tiles
    title: Each artifact leads with its number, how it changed and a small chart
    short: Artifact tiles
    on: [bots, computer, iphone]
    prs: [205]
    docs: /artifacts/#the-number-on-each-tile
    docsLabel: The number on each tile, in the docs
  - id: reports
    title: New reports show on their own, and Refresh now offers to run the automation that writes one
    short: Pages made from reports
    on: [bots, computer, iphone, server]
    prs: [203]
    docs: /artifacts/#pages-made-from-reports
    docsLabel: Pages made from reports, in the docs
  - id: rail
    title: The rail says whose bots you see and on which computer, and Automations and Stats are tabs
    short: The rail and Settings
    on: [computer]
    prs: [202, 206]
    docs: /environments/#environments
    docsLabel: Environments, in the docs
data: Your data stays as it is. Updating from 0.0.28 needs no step of its own.
---

::::feature{id="today"}

Today on the computer was the iPhone's page in a wider window: one column, with your day folded into a card and the day's automations in a list at the bottom. On a screen that size, you want to see the whole day at once, and what your bots have to say next to what you have to do.

Now the top of **Today** counts what needs you, your events and your to-dos: select one to go to it. Under it is **Your day**, as a line from 07:00 to 23:00, longer when something starts earlier or ends later. Each event from your calendars is a block at its time. Each automation that runs today is its bot's face at its time, ticked once it has run. A red line shows the time now.

![Your day on the computer: a line from 07 to 23 with a red line at 14:39. Christmas market with Sam from 16:00 to 18:00 and Call Mum from 19:30 to 20:00 as blocks; Check my flight and Morning briefing ticked at 14:38 with their bots' faces; and Check my flight next at 16:00. At the top right, As a list.](./today-line.webp "Your day: events as blocks, and each automation as its bot's face at its time.")

Select an event to see where it came from, or a face to open its automation. **As a list** shows the same as rows, and **As a timeline** goes back; the computer remembers which you chose. Under the line, **From your bots** has the AI summary, with the bots that need you first, and beside it your to-dos, under **Overdue** and **Today**. After 18:00 the line shows tomorrow, and the runs still to come tonight are listed under it, unless you switch **Show tomorrow after 18:00** off.

:::try
Choose **Today** on the rail, then **As a list** and **As a timeline** to see the same day both ways.
:::

:::know
- This is the computer's Today. The iPhone keeps its own, with **Your day** as a card and **Automations today** as a list.
- Watches, automations an app's calls start, and anything that runs more often than once an hour are not on the line. An automation that failed or was missed in the past day, or is still running from earlier, is listed under it.
- In a narrow window the line keeps its width and scrolls sideways, starting two hours before now.
:::

::::

::::feature{id="tiles"}

A list of artifacts used to be a list of titles and descriptions. To know how a page was doing, you had to open it. Now each tile in **Artifacts** leads with the number you would look for first: how much you spent this week, the cheapest fare, the visitors today. Beside it, how much it changed since the period before, in green when that is good news and in red when it is not, and under it a small chart in the bot's colour.

![Live artifacts on the computer, three tiles side by side. Flights to Lisbon by Travel: €168, down 9% in green, cheapest return fare, Daily, over a falling green line. Monthly spending by Kumi: Track expenses by category and see what's left of a €1,200 monthly budget, Manual refresh. Food this week by Chef: €104, up 18% in red, spent on food this week, Daily, over a bar for each of the last fourteen days, the last seven darker.](./artifacts.webp "Each tile leads with its number; a tracker says what it is about.")

The bot picks the number while it designs the page, usually what you said matters most. To show something else, ask it in the conversation: "Show the meals out on the tile instead." It changes only the tile and leaves the page as it is. A page with no data sources, such as a tracker, shows its description instead, and so does a page whose number is missing from the data after a refresh.

:::phones[On the iPhone: the Artifacts tab, with the same three tiles.]
![The iPhone on the Artifacts tab: Live artifacts and +, then Flights to Lisbon by Travel, €168, down 9%, cheapest return fare, over a falling line; Monthly spending by Kumi with its description; and Food this week by Chef, €104, up 18%, spent on food this week, over its bars. At the foot, the tab bar with Artifacts picked.](./artifacts-iphone.webp)
:::

:::try
Open **Artifacts**. On a page you already have, ask its bot in the conversation:

> Show this week's total on the tile instead.
:::

:::know
- The number is read again with every refresh, without a model.
- Choosing it uses the bot's model once: while it designs the page, or, for a page saved before this release, once after updating (see Before you update). It is shown the names of the page's data, and values only from the bot's own reports.
:::

::::

::::feature{id="reports"}

Many artifacts are made from a report: a file a bot saves, often from an automation that collects the numbers with its model. Until now a page read its report on its own schedule, so a page that checked on Monday at 07:00, for an automation that writes at 09:00, stayed a week behind. And **Refresh now** only read the same file again, which brought nothing new.

Now a page reads a new report within about 20 seconds of it being saved, whatever its own schedule. It shows when its report was saved and, when an automation writes it, when the next one is due. On a page made from a report, **Refresh now** asks first: **Run "…"** starts the automation that writes the report, and the page updates by itself once the new one is saved; **Just refresh** reads the report and any live sources again.

![Get new data?, over Food this week: This page shows a report saved 02:40 PM. Refresh only reads it again. For new data, run the automation that writes it. That uses Chef's model and can take a few minutes. Then Cancel, Just refresh and Run "Weekly food report".](./artifact-refresh.webp "Refresh now on a page made from a report: run the automation, or read the report again.")

:::phones[On the iPhone: the page's menu, with when the report was saved, and the same question.]
![Food this week on the iPhone with its menu open: Refresh now, Report saved 2:40 PM, Next report Dec 21 at 8:00 AM; and Change, Ask in chat.](./menu-iphone.webp)
![Get new data? on the iPhone, over Food this week, with Run "Weekly food report", Just refresh and Cancel.](./refresh-iphone.webp)
:::

:::try
On a page made from a report that an automation writes, choose **Refresh now**, then **Run "…"**.
:::

:::know
- Running the automation uses the bot's model, like any run, and can take a few minutes.
- The page finds the automation by the report's folder named in its prompt, such as `files/reports/weekly/`. Bots now name it when they make one. If yours doesn't, the question says to ask the bot in chat for new data.
- On the iPhone, pulling the page down only reads the sources again.
:::

::::

::::feature{id="rail"}

With bots on two computers, or two people's bots on one, the top of the rail showed only a picture: to know whose bots you were looking at, and where, you opened its menu. Now it says who, and on which computer: on a Mac, by the name it has in **System Settings › General › About**. Its menu lists people under the computer their bots are on, so with a second computer paired, you see who is where.

![The switcher at the top of the rail, open: under Alex's MacBook Air, this Mac, Alex, ticked, and Sam; Add a person; and Connect to another computer.](./switcher.webp "The switcher, by computer.")

**Automations** and **Stats** are now tabs on the rail, under **Artifacts**, and **Settings** is alone at its foot, with the arrow for an update over it when there is one. Settings open beside the rail, which stays as it is with **Settings** lit: any of its tabs, or Esc, takes you back out. Whose settings they are follows the switcher at the top of the rail, and beside some of the pages a count says how many there are: models connected, bots, and superpowers your bots have.

![Settings beside the rail on the computer: the rail with Alex on Alex's MacBook Air at its top and Settings lit at its foot; then Settings, a search box, Alex's pages with counts beside Providers (1), Bots (5) and Superpowers (4), and This app's pages; Providers is open, with Claude Code signed in on the Max plan.](./settings.webp "Settings, beside the rail, for whoever the rail's top shows.")

:::try
Choose **Settings** at the foot of the rail, then **Bots** on the rail to go back.
:::

:::know
- A computer paired before this release keeps the name it was given then. Rename it in **Settings → Environments**.
- To give this computer another name everywhere, set `OPENKUMI_COMPUTER_NAME` before OpenKumi starts.
:::

::::

## Fixes

- **Pages made from reports.** A page that checked on its own schedule could read its report shortly before the automation wrote a new one, and stay a period behind. It now reads a new report within about 20 seconds. (#203)
- **A weekly artifact** said "Every 168 hours" under its title. It now says "Weekly", and "Every 2 days" and so on for the rest. (#205)
- **Bots' hats on artifact tiles** were cut off at the top. They now show whole. (#205)

:::before[Once after updating]
- **Each live artifact you already have gets its number once.** About a minute after the server starts, the bot that made each page picks its tile's number, with one short request to its model per page. It is counted in **Stats**, like any other use. A page without data sources is left as it is.
- **Automations and Stats are tabs on the rail** now, and **Settings** is alone at its foot.
- **On the iPhone**, everything new comes over the air, onto the 0.0.25 build from TestFlight's public beta. An older build gets nothing new until you install that one.
:::

## Also in this release

- **Documentation.** Every picture is taken again with the new rail, and the Live artifacts page shows the tiles and the question **Refresh now** asks. (#207)
