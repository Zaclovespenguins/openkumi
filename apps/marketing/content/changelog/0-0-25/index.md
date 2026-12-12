---
version: 0.0.25
title: "Today: a daily briefing of everything your bots have for you"
description: >-
  OpenKumi 0.0.25 brings Today, on the computer and the iPhone: the bots that wait for you, the latest from each of them and the day's automations on one page, under a few lines your main assistant writes every morning at 7, which you can also listen to. You can now ask a bot for a superpower in its conversation and switch it on with a tap on its card, start a bot from a template or a whole starter pack, have a bot on Codex draw pictures, and on a call, what comes back waits for a pause instead of talking over you. Tool calls from local models no longer get mixed up, and the iPhone app comes as a new TestFlight build: see Before you update.
seoDescription: "OpenKumi 0.0.25 adds Today: who needs you, what your bots said and what runs next on one page, with a summary every morning at 7."
publishedAt: 2026-12-12
intro: >-
  Hi, Kumi here. With a few of us working for you, finding out what happened meant opening one conversation after another, and a question one of us asked yesterday was easy to miss. Now there is Today: who of us waits for you, what each of us said since yesterday, and what runs later, on one page. Every morning at 7 I write you a few lines on top of it, and if you like, I read them to you. And when I need a superpower to help you, I can ask for it right here, on a card.
summary:
  - "**Today** puts the bots that wait for you, the latest from each and the day's automations on one page, on the computer and the iPhone."
  - "**A summary every morning at 7**, written by your main assistant, to read or to listen to."
  - "**Ask a bot for a superpower** in its conversation, and switch it on with a tap on its card."
  - "**Start from a template**: seven bots and two starter packs, in the app and on the website."
  - "**Bots on Codex draw pictures**, and on a call, answers wait for a pause."
cover: ./today.webp
coverAlt: >-
  Today in the desktop app on a Sunday morning. Under Daily briefing, a banner says Sunday 13 December, Good morning, Alex, with a Listen button, and Kumi holds a cup of coffee over a bridge at sunrise. Under it the summary: "Inbox needs you first: the landlord asks when the boiler engineer can come, and whether Ana can let him in. Travel found two hotels by the river in Lisbon, and Kumi waits for your word to book Hotel Bairro Alto. Researcher picked Lisbon for the last weekend of March, so the trip can go ahead." Then AI summary · 07:50 with links to Inbox, Researcher, Kumi and Travel, and Latest updates, starting with Inbox's question, When can the engineer come to fix the boiler?, and an Answer button. In the sidebar, Today is picked, and Inbox says Needs you.
features:
  - id: today
    title: "Today: who waits for you, what your bots said, and what runs next"
    short: Today
    on: [computer, iphone, server]
    prs: [184]
    docs: /using/conversation/#your-daily-briefing
    docsLabel: Your daily briefing, in the docs
  - id: summary
    title: A few lines every morning at 7, to read or to listen to
    short: The morning summary
    on: [computer, iphone, server]
    prs: [184]
    docs: /using/conversation/#your-daily-briefing
    docsLabel: Your daily briefing, in the docs
  - id: superpower-offer
    title: Ask a bot for a superpower, and switch it on from its card
    short: Superpowers from the conversation
    on: [computer, iphone, bots]
    prs: [180]
    docs: /superpowers/#asking-a-bot-for-one
    docsLabel: Asking a bot for one, in the docs
  - id: templates
    title: Start a bot from a template, or three from a starter pack
    short: Bot templates
    on: [computer]
    prs: [185, 186]
    docs: /setup/bots/#making-a-bot
    docsLabel: Making a bot, in the docs
  - id: pictures
    title: Bots on Codex draw pictures
    short: Pictures on Codex
    on: [computer, iphone, bots]
    prs: [182]
    docs: /how-it-works/engines/#pictures-on-codex
    docsLabel: Pictures on Codex, in the docs
  - id: calls
    title: On a call, what comes back waits for a pause
    short: Calls that don't talk over you
    on: [computer, iphone, car]
    prs: [181]
    docs: /calls/#while-you-talk
    docsLabel: While you talk, in the docs
data: Your data stays as it is. Updating from 0.0.24 needs no step of its own.
---

::::feature{id="today"}

With a few bots working for you, finding out what happened meant opening one conversation after another, and a question one of them asked yesterday was easy to miss. **Today**, at the top of the computer's sidebar and on the iPhone's first screen, puts it on one page.

First come the bots that wait for you, with a question to answer or a request to review, however long ago they asked. Then the latest reply from each bot in the last 24 hours, with a dot on what you haven't read. Last, the automations: those that run later today, any running now, and any that failed or were missed. Each line takes you to where it came from: the conversation, at that message, or the automation and its runs. Reading Today marks nothing as read: the dots stay until you open the conversation.

