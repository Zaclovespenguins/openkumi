---
version: 0.0.28
title: "Live artifacts: dashboards and trackers you design with a bot, in chat"
description: >-
  OpenKumi 0.0.28 replaces dashboards with live artifacts. Ask a bot for a dashboard, a tracker or a report you want to keep, talk the design through in its conversation, and it saves the page in the new Artifacts tab, where its numbers are read again every hour, or as often as you ask, without using AI. An artifact can also keep what you enter yourself, such as a month's expenses, in its own encrypted database, on the computer and on the iPhone. The iPhone's tab bar now stays full size while you scroll. Dashboards made with 0.0.26 or 0.0.27 are no longer shown, as Before you update says.
seoDescription: "OpenKumi 0.0.28: live artifacts, dashboards and trackers a bot designs with you in chat, that stay up to date and keep what you enter."
publishedAt: 2026-12-14
intro: >-
  Hi, Kumi here. Setting up a dashboard meant a screen of widgets, one source at a time. Now you tell us what you want to see, we design the page with you in the conversation, and it stays live in Artifacts. And when the page is a tracker, it keeps what you type in, and we can't read it.
summary:
  - "**Live artifacts replace dashboards**: a bot designs the page with you in chat and saves it in **Artifacts**."
  - "**Change it by asking**, in the conversation or with **Change**. The card in the chat always opens the latest version."
  - "**Up to date without AI**: sources are read again every hour, or as often as you ask, and a failed read keeps the last numbers."
  - "**Keep records** in a tracker: entries are encrypted, with history, daily backups and export, on the computer and the iPhone."
  - "**The iPhone's tab bar** keeps all three tabs in view while you scroll."
cover: ./artifact-records.webp
coverAlt: >-
  A live artifact in the desktop app: Monthly spending, by Kumi, with Records 10, Refresh now and Change at the top. On the page, December 2026 and Add expense, then a dark green card, Available to spend, €682.61, with a bar and €517.39 spent of €1,200.00. Beside it, By category: a ring at 43% and the totals for Food, Transport, Home and Leisure. Under them, Recent expenses, 10 total: Bakery, Groceries, Train to Hamburg, Christmas lights and more, each with its category, date and amount.
features:
  - id: artifacts
    title: Ask a bot for a dashboard, and design it together in chat
    short: Live artifacts
    on: [bots, computer, iphone, server]
    prs: [197, 198]
    docs: /artifacts/#design-it-together
    docsLabel: Live artifacts, in the docs
  - id: records
    title: Keep records in an artifact, such as a month's expenses
    short: Records you enter
    on: [computer, iphone, server]
    prs: [200]
    docs: /artifacts/#keep-records
    docsLabel: Keeping records, in the docs
data: Your data stays on your computer, the dashboards from 0.0.26 and 0.0.27 included, though they are no longer shown. Updating from 0.0.27 needs no step of its own.
---

::::feature{id="artifacts"}

A dashboard used to be set up on a screen of widgets: a source for each, a number for each. But the page you have in mind is often more than a row of numbers: a budget bar, a chart by week, the three things you check every Monday. Now you describe it to a bot, the way you would to a person, and it designs the page.

Ask in a bot's conversation: "Turn my weekly food report into a live page. Show how much of my €120 budget is left, and check for a new report every day." The bot saves the page in **Artifacts** and puts a card in the conversation with **Open artifact**. You can also start from the **Artifacts** tab: pick the bot, say what you want and choose **Ask in chat**.

![Chef's conversation on the computer: Turn my weekly food report into a dashboard. Under it, a card, Food this week, Created in Live artifacts, with Open artifact, and Chef's answer: I saved Food this week in Live artifacts. It checks for your latest Monday report every day.](./artifact-chat.webp "Chef saves the page and leaves a card in the conversation.")

To talk it through first, ask for "two layout ideas before you build it": the bot shows them in the conversation, and saves the page once you have picked. To change a saved page, open it and choose **Change**, or ask the same bot in its conversation: "Move the budget above the totals." The card in the chat always opens the latest version.

![Food this week, open in Artifacts: Refresh now and Change at the top, Chef, Daily, when it was refreshed and the next refresh, then Spent on food €104, Dinners cooked 11 and Meals out 2, and Weekly budget, with a bar and €16 left of your €120 budget.](./artifact.webp "The saved page, with Refresh now and Change.")

