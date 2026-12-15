---
version: 0.0.30
title: "Ask a bot about anything on your screen, and see what is in the files it sends"
description: >-
  OpenKumi 0.0.30 lets you ask a bot about part of your screen from any app on the computer: press Option + Space on a Mac, or Ctrl + Shift + Space on Windows and Linux, select the area, hide what is private, and ask, and the answer floats over your app. Files a bot sends now show what is in them, such as the top of a PDF's first page or a spreadsheet's rows, and open right in the app on the computer and the iPhone. It also fixes the page thumbnails of a PDF in a bot's files. On the iPhone this release comes as a new TestFlight build, as Before you update explains.
seoDescription: "OpenKumi 0.0.30: ask a bot about part of your screen from any app, and file cards that show what is in a PDF, Word or Excel file and open it in the app."
publishedAt: 2026-12-15
intro: >-
  Hi, Kumi here. Asking us about something on your screen used to take a screenshot, a crop and a trip to the chat. Now you press two keys, draw a box round it and ask, and our answer waits beside it. And when we send you a file, you can see what is in it before you open it, right where you are.
summary:
  - "**Ask about your screen** from any app: press **Option + Space** on a Mac, or **Ctrl + Shift + Space** on Windows and Linux, select an area, and ask a bot."
  - "**Hide** covers what is private before anything is sent, and **Arrow** points at what you mean."
  - "**The answer floats over your app**, takes a follow-up, and stays in the bot's conversation."
  - "**Files a bot sends show what is in them**: a PDF's first page, a spreadsheet's rows, a sound's length."
  - "**Click or tap a file to open it** in the app, with **Save to Files** on the iPhone."
cover: ./ask-screen.webp
coverAlt: >-
  A Mac's screen with a mail open: a booking confirmation for Hotel Bairro Alto in Lisbon, from 26 to 28 March 2027. A blue box is drawn round the booking's details and its cancellation policy. In it, the booking number and the card number are covered in black, and a red arrow points at the cancellation policy. Beside the box, a small card with Travel's face, This computer, and the question Can I still cancel this for free?, over Only this area, a microphone and a send button.
features:
  - id: screen
    title: Ask a bot about part of your screen, from any app
    short: Ask about the screen
    on: [computer, bots]
    prs: [208]
    docs: /using/conversation/#asking-about-your-screen
    docsLabel: Asking about your screen, in the docs
  - id: files
    title: Files a bot sends show what is in them, and open in the app
    short: File cards
    on: [computer, iphone, server]
    prs: [209]
    docs: /using/conversation/#saving-and-sharing-files
    docsLabel: Saving and sharing files, in the docs
data: Your data stays as it is. Updating from 0.0.29 needs no step of its own.
---

::::feature{id="screen"}

You are reading a booking, an error message or a form, and you have a question about it. Until now that meant taking a screenshot, cropping it, switching to OpenKumi and attaching it to a message. Now you ask where you are.

While OpenKumi is running, press **Option + Space** on a Mac, or **Ctrl + Shift + Space** on Windows and Linux, in any app. The screen holds still. Click a section, or drag over the part you mean, and a box opens beside it: check which bot you are asking, type or dictate your question, and send.

