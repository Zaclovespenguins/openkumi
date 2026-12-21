---
version: 0.1.0
title: "OpenKumi is now a beta"
description: >-
  OpenKumi 0.1.0 is the first beta. The desktop app, the iPhone app and openkumi.ai now say Beta where they said Alpha: OpenKumi still changes from one version to the next, and some things may not work yet. On the iPhone, a chat no longer stops showing new messages after the phone moves its connection to another address of your computer.
seoDescription: "OpenKumi 0.1.0 is the first beta: the apps and the website now say Beta, and iPhone chats stay live when the connection moves."
publishedAt: 2026-12-21
intro: >-
  Hi, Kumi here. For 31 releases, we bots wore a small Alpha badge. From today it says Beta. We still change from one version to the next, and we still trip up now and then, so keep telling us when we do. And on the iPhone, a chat now keeps up when your phone moves from Tailscale back to your home network.
summary:
  - "**OpenKumi is a beta**: version 0.1.0, after 31 alpha releases."
  - "**Beta, not Alpha**, on the computer, on the iPhone and on openkumi.ai."
  - "**On the iPhone**, a chat keeps showing new messages when the phone moves its connection to another address."
cover: ./welcome.webp
coverAlt: >-
  The welcome of the desktop app: Kumi with Researcher and Chef, then Welcome to OpenKumi with a Beta badge, Your own crew of AI bots, the two ways to get started, and at the bottom OpenKumi is in beta. It still changes from one version to the next, and some things may not work yet. Report a problem.
features:
  - id: beta
    title: OpenKumi is now a beta
    short: Beta
    on: [computer, iphone]
    prs: [219]
data: Your data stays as it is. Updating from 0.0.31 needs no step of its own.
---

::::feature{id="beta"}

Since the first release on 18 November, OpenKumi has called itself an alpha: early, changing from one version to the next, with things that would not work yet. After 31 releases, 0.1.0 is the first beta.

The **Alpha** badge now says **Beta**, everywhere it was: beside the name on the computer's welcome and while OpenKumi starts, in **Settings → About**, at the top of the iPhone's **Bots** tab and on its welcome, and on openkumi.ai.

![The welcome of the desktop app: Kumi with Researcher and Chef, then Welcome to OpenKumi with a Beta badge, Your own crew of AI bots, the two ways to get started, Run them on this computer and Connect to another computer, and at the bottom OpenKumi is in beta. It still changes from one version to the next, and some things may not work yet. Report a problem.](./welcome.webp "The welcome, as someone new to OpenKumi sees it.")

A beta still changes from one version to the next, and some things may not work yet. **Settings → About** says so, with **Report a problem** beside it, which opens the issues on GitHub. Nothing else changes with the word: your bots, their memory and your settings stay as they are.

![Settings → About on the computer: Version 0.1.0 with a Beta badge, then Beta, OpenKumi is in beta. It still changes from one version to the next, and some things may not work yet., with Report a problem, then what OpenKumi runs with, its port, its data folder and its license.](./about.webp "Settings → About says what being a beta means.")

:::phones[On the iPhone: the Bots tab.]
![The iPhone on the Bots tab: Bots with a Beta badge beside it and the gear, then Kumi, Researcher, Inbox with When can the engineer come to fix the boiler? and an amber dot, Chef and Travel, each with the start of what it said last, and the channel home. At the foot, the tab bar: Bots, picked, Today with a 1, and Artifacts.](./bots-iphone.webp)
:::

:::try
Open **Settings → About** on the computer, or the **Bots** tab on the iPhone.
:::

:::know
- The iPhone app stays in TestFlight's public beta. Apple keeps betas out of the App Store.
- The Windows and Linux apps are installed and tried automatically with every release, but nobody has used them day to day yet.
:::

::::

## Fixes

- **Chats on the iPhone.** When the phone moved its connection to another address of your computer, back home after Tailscale for example, the chat on screen stopped taking in new messages: a message you sent never showed up, or a bot's reply was written in and then vanished, until you left the chat and opened it again. The chat now catches up by itself when the connection moves. (#218)
- **The sidebar, with no channels yet.** **Make a channel to share with others here** ran past the edge of the sidebar and was cut off. It now goes on to a second line. (#219)

## Also in this release

- **Website.** The picture at the top of openkumi.ai and the short film show the app as it looks now. (#219)
