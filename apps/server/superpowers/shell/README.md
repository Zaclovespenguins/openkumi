# Shell

Ask your bot to “compare the two sales reports and give me a CSV of new customers” or “group these receipts by month and put them in a ZIP”.

When you turn Shell on, this bot can run scripts without asking you to approve each command. On desktop, expand a step in the conversation to see the script and its output. Stop the turn or switch Shell off to cancel a run.

## What the script can reach

Each run starts with copies of the files the bot selects from its working files. The script can change those copies freely. Only new results go back to the bot, in a separate folder. A failed or stopped run saves nothing.

Scripts run offline in a virtual filesystem, with Bash-style commands, Python 3 and SQLite. They cannot use programs installed on your computer, sign-ins, or your network. The bot still has its other tools. Text a script prints goes back to the bot and can be sent to its AI provider.

## What you need

The computer running the bot needs macOS or Linux. On Linux, it also needs bubblewrap. The first run downloads the interpreter and Python from npm. OpenKumi checks the downloads and keeps them for later runs.

A run lasts up to a minute. Each file can be up to 8 MiB. The total limit is 20 MB and 500 files and folders each way.