![A Mac's screen with a mail open: a booking confirmation for Hotel Bairro Alto in Lisbon. A blue box is drawn round the booking's details, with the booking number and the card number covered in black and a red arrow pointing at the cancellation policy. Beside it, a card with Travel's face, This computer, and the question Can I still cancel this for free?, over Only this area, a microphone and a send button.](./ask-screen.webp "Select the part you mean, and ask the bot right beside it.")

**Only this area** shows the picture as the bot will get it. There, **Hide** covers a card number or a name in black, and **Arrow** points at what you mean. Only that edited picture is sent. The rest of the screen stays on your computer.

![Review selection: the booking's details from Hotel Bairro Alto, Lisbon, large. The booking number and the card number are covered by black boxes, and a red arrow points into the cancellation policy. Under it, Arrow, Hide, Undo and Done.](./ask-review.webp "Only this area: hide what is private, and point at what matters.")

The answer floats over your app, so you can read it while you carry on. Move it by its top edge, ask a follow-up in the same box, or take a **New selection**. The question, with the picture you sent, and the answer are also in the bot's conversation, and the button at the top of the answer opens it.

![The same mail, with Travel's answer floating over it: Can I still cancel this for free? Yes, until 23 March at 23:59, Lisbon time. From 24 March, cancelling costs the first night, €148. If you don't turn up, you pay the full €296. Shall I remind you on 22 March, in case your plans change? Under it, Copy, New selection and a box to Ask a follow-up.](./ask-answer.webp "The answer stays over your app until you close it.")

![Travel's conversation in the desktop app: the picture that was sent, with the booking number and card number covered and the arrow, then the question Can I still cancel this for free?, then Travel's answer.](./ask-chat.webp "In the bot's conversation: the picture as it was sent, and the answer.")

You can also choose **View → Ask about the screen…**, or the button beside **+** under the message box: both first move OpenKumi out of the way, so you can select what is behind it. Change the shortcut, or switch it off, in **Settings → Chat**.

:::try
Open something you have a question about, press **Option + Space** on a Mac, or **Ctrl + Shift + Space** on Windows and Linux, drag over it, and ask:

> What does this mean for me?
:::

:::know
- The first time on a Mac, OpenKumi needs your permission to record the screen. Turn it on in **System Settings → Privacy & Security → Screen & System Audio Recording** (the app offers to take you there), then open OpenKumi again.
- The bot's model has to see pictures. Claude Code, Codex, Grok and Antigravity all do. A local model that can't says so, rather than answering without the picture.
- A bot on another computer can be asked once that computer runs 0.0.30 too. Until then, the box says to update it.
- It is made for Windows and Linux as well, but has only been tried on a Mac.
:::

::::

::::feature{id="files"}

A PDF a bot made used to arrive as a grey box with half its name. On the iPhone, tapping it opened the share sheet, and on the computer, clicking it saved a copy. To see what you had been sent, you had to put it somewhere and open it in another app.

Now each file that is not a photo or a video shows what is in it: the top of a document's first page, a table's first rows, or a note's first lines, with its whole name and a line such as **PDF · 2 pages · 97 KB**. A sound on its own shows its wave and plays right on its card. Several files come as one list, with **Download 4…** under it on the computer, and **Save 4 to Files** on the iPhone.

![Travel's conversation on the computer. Asked for a plan of the Lisbon weekend to print, Travel sent Lisbon weekend.pdf, whose card shows the top of its first page, with PDF · 2 pages · 97 KB. Asked for the rest, it sent a list: Trip budget.xlsx, Excel · 2 sheets; Hotel options.docx, Word; Portuguese for the weekend.m4a, Sound · 0:09; and Boarding passes.zip, ZIP · 2 files; with 4 files · 138 KB and Download 4… under it.](./file-cards.webp "A PDF shows its first page; several files come as one list.")

Click a card on the computer, and the file opens over the conversation: a PDF's pages, or its **Text**, the words the bot reads in it; a table, or a note written out; a player for a sound; the first page of a Word, Excel or PowerPoint file; or what a ZIP holds. **Download** saves a copy. **Open on this Mac**, on the computer that runs the bots, opens a copy in its own app, so what the conversation keeps stays as it was sent. With several files, **←** and **→** go from one to the next.

![Lisbon weekend.pdf open over the conversation: PDF · 2 pages · 97 KB, then Pages and Text, Open on this Mac and Download. On the left, the thumbnails of pages 1 and 2; on the right, the first page large: Weekend plan, Lisbon, Friday 26 to Sunday 28 March 2027, then Flight out, Hotel and Flight home, and Friday's first line.](./file-viewer.webp "The file opens over the conversation, with Download and Open on this Mac.")

On the iPhone, a tap opens the file full screen. The iPhone draws PDF, Word, Excel, PowerPoint, Pages, Numbers and Keynote files itself, and writes out a table or a text. **Share** and **Save to Files** are along the bottom, and in a list you swipe from one file to the next. Press and hold a card for **Open**, **Share…**, **Save to Files**, and **Show in Travel's files**, the bot's own copy in its workspace.

:::phones[On the iPhone: the list in the conversation, with Save 4 to Files, and the PDF open full screen.]
![The iPhone in Travel's conversation: the list of Trip budget.xlsx, Hotel options.docx, Portuguese for the weekend.m4a and Boarding passes.zip, with 4 files · 138 KB and Save 4 to Files, above Travel's reply.](./file-cards-iphone.webp)
![Lisbon weekend.pdf full screen on the iPhone: PDF · 2 pages · 97 KB, 1 of 2 over the first page, the start of the second page under it, and Share and Save to Files at the bottom.](./file-viewer-iphone.webp)
:::

:::try
Ask a bot for something on paper:

> Make me a one-page plan for the weekend, as a PDF I can print.
:::

:::know
- The pictures of a document's first page are made with macOS's Quick Look, on the computer that runs the bots. When that computer runs Windows or Linux, a document's card shows what kind it is instead.
- **Save to Files** comes with the iPhone app's new build in TestFlight: see Before you update.
- On the computer, an HTML file shows its source. The iPhone shows it as a page.
:::

::::

## Fixes

- **A PDF in a bot's files.** Since 0.0.21, its page thumbnails were drawn in a corner of the window instead of in the column beside the pages. They are back in their column. (#209)

:::before[The iPhone app comes through TestFlight]
**On the iPhone**, this version changes the app itself, to save files to the Files app, so it comes as a new build in TestFlight's public beta once Apple's beta review passes it, instead of an update over the air. Everything new on the iPhone in this release comes with that build. Until you install it, the app you have keeps working with 0.0.30 on your computer, and shows the files bots send as it did before.
:::
