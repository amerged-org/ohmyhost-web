# From localhost to a live catering form

Open the café site on your phone. Ask for lunch for a team called Green Finch. Now switch to your laptop and find Green Finch in Postgres. That moment tells your audience exactly what happened when you tapped Send.

## Examples to show

For a short post, put the form on the left and the Green Finch row in Postgres on the right. For a video, pick the steps that explain how you got there. For a sponsored piece, disclose the partnership and give your own verdict.

Use a demo project with sample data. Before you submit anything, ask your agent which database the form writes to. Even a private preview can use Prod. Keep sign-in codes, private URLs, export passwords and download links off camera.

### Compare your stack with OhMyHost

- Compare the same form on both hosts. On [Vercel](/vs/vercel), show how you connect Supabase through the Marketplace. Ask Codex to deploy the form on OhMyHost with built-in Postgres. Show the setup step you skipped: connecting a separate database provider.
- Leave the café idle overnight. A running project on a paid [Supabase](/vs/supabase) plan still uses compute hours. On OhMyHost, Postgres sleeps and [active RAM charges](https://docs.ohmyho.st/usage) stop. Time the first query after sleep and the next one to show the trade-off.

### AI, PDFs and deployments on Paid

- Record a voice order in the café app. Paste its transcript into a separate quote app to draft a reply. Both backends use the built-in [AI gateway](https://docs.ohmyho.st/ai). Ask your agent to show [usage by project](https://docs.ohmyho.st/usage) and the credit balance they share.
- Build a [container job](https://docs.ohmyho.st/container-jobs) with your own Dockerfile, fonts and PDF library. Show the cost limit before the app starts the job. When it finishes, have the app fetch the PDF quote and open it next to the catering request.
- Add a date picker and [deploy to Dev](https://docs.ohmyho.st/environments) with isolated data. Make a test booking, then promote the verified build to Prod. Open the public URL on your phone. The date picker goes live. The test booking stays in Dev.
- Is the lunch report slow even after the database wakes up? Compare [Postgres sizes](https://docs.ohmyho.st/database). Choosing {{ number 1 }} GiB of RAM gives you {{ number 0.5 }} vCPU, while {{ number 2 }} GiB gives you {{ number 1 }} vCPU. Show the cost difference before deciding whether to resize.

### Pick up where you left off

- Bring a [Lovable project](/from/lovable) synced to GitHub, or start with a small form. On the [OhMyHost homepage](/), choose **Start in {{ number 1 }} click**. Paste the prompt into [Codex](/for/codex) or [Claude Code](/for/claude-code) and show the actual setup.
- Edit the menu heading in your code on [localhost](https://docs.ohmyho.st/local-development). Save a version, open a [private Live Preview](https://docs.ohmyho.st/previews) and check the new heading on your phone while the public menu stays unchanged.
- Switch agents without moving the app. Have Claude Code pick up the [version Codex saved](https://docs.ohmyho.st/sources) in the same project and add a headcount field. A cloud session can't see unsaved local edits.
- Save “Ask about allergies before confirming” in [project notes](https://docs.ohmyho.st/project-context). Start a fresh chat and ask the new agent what the café owner decided, without pasting the previous conversation.
- Try a [guest preview](https://docs.ohmyho.st/previews) with a temporary database. Save a sample dish before signing in. Choose **Save project**, sign in and find that dish in the saved project. Guest drafts use the US region.

### Follow a catering request through the café

- Submit the request on your phone. Find Green Finch in [Postgres](https://docs.ohmyho.st/database) and, with a verified sender on Paid, open the [confirmation email](https://docs.ohmyho.st/email) in your test inbox. If the row is missing, check which environment you queried.
- Give the kitchen its own app in the same workspace. Approve a [Shared Backend](https://docs.ohmyho.st/shared-backends) for just the dish and headcount, then deploy the kitchen app. The cook sees the order without seeing customer emails.
- For a printable menu, skip the Dockerfile. Send HTML with an embedded logo to [Browser PDF](https://docs.ohmyho.st/browser-pdf) on Paid. Put the resulting page next to the menu in the browser and compare the line breaks.
- Reply to the confirmation with “Please add a vegan option.” Have the app save [incoming mail](https://docs.ohmyho.st/email) through a verified Prod webhook and show the reply next to the booking.
- Have a [table watch](https://docs.ohmyho.st/database) send a signed webhook when the headcount changes. Inspect the event at your test receiver. Only include the order reference and guest count, not the customer's contact details.
- Schedule a [function](https://docs.ohmyho.st/functions) to count tomorrow's lunches every evening. Show the UTC schedule, the completed run and the total the kitchen sees in the morning.

### Decide who can see what

- On an approved Paid project with [Omh Native Auth](https://docs.ohmyho.st/application-auth), make staff signup invite-only. Compare an invited cook's first login with what a visitor sees.
- Sign in as different test customers. With [row-level security](https://docs.ohmyho.st/row-level-security), each sees their own orders in the same table. Switch accounts and watch the list change.
- Ask a coding agent to design a sales report with a [schema-only grant](https://docs.ohmyho.st/database-grants). Request synthetic rows and show which columns the agent can inspect without reading any customer records.
- Let a customer attach a floor plan to a booking. Keep it in [private file storage](https://docs.ohmyho.st/files) and have your app check the booking owner before it serves the file. Try opening it as another test customer.
- Host an [MCP server inside the app](https://docs.ohmyho.st/mcp-hosting). Give it a read-only order lookup. After the manager signs in with OAuth, ask Claude how many lunches Green Finch ordered. Compare its answer with the order on screen.

### Check a release and its cost

- On Paid, use the CLI to enable auto-deploy for a [GitHub branch](https://docs.ohmyho.st/github). Push a menu change to Dev. [Connect your own domain](https://docs.ohmyho.st/domains) to Prod and open both menus side by side before promotion.
- Give the calculator a [project budget](https://docs.ohmyho.st/budgets). Compare **Keep running** with **Stop at limit** before choosing. A budget tracks spending against the shared balance rather than setting credits aside.
- Use the local CLI to download a [password-protected SQL export](https://docs.ohmyho.st/backups). Open the ZIP privately and show the dump filenames. Isolated databases get separate dumps, while a shared database appears once.
- Put the wrong opening hours on the demo site, then [roll back](https://docs.ohmyho.st/environments) to the previous deployment. Refresh the menu and look up Green Finch again. The old hours return without rewinding the database.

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