A page reads its sources again every hour unless you ask for something else: from every five minutes to once a week, or only when you choose **Refresh now**. The computer running your bots does it, with the page closed, and without a model, so it costs no tokens. A source can be a report the bot saves in its files, a public feed, the bot's own runs and token counts, or a superpower's tool that only reads. When a read fails, the page keeps its last numbers and says so.

![New artifact on the computer: What would you like to build? Design a page with your bot in chat. Then a box, Describe a live artifact, with Chef and Ask in chat, and three examples: your automation runs and token usage, a report as an interactive page, and a personal finance tracker.](./artifact-start.webp "Start from the Artifacts tab: pick the bot and say what you want.")

:::phones[On the iPhone: the Artifacts tab, and a page with its menu open.]
![The iPhone on the Artifacts tab: Live artifacts and +, then Monthly spending by Kumi, Manual refresh, and Food this week by Chef, Daily, each with what it is for and when it was refreshed. At the foot, the tab bar: Bots, Today and Artifacts, picked.](./artifacts-iphone.webp)
![Food this week on the iPhone, with the menu beside its title open: Refresh now, with when it was refreshed and when it is next, and Change, Ask in chat.](./artifact-iphone.webp)
:::

:::try
In the conversation with a bot that writes you a weekly report, ask:

> Turn my weekly report into a live page, and check for a new one every day.
:::

:::know
- A refresh reads the sources again. It does not run an automation or a model, so a report's numbers change only when the report does. For a new report every morning, ask the bot for an automation that writes one.
- Dashboard alerts are gone. To be told when a number passes a line, ask the bot for an automation that checks it.
- After signing in to a superpower again with another account, ask the bot to connect the page's source again.
:::

::::

::::feature{id="records"}

A tracker built in chat could show a budget, but had nowhere to put the coffee you bought this morning. Now an artifact can keep records you enter: expenses, a reading list, the weights you lifted. Ask: "Build a personal finance tracker with a €1,200 monthly budget. Let me enter a description, amount, category and date for each expense."

Then choose **Records → New entry**, or the page's own button, such as **Add expense**. OpenKumi opens its own form: check the fields and choose **Save entry**. The page shows the entry at once, on the computer and on a paired iPhone.

![New entry, over Monthly spending, for Monthly spending · Expenses: Description, Christmas market; Amount in EUR, 18.50; Category, Leisure; and today's date, with Cancel and Save entry.](./artifact-entry.webp "Entries go in through OpenKumi's own form, never through the bot.")

**Records** lists every entry, to search, change or delete, even when the page has no buttons of its own. **History** shows the last 50 changes, and **Restore** opens an earlier value for you to save again. **Export** saves a collection as a CSV or JSON file.

Each artifact with records has a database of its own on the computer running OpenKumi, outside the bot's workspace. Entries, their history and up to three daily backups are encrypted. The bot designs the page and can suggest an entry on a card for you to check, but it cannot read what you saved.

:::phones[On the iPhone: Monthly spending, and an entry being written.]
![Monthly spending on the iPhone, with ⋯ beside its title: December 2026 and Add expense, Available to spend, €682.61, By category with its ring at 43%, and Recent expenses: Bakery, Groceries, Train to Hamburg and Christmas lights.](./records-iphone.webp)
![New entry on the iPhone, for Monthly spending · Expenses: Description, Christmas market; Amount in EUR, 18.50; Category, with Leisure picked; Date, 14 Dec 2026; and Save entry.](./entry-iphone.webp)
:::

:::try
Ask any bot:

> Build a personal finance tracker with a €1,200 monthly budget. Let me enter a description, amount, category and date for each expense.

Then choose **Records → New entry**.
:::

:::know
- **For private details, use the form.** What you write in the conversation goes to the model, and a suggested entry stays in the chat.
- An artifact holds up to 2,000 entries. An export is not encrypted.
- Deleting the artifact, from **Records**, deletes its entries, history and backups. Deleting its bot deletes all of that bot's artifacts.
:::

::::

## Fixes

- **The iPhone's tab bar.** Scrolling a list down shrank the bar to one round button in the corner. It now keeps **Bots**, **Today** and **Artifacts** in view the whole time. (#199)

:::before[Dashboards are now live artifacts]
- **Dashboards from 0.0.26 and 0.0.27 are no longer shown**, and their checks and alerts no longer run. They are kept on your computer, not deleted. To have one back, ask the bot that made it to build it again as a live artifact. The reports and the automations that write them are as they were.
- **The Dashboards tab is now Artifacts**, on the computer and on the iPhone.
- **On the iPhone**, everything new comes over the air, onto the 0.0.25 build from TestFlight's public beta. An older build gets nothing new until you install that one.
:::
