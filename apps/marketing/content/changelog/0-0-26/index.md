---
version: 0.0.26
title: "Dashboards: the numbers your bots look after, on one page"
description: >-
  OpenKumi 0.0.26 brings dashboards, on the computer and the iPhone: charts and issue lists a bot keeps for you, from its automation runs and tokens, a public feed, Linear, Sentry or PostHog, read by your computer on a schedule, with an alert when a number crosses a line and no model unless you ask for one. Today now starts with your day, the next events from your calendars and the to-dos from Todoist, and each bot writes its own lines for it. Video editing and Remotion are now one superpower, Video Studio, which also narrates, captions and works with HyperFrames; bots that had either need it switched on, as Before you update says.
seoDescription: "OpenKumi 0.0.26 adds dashboards: a bot's numbers and issues on one page, read by your computer, with alerts that need no model."
publishedAt: 2026-12-13
intro: >-
  Hi, Kumi here. Some things are worth watching all day, not only hearing about once in the morning: a price you are waiting on, how much one of us has been working, the errors coming in. Now each of us can keep a dashboard for you, and your computer keeps it up to date without asking a model. Today has your calendar and your to-dos at the top now, and each of us writes our own lines for it.
summary:
  - "**Dashboards** keep a bot's numbers and issue lists on one page, on the computer and the iPhone, read by your computer on a schedule."
  - "**Alerts** when a number crosses a line you set, with no model, and a model only when you ask it to look."
  - "**Today starts with your day**: the next events from your calendars, and to-dos from Todoist you can tick off there."
  - "**Each bot writes its own lines** for Today, and if you allow it, adds what came up in its conversation."
  - "**Video Studio** puts video editing and Remotion together, and adds HyperFrames, narration and captions."
cover: ./dashboard.webp
coverAlt: >-
  A dashboard in the desktop app: Trip watch, by Travel, set to Alert with No model on refresh, and the buttons Refresh and Edit. Under Overview, Sources and Activity & usage, 7 days is picked, beside its rule, One euro in pounds below 0.83. Three widgets: One euro in pounds, from a public JSON feed, at 0.8351 with a line over the week; Tokens, last 24 hours, at 250,290 with a line over the week; and Flight checks, 24 hours, at 3. Each says when it last read its source and how often it checks: daily at 09:00, or hourly.
features:
  - id: dashboards
    title: A dashboard for each bot, with alerts that need no model
    short: Dashboards
    on: [computer, iphone, server]
    prs: [188]
    docs: /dashboards/
    docsLabel: Dashboards, in the docs
  - id: today
    title: "Today starts with your day: events, to-dos, and a line from each bot"
    short: Your day in Today
    on: [computer, iphone, server]
    prs: [190]
    docs: /using/conversation/#your-daily-briefing
    docsLabel: Your daily briefing, in the docs
  - id: video-studio
    title: "Video Studio: one superpower to make and edit videos"
    short: Video Studio
    on: [bots, computer, server]
    prs: [189]
    docs: /superpowers/#video-studio
    docsLabel: Video Studio, in the docs
data: Your data stays as it is. Updating from 0.0.25 needs no step of its own, apart from switching Video Studio on for the bots that had Video editing or Remotion.
---

::::feature{id="dashboards"}

The briefing tells you once a day what happened. Some numbers are worth watching all day: the price of something you are waiting to buy, how much a bot has been working, the errors your app has had in the last hour, the issues open in your team. A **dashboard** keeps them on one page, up to date, for one bot, on the computer and the iPhone.

**Dashboards** is under **Today** in the computer's sidebar, and on the iPhone's first screen. **New dashboard** starts one: say what to track and choose **Suggest dashboard**, and the bot fills in the settings for you to check, or choose **Set up manually**. Each widget reads one source, as a number, a line, bars or a list:

- the bot's own **automation runs** and **tokens** over the last 24 hours;
- a number from a **public JSON** feed, such as an exchange rate;
- **Linear** issues, through the bot's Linear superpower or with an API key;
- error events in **Sentry**, and how often an event happened in **PostHog**, each with a key from the bot's secrets.

