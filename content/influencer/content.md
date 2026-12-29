# From localhost to a live catering form

Open the café site on your phone. Ask for lunch for a team called Green Finch. Now switch to your laptop and find Green Finch in Postgres. That moment tells your audience exactly what happened when you tapped Send.

## What to show

For a short post, put the form and the saved request side by side in one screenshot. For a video, pick the steps that explain how you got there. For a sponsored piece, disclose the partnership and give your own verdict.

- Bring a [Lovable project](/from/lovable) synced to GitHub, or start with a small form. On the [OhMyHost homepage](/), choose **Start in 1 click**. Paste the prompt into [Codex](/for/codex) or [Claude Code](/for/claude-code). Show the setup, but keep sign-in codes off camera.
- Change a menu item on [localhost](https://docs.ohmyho.st/local-development). Save a version and open a [private Live Preview](https://docs.ohmyho.st/previews). Check the new dish before publishing. Hide the preview URL.
- Switch agents without moving the app. Have Claude Code pick up the [version Codex saved](https://docs.ohmyho.st/sources) in the same project and add a headcount field. A cloud session can't see unsaved local edits.
- On Paid, [deploy to Dev](https://docs.ohmyho.st/environments), test the form and promote that build to Prod. Open the public URL on your phone. You can [connect your own domain](https://docs.ohmyho.st/domains) later.
- Submit the catering request. Find that exact row in [Postgres](https://docs.ohmyho.st/database) and, if you've set up a sender, show the [confirmation email](https://docs.ohmyho.st/email) in your test inbox.
- For a deeper look, show a [password-protected SQL export](https://docs.ohmyho.st/backups) or build a [container job](https://docs.ohmyho.st/container-jobs) from your own Dockerfile. On Paid, your backend can start the job, wait for it to finish and fetch the result.

Use a demo project with sample data. A private preview can still write to a live database. Ask your agent which database the app uses before submitting the form. If the row is missing, compare the environment behind the URL with the one you queried.

## Prompts for your agent

[Connect your agent](https://docs.ohmyho.st/agents/mcp), then copy the prompt that fits your project. You can also use `Copy page as .md` above to give it the whole guide.

### Bring a Lovable site to OhMyHost

```prompt
Read https://ohmyho.st/from/lovable.md and inspect this synced repo.
Trace the catering form from the Send button to its backend.
Keep the existing database and sign-in. Flag anything that won't run here.
Show me a preview plan before you publish or change any data.
```

### Start in Codex and finish in Claude Code

```prompt
Read https://docs.ohmyho.st/sources.md. Find the café project I started
in Codex. Confirm the workspace, source and saved version with me.
Continue from that version. Add a guest count to the form and show me
the change in Live Preview. Stop before deploying.
```

### Give the café a price calculator

```prompt
Read https://docs.ohmyho.st/quickstart.md. Plan a separate calculator
in the same workspace. Multiply the number of guests by the menu price.
Leave the café site alone. After I approve the deployment, return both
public URLs so I can open them side by side and test the total.
```

### Resize a menu photo in a container

```prompt
Read https://docs.ohmyho.st/container-jobs.md. Plan a Dockerfile that
resizes one sample photo and exits. Show me how the app's backend
starts the job and displays the thumbnail. Show the cost limit and
wait for approval before building or running it.
```

## Before you record

- [Create an account](https://app.ohmyho.st/login) or sign in to your existing workspace.
- If we invited you, reply in our email thread with the address you used. Never send a password or login code.
- For a sponsored demo, wait for the Paid plan and credits we agreed on. Ask your agent to check the workspace balance before filming.
- Want to share a referral link later? Ask your agent for [your workspace's affiliate link](https://docs.ohmyho.st/affiliate). It's optional.
