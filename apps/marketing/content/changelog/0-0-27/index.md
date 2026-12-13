---
version: 0.0.27
title: "Bots, Today and Dashboards: a tab each, on the computer and the iPhone"
description: >-
  OpenKumi 0.0.27 puts your bots, your day and your dashboards a tab apart: in iOS's own tab bar on the iPhone, and on a rail down the side of the computer's window. You can now ask a bot for a dashboard in its conversation, and it proposes one on a card for you to review and save; a dashboard is also set up on one screen that reads each widget as you add it, and the list shows each dashboard's first number. Superpowers such as Homey, Typefully and Todoist no longer drop their sign-in. A few things moved, as Before you update says.
seoDescription: "OpenKumi 0.0.27: Bots, Today and Dashboards as tabs, dashboards a bot proposes in chat, and sign-ins that stay."
publishedAt: 2026-12-13
intro: >-
  Hi, Kumi here. The first screen had become a pile: a greeting, cards, a banner, a link to dashboards and the next automation, all above us bots. Now we have a tab of our own, Today has one, and so do your dashboards. And if you want one of us to keep an eye on some numbers, ask: we propose the dashboard right in the conversation.
summary:
  - "**Three tabs**: Bots, Today and Dashboards, in the iPhone's tab bar and on a rail on the computer."
  - "**Today starts with who waits for you**, and its tab counts them. Automations are listed only there."
  - "**Ask a bot for a dashboard** in its conversation: it proposes one on a card, from its own reports."
  - "**Set a dashboard up on one screen**, each widget read as you add it, and see each one's first number in the list."
  - "**Superpowers stay signed in**: access is renewed before it runs out."
cover: ./today.webp
coverAlt: >-
  Today in the desktop app. On the left, the rail: Bots, Today, picked, with a 1 on it, and Dashboards, with Automations, Stats and Settings at its foot. On the page, Sunday 13 December, Good afternoon, Alex, with Kumi holding a clipboard over a bridge. Then Inbox's card, Needs you: When can the engineer come to fix the boiler? Then Your day, 2 events · 2 to-dos: Christmas market with Sam from 16:00 to 18:00 and Call Mum at 19:30, from the Personal Google Calendar, Book the passport appointment from Kumi and Sign the gym contract from Inbox. Then AI summary with Update, Good to know with a line from Kumi and one from Researcher, and Automations today, with All beside it: Plan next week's dinners at 17:00 and Check my flight at 18:00.
features:
  - id: tabs
    title: "Bots, Today and Dashboards, a tab each"
    short: Three tabs
    on: [computer, iphone]
    prs: [194]
    docs: /environments/#on-an-iphone
    docsLabel: The iPhone app, in the docs
  - id: dashboards
    title: Ask a bot for a dashboard, or set one up on one screen
    short: Dashboards from chat
    on: [bots, computer, iphone, server]
    prs: [192, 193]
    docs: /dashboards/#making-a-dashboard
    docsLabel: Making a dashboard, in the docs
data: Your data stays as it is. Updating from 0.0.26 needs no step of its own.
---

::::feature{id="tabs"}

Above the bots, the iPhone's first screen had a greeting, the cards of bots that wait for you, the Today banner, a link to Dashboards and the next automation. Each was useful, and together they pushed your bots down the screen. Now each place has a tab of its own.

- **Bots** is where the app opens: your bots, with nothing above them.
- **Today** starts with the bots that wait for you, each on a card with the button it needs, then your day and what your bots have told you. The number on its tab counts the bots that wait.
- **Dashboards**: the number on its tab counts the alerts that are open.

On the iPhone they are in iOS's own tab bar, at the foot of the screen. On the computer the sidebar is now a rail with the same three tabs, and **Automations**, **Stats** and **Settings** at its foot. On the **Bots** tab your bots are listed beside the rail; **Today** and **Dashboards** take the whole window, and **Settings** open beside the rail.

![The desktop app on the Bots tab. On the rail at the left: Alex's picture, ALPHA, then Bots, picked, Today with a 1 on it, and Dashboards, and at its foot Automations, Stats and Settings. Beside it, Bots with sort, search and +, then Kumi, Researcher, Inbox marked Needs you, Chef with a blue dot and Travel, and the channel home. On the right, Kumi's conversation: a question about Hacker News, one step, and the answer as a table of five stories.](./bots.webp "The computer: a rail with the same three tabs, and your bots beside it.")