The computer that runs your bots reads each source when it is due, every 15 or 30 minutes, every hour or once a day, and draws it. No model is asked for any of that.

![Setting a dashboard up by hand, step 2 of 5, Sources, for Travel: Dashboard name Trip watch, one widget, Public JSON, with the address https://api.frankfurter.dev/v1/latest and the numeric field rates.GBP, checked Daily at 09:00. At the foot, Ask bot and Continue.](./dashboard-new.webp "Setting one up by hand: a number from a public feed, read once a day.")

With **Alert**, the dashboard also tells you when a number crosses a line you set, at or above it or below it: as a notification on the computer, and under **Dashboards** on the iPhone's first screen. Still no model. A model is asked only when you choose so: **Investigate** has the bot's model look at the readings when an alert opens, and **Bot commentary** writes two sentences after every refresh that read something. With a Linear widget read with an API key, the model may draft an issue, which goes to Linear only when you read it and choose **Create issue in Linear**.

:::phones[On the iPhone: Dashboards on the first screen, and the same dashboard.]
![The iPhone's first screen: Good morning, Alex, Inbox's card, Needs you, When can the engineer come to fix the boiler?, the Today banner, then Dashboards · 1, the strip Next 10:00 Check my flight, and a row for each bot.](./home-iphone.webp)
![Trip watch on the iPhone: Travel, Alert, No model on refresh, Refresh and Edit, Overview, Sources and Activity & usage, 7 days picked, then One euro in pounds at 0.835 with its line over the week, and Tokens, last 24 hours, at 250,290.](./dashboard-iphone.webp)
:::

:::try
Open **Dashboards** in the sidebar and choose **New dashboard**, then a bot and **Set up manually**. Give it a name, choose **Continue** twice, then **Preview** and **Save dashboard**: it counts the bot's automation runs.
:::

:::know
- A dashboard is read only while the computer that runs your bots is on. While it sleeps, the chart has a gap, and an overdue source is read once when it wakes.
- It keeps 30 days of history, at most 3,000 points per widget, and up to eight widgets with one alert rule.
- The first reading is where an alert starts: another alert needs the number to come back first.
- A public feed's address can have no query and no `#`, and the field has to hold a number.
- On the computer, an alert is a notification when **Notify me when a bot needs me** is on. On the iPhone it shows under **Dashboards** on the first screen: it is not a push notification.
- **Suggest dashboard**, **Investigate** and **Bot commentary** use the bot's own model and count toward its usage.
:::

::::

::::feature{id="today"}

Planning the day still meant opening the calendar, the task list and each conversation in turn. Now **Today** starts with **Your day**: the next two events and the first two to-dos, with how many there are in all. Select it for the whole day, with **All**, **Events** and **To-dos**.

Events come from Apple Calendar and Google Calendar, from the calendars your bots see, and to-dos from Todoist, those due today and those overdue. Select a to-do to complete it in Todoist, as the bot's **Complete tasks** setting allows: at once with **On its own**, after you confirm with **Ask me first**. After 18:00, **Your day** shows tomorrow, and what is still due today stands under **Still open today**.

![Today on a Sunday morning: Good morning, Alex, with Kumi holding a clipboard over a bridge at sunrise. Your day, 3 events · 2 to-dos, with a red line at 09:00, then Brunch with Ana from 12:30 to 14:00 at Café Fleury and Christmas market with Sam from 16:00 to 18:00 at Gendarmenmarkt, both from the Personal Google Calendar, and two to-dos, Book the passport appointment from Kumi and Sign the gym contract from Inbox. Then AI summary · 09:00 with Update, Needs you, Inbox's question about the boiler with Answer, Good to know, a line from Kumi about two hotels in Lisbon and one from Researcher, and Automations today.](./today.webp "Today now starts with your day.")

Under it, under **Needs you** and **Good to know**, each bot writes its own line or two, with its own AI provider: every morning at 7, as before, or when you choose **Summarize now**. What a bot says after that comes under **Since** and the time. Your main assistant's picture changes with the time of day, and with what waits for you.

**Include recent chats and notes**, in **Customize briefing**, gives each bot more to go on: the last messages of its conversation, its instructions and its notes. With it, **To-dos and events from chats** lets a bot add to **Your day** what came up there, such as the gym contract Inbox said needs your signature. **Include recent chats and notes** is off until you switch it on.

![Your day in full: All, Events and To-dos. Events · 4: Run by the canal from 08:00 to 08:45, greyed as it is over, Brunch with Ana, Christmas market with Sam and Call Mum at 19:30, each from the Personal Google Calendar. To-dos · 2: Book the passport appointment, from Kumi, and Sign the gym contract, from Inbox.](./today-agenda.webp "The whole day, with what came up in the conversations.")

:::phones[Today on the iPhone.]
![Today on the iPhone: Sunday 13 December, Good morning, Alex, then Your day with the brunch, the Christmas market and the two to-dos, AI summary with Update, Needs you with Inbox's question, and Good to know.](./today-iphone.webp)
:::

:::know
- The calendars and Todoist are read while Today is open, every five minutes, and are never sent to a model.
- Each bot's lines are one request to that bot's AI provider, with a light model when it has one, for each bot with a request or a reply from the past day. With recent chats included, every bot you include is asked. Each counts toward your plan or usage like any other request.
- **Listen** and **Spoken briefing** are gone.
:::

::::

::::feature{id="video-studio"}

Making one video took two superpowers: Video editing to cut it, Remotion to animate it. **Video Studio** is one, activated once per bot, for everything from a quick trim to an animated product demo. The bot plans the script and the shots, cuts and joins clips with ffmpeg, animates scenes, narrates with a voice that runs on your computer, times the captions to the words, mixes music and lowers it under speech, and checks the finished video before it gives it to you.

It animates with **Remotion**, React components as before, or **HyperFrames**, HTML and CSS. **Video renderer**, on the bot's Video Studio page on the computer or the iPhone, picks the one new projects use. Name the other in a request to use it for one video. Changes to a project always use the renderer it was made with.

![Video Studio for Kumi: Video creation and editing on your computer, from a quick cut to an animated product demo, Active. Nothing to sign in to. Video renderer: Remotion, Animate React components with frame-by-frame control, picked, and HyperFrames, Animate HTML and CSS in a local browser. For new projects. Name a different renderer in chat to use it for just one video. Then what it does, and things to try.](./video-studio.webp "One superpower, and the renderer a bot uses for new videos.")

:::try
With Video Studio active for a bot, ask it:

> Make a 15-second video counting down to our Lisbon trip, with a narrated title and music that drops when the voice speaks.
:::

:::know
- On a Mac or on Linux. Not on Windows. On Linux the renderers need glibc 2.35 or later, and bubblewrap.
- Each program is downloaded the first time it is needed: ffmpeg, a browser to render in, the renderer and the voice.
- Each run is boxed in to the bot's files and cannot reach the internet. Whatever a video uses has to be in the bot's files first.
- It does not transcribe recordings: captions for speech you already have need their times.
- Remotion is free for individuals and companies of up to three people. A larger company needs one of its licences.
:::

::::

:::before[Video Studio replaces Video editing and Remotion, Today's lines come from each bot, and the iPhone waits for the 0.0.25 build]
- **Video Studio.** A bot that had **Video editing** or **Remotion** has neither after updating: open its **Superpowers** and activate **Video Studio**. The projects and videos it made stay in its files.
- **Today.** The paragraph your main assistant wrote every morning is now a line or two from each bot, written with each bot's own AI provider. To change the time, open **Today**, then **Customize briefing**, and set **Briefing time**; to stop it, choose **No schedule** under **AI summary**. **Listen** and **Spoken briefing** are gone.
- **On the iPhone**, everything new comes over the air, onto the 0.0.25 build, which is still in Apple's beta review. Once TestFlight's public beta has it, install it, and this version comes with it. Until then the app you have keeps working with 0.0.26 on your computer, without Today and Dashboards.
:::