![The rest of Today on the computer. Latest updates: Inbox, When can the engineer come to fix the boiler?, with an Answer button; Researcher's comparison of Lisbon, Porto and Seville; Kumi's message that Travel found two hotels by the river, asking whether to book the first; and Travel's, each with Read update. Under them, Automations: Check my flight by Travel at 08:00, and Plan next week's dinners by Chef at 17:00. At the foot, Summarize now and Message Kumi.](./today-updates.webp "Under the summary: who waits for you, the latest from each bot, and the day's automations.")

:::phones[On the iPhone: Today on the first screen, and the page it opens.]
![The iPhone's first screen: Good morning, Alex, then Inbox's card, Needs you, When can the engineer come to fix the boiler?, then a banner, Today, Daily briefing, with Kumi and a cup of coffee over a bridge at sunrise, the strip Next 08:00 Check my flight, and a row for each bot with the last thing it said.](./home-iphone.webp)
![Today on the iPhone: Sunday 13 December, Good morning, Alex, with Listen, the same summary about Inbox, Travel, Kumi and Researcher, links to each of the four bots, then Latest updates, starting with Inbox's question and an Answer button.](./today-iphone.webp)
:::

:::know
- Hidden bots, and automations you left off the first screen, stay off Today too.
- On the iPhone, Today comes with the new iPhone build (see Before you update).
:::

::::

::::feature{id="summary"}

Every morning at 7, your main assistant writes a few lines on top of Today: what changed, what needs a decision first, and which bot it came from, with a link to each. **Listen** reads Today aloud: the greeting, the summary and every line under it. With **Spoken briefing** on, it is read to you the first time you open Today each day, on that computer or that iPhone.

**Customize briefing** chooses the bots and the topics Today covers (**Requests and alerts**, **Recent replies**, **Upcoming and missed runs**), when the summary is written (**Every day**, **Weekdays** or **No schedule**, at a time of yours) and what it should focus on, such as meetings, travel and deadlines. The summary is written from the requests and the replies: automations are in the list under it, not in the summary. **Summarize now** writes one at any time.

![Customize briefing: Include updates from Kumi, Researcher, Inbox, Chef and Travel, all picked. Topics: Requests and alerts, Recent replies, and Upcoming and missed runs. AI summary Every day, Briefing time 07:00, Europe/Berlin. A field, What should the summary focus on?, with For example, meetings, travel and deadlines. A note that summaries use Kumi's AI provider and what they send. Spoken briefing, switched off, then Save and Cancel.](./today-customize.webp "Customize briefing: which bots, which topics, when, and what to focus on.")

:::try
Open **Today** in the sidebar, then choose **Summarize now**.
:::

:::know
- The summary is one request to your main assistant's AI provider, with a light model when it has one, and counts toward your plan or usage like any other. It sends your focus, the requests that wait for you and the previews of the latest replies from the past 24 hours, with no tools and no web search, and adds nothing to your conversations.
- On a morning with nothing to sum up, nothing is sent.
- 7 is in the time zone of the computer that runs your bots. If it is asleep then, the summary is written when it wakes, the same day. If writing it fails, it is tried again after a minute, and once more after five.
- Today is read aloud with the voice of the computer or the iPhone, not your bot's voice on calls.
:::

::::

::::feature{id="superpower-offer"}

Switching a superpower on meant going to Settings, and a bot that needed one could only tell you to go there. Now you can ask a bot in its conversation, "install Gmail", "can you use my Notion?" or "stop reading my mail", and a bot that needs a superpower for what you asked, such as tomorrow's forecast, can offer it. Either way it puts a card in the conversation: the superpower, what it can do, why the bot wants it, and **Activate superpower** and **Not now**, or **Deactivate superpower** to switch one off.

![Kumi's conversation: the question "Will it rain in Lisbon tomorrow?", a step, Look for a superpower for weather, then a card: Weather, Superpower for Kumi, forecasts hour by hour, past weather, air quality and rain alerts, for anywhere, why Kumi wants it, to look up tomorrow's forecast for Lisbon, and the buttons Activate superpower and Not now, with About Weather.](./superpower-offer.webp "Kumi asks for Weather on a card. Nothing is switched on until you tap it.")

The bot can't switch anything on or off itself: only your tap does. **Activate superpower** opens the same sign-in as the superpower's page, and once it is active, the bot carries on with what you asked, now with the superpower's tools.

![The same card, now saying Weather is active for Kumi, and under it Kumi's answer: light rain in Lisbon tomorrow morning, dry from about 2 pm, and 17° at most. Take a jacket.](./superpower-offer-done.webp "Once Weather is active, Kumi carries on by itself.")

:::try
With Weather off for your main assistant, ask it:

> Will it rain in Lisbon tomorrow?
:::

:::know
- A bot offers one only while it answers something you wrote: not when another bot wrote to it, nor in an automation's run, a subagent or a call.
- Your main assistant can offer a superpower for any of your bots. Every other bot only for itself.
- The card waits 25 minutes. After that, switch the superpower on from its page.
- On the iPhone, the card comes with the new iPhone build (see Before you update).
:::

::::

::::feature{id="templates"}

Starting a bot meant writing what it is for, and finding the superpowers that would help it. Now **Templates** in the computer's sidebar, or **Browse bot templates** in **New bot**, has seven to start from: Inbox Assistant, Chef, Travel Planner, Researcher, Writing Partner, Running Coach, and Coder, which works with T3 Code. Two starter packs make three bots at once: **Workday** for email, research and writing, and **Everyday life** for meals, trips and running.

![Bot templates: a card for each of Inbox Assistant, Chef, Travel Planner, Researcher, Writing Partner, Running Coach and Coder, each with its mascot on a coloured background and a line on what it does, such as Chef, Plan weeknight dinners and make a shopping list. Under them, Starter packs, with three mascots each, and Start from scratch.](./templates.webp "Templates in the sidebar: seven bots and two starter packs.")

A template shows what the bot does, the superpowers it would use and an automation it could run. **Set up** lets you change its name and instructions, and **Create bot** makes it with no account connected and nothing scheduled. Then each suggested superpower has **Review access**, the automation has **Enable automation**, and **Open chat** takes you to the new bot, where the first suggestions are made for it. **Finish later** keeps a setup on this computer to come back to.

![The Everyday life pack, for Alex on this computer: Meals, trips and running. Chef, Travel Planner and Running Coach, each ticked, each with a first thing to ask it, the superpowers it would use (Notion for Chef; Weather, Holidays and Google Calendar for Travel Planner; Google Calendar and Weather for Running Coach) and its automation, such as Weekly running plan. Connections and automations are optional. At the foot, All templates, Finish later and Set up.](./template-preview.webp "The Everyday life pack: pick the bots you want from it.")

The same templates are on the website, at [openkumi.ai/templates](https://openkumi.ai/templates), each with the instructions you'd start with and a sample reply. **Use in OpenKumi** opens it in the app.

:::know
- Templates are in the desktop app, not yet in the iPhone app.
- A template's name, instructions and suggestions are in English, whatever the app's language. Change them in **Make it yours** before you create the bot.
- **Use in OpenKumi** on the website needs this version of the app.
:::

::::

::::feature{id="pictures"}

A bot running on a ChatGPT model said it had no way to draw, although ChatGPT can. Now a bot on Codex makes pictures and changes them, on your ChatGPT plan. Each picture shows in the conversation as soon as it is made, where you can open, save or share it, and a copy goes in the bot's files, in `files/pictures/`.

:::try
With a bot on a ChatGPT model, on a Mac, ask it:

> Draw me a sun wearing sunglasses.
:::

:::know
- Only on a Mac for now. On Windows and Linux, image generation stays off.
- To change a picture, Codex may read the bot's own files and nothing else of yours. With Codex installed with npm, it can change only the pictures in the conversation.
- Pictures count toward your ChatGPT plan's limits. When they are used up, the bot says so.
- Not on a call: there, a bot passes the work on. Claude Code, Grok, Antigravity and local models don't make pictures.
:::

::::

::::feature{id="calls"}

On a call, asking for something often got you three answers: the voice's "I'm on it", then the bot's own, then the result, and two of them could land in the middle of your next sentence. Now nothing is said while you talk. What comes back waits for a pause of a few seconds, or is added to what the voice is saying anyway, and you hear one "I'm on it" for each thing you ask.

An answer comes at the first pause. A task done after you've moved on comes as an aside that says what it was about: "Oh, and the oat milk is on your list." If something is still being worked on when you say goodbye, the voice says so, and what comes of it is in the conversation.

:::know
- Your words reach OpenKumi a moment after you say them, so if you start again at the moment the voice does, the two of you may still start together.
- It works on the computer, the iPhone and in the car as soon as the computer that runs your bots has 0.0.25.
- Calls need Codex on a ChatGPT plan.
:::

::::

## Fixes

- **Local models.** A model that gives every tool call the same id, as some local models do with `call_1`, could have its calls and their results mixed up in the conversation. Each call now gets an id of its own. (#187)

:::before[The iPhone app comes through TestFlight, and a summary is written every morning]
- **On the iPhone**, this version changes the app itself, to read Today aloud, so it comes as a new build in TestFlight's public beta once Apple's beta review passes it, instead of an update over the air. Until you install it, the app you have keeps working with 0.0.25 on your computer, without Today and without the superpower cards: when a bot offers one, tap its card on the computer, or switch the superpower on from its page.
- **Once you've updated**, your main assistant writes Today's summary every morning at 7, with its AI provider. If you update after 7, it writes the first one right away, as soon as there is a request or a reply from the past day to sum up. To change the time or stop it, open **Today**, then **Customize briefing**, and choose **No schedule**.
:::

## Also in this release

- **Website.** Under the Download buttons, a line says what you need to run OpenKumi, and openkumi.ai counts visits and download clicks, without cookies or anything kept in your browser. The privacy policy says what it counts. (#183)