:::phones[The iPhone's Bots and Today tabs.]
![The iPhone on the Bots tab: Bots, ALPHA and the gear, then Kumi, Researcher, Inbox with When can the engineer come to fix the boiler? and an amber dot, Chef and Travel, each with the start of what it said last, and the channel home. At the foot, the tab bar: Bots, picked, Today with a 1, and Dashboards.](./bots-iphone.webp)
![The iPhone on the Today tab: Sunday 13 December, Good afternoon, Alex, then Inbox's card, Needs you, with its question about the boiler, then Your day, 2 events · 2 to-dos: Christmas market with Sam, Call Mum, Book the passport appointment and Sign the gym contract. Then AI summary with Update, and Since 16:38, with Chef's line.](./today-iphone.webp)
:::

Automations are now listed in one place, under **Automations today** in Today, with **All** beside the heading for every automation. To take one off that list, right-click it on the computer or hold it on the iPhone and choose **Hide from Today**: it keeps running. **Show in Today**, on the automation's page, puts it back.

A bot gets a card in Today only when Today covers it (see **Customize briefing**), and a hidden bot always does. A bot with a card is no longer named again under the summary's **Needs you**.

:::try
On the iPhone, open **Today**. On the computer, right-click one of the automations under **Automations today** and choose **Hide from Today**.
:::

:::know
- **Templates** left the sidebar: choose **+** over your bots, then **Browse bot templates**.
- Pinned dashboards are no longer listed in the sidebar. **Pin** keeps a dashboard at the top of the **Dashboards** list.
:::

::::

::::feature{id="dashboards"}

A bot that writes you a report every week already has the numbers. Until now, asking it to turn them into a dashboard left a page in the conversation and nothing in **Dashboards**. Now ask, in its conversation: "Turn my weekly report into a dashboard." When it is not clear whether you want it kept, the bot asks whether to **Save in Dashboards** or **Show once in chat**. To save it, the bot proposes the dashboard on a card, with the report's latest numbers.

![Chef's conversation on the computer: Turn my weekly food report into a dashboard. Under it the question Where would you like your dashboard?, answered Save in Dashboards. Then a card, Food this week, Bot report · 2026-12-07.json · Daily at 09:00, with Food, € 104, Dinners cooked 11 and Meals out 2, and Review dashboard. Chef says: Here's a draft from Monday's report, with an alert when a week's food passes €120. Review it, and save it when it looks right.](./dashboard-chat.webp "Chef proposes a dashboard from the report it saves each Monday.")

**Review dashboard**, on the card, opens it on the screen a dashboard is set up on, with the bot's widgets, each read once. Check them and choose **Save**; the card then says **Open dashboard**. A widget can follow a report the bot saves: name a file under `files/`, or end the name in `YYYY-MM-DD.json` to follow the newest of a dated series. A report with a list of `kpis` can be followed by a label, such as `kpi:Visitors`, and its units are kept: `15.3k` shows as 15.3k.

Making one yourself takes fewer steps too. **New dashboard** opens one sheet on the iPhone, one dialog on the computer: the bot on a chip at the top, a line to say what to keep an eye on for the bot to draft, or a starter, which says whether it is ready for that bot or what it needs first. The dashboard is then set up on a screen that already looks like it: each widget is read as soon as it has what it needs, with no model. For a public feed, its numbers are listed to pick from.

![New dashboard, for Travel, on its chip: Tell me when one euro buys fewer than 0.83 pounds, and Draft it: Travel's model drafts it once, and you check every source before saving. Under Or start from: Bot activity, Ready; A number from the web, Paste a link; PostHog event, Activate PostHog; Sentry errors, Needs a key; Linear issues, Activate Linear; and Start empty.](./dashboard-start.webp "One dialog to start: the bot, what to keep an eye on, or a starter that says what it needs.")

The **Dashboards** list shows each dashboard as a card, with its first number and its last readings, the pinned ones first and an open alert above them all. **Edit**, **Pin**, **Pause** and **Archive** are in a dashboard's **⋯** menu.

![The Dashboards tab on the computer, with New dashboard at the top. Under Pinned, Trip watch, by Travel, wide: 0.8351, One euro in pounds, with a line over the week, then Travel, when it was read and +2 more. Under All, Food this week, by Chef: 104.](./dashboards.webp "Each dashboard as a card, with its first number and the pinned ones first.")

:::phones[On the iPhone: the card in Chef's conversation once the dashboard is saved, and the Dashboards tab.]
![Chef's conversation on the iPhone: Turn my weekly food report into a dashboard, the answered question Where would you like your dashboard? with Save in Dashboards, then the card Food this week, Saved in Dashboards, Open dashboard, and Chef's reply.](./chat-iphone.webp)
![The iPhone on the Dashboards tab, with + at the top. Under Pinned, Trip watch, by Travel: 0.835, One euro in pounds, with its line over the week, Travel, the time and +2 more. Under All, Food this week, by Chef: 104.](./dashboards-iphone.webp)
:::

:::try
In a conversation with a bot that writes a weekly report, ask:

> Turn my weekly report into a saved dashboard.
:::

:::know
- A check reads the report file again. It does not run the automation that writes it, so the numbers stay the same until the next report.
- A report is read up to 2 MB, from the bot's own files, and the field has to hold a number, or a number written as `1,234`, `15.3k`, `3.2%` or `65 s`.
- A **PostHog** widget now reads through the bot's PostHog superpower, in the project PostHog has open for it. Sentry is still read with a key.
:::

::::

## Fixes

- **Superpowers that lost their sign-in.** Homey stopped working an hour after signing in, and Typefully and Todoist now and then said they were no longer signed in. Access is now renewed a minute before it runs out; a renewal that fails for a moment is tried again and leaves the bot signed in; and only when the service turns the sign-in down does the superpower ask you to **Sign in again**. (#195)

:::before[The sidebar is a rail, Automations are in Today, and the iPhone waits for the 0.0.25 build]
- **On the computer**, **Bots**, **Today** and **Dashboards** are tabs on the rail at the window's left, with **Automations**, **Stats** and **Settings** at its foot. **Templates** is behind **+** over your bots, then **Browse bot templates**.
- **The next automation** is no longer over your bots. Today lists the day's automations, and **Show on Home** on an automation's page is now **Show in Today**.
- **PostHog on a dashboard**: new widgets read through the bot's PostHog superpower. A widget saved with a key keeps working, and can move to the superpower from its settings.
- **On the iPhone**, everything new comes over the air, onto the 0.0.25 build, which is still in Apple's beta review. Once TestFlight's public beta has it, install it, and this version comes with it. Until then the app you have keeps working with 0.0.27 on your computer, without the tabs.
:::

## Also in this release

- **Documentation.** Every picture in the docs was taken again with the rail, the Dashboards page has two more (a dashboard proposed in a conversation, and the list), and the docs now say that bots that wait for you stand at the top of Today.
