# How to Export Lovable Code to GitHub: A Step-by-Step Guide

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published October 6, 2026 · Updated December 13, 2026

To export your Lovable project to GitHub, open **Project settings → Git → GitHub** and authorize the personal account or organization that should own the repository. Once the status shows **Connected** and **In sync with GitHub**, hand the repository URL and branch name to your coding agent so it can clone the codebase locally.

You handle account selection and GitHub authorization in the browser; your agent handles cloning, inspecting dependencies, and checking what the project needs to run. The screenshots below show where each setting lives, and you can also download a ZIP snapshot if you only need a local archive.

## Choose GitHub sync or a ZIP snapshot

Use GitHub whenever you plan to keep developing with a coding agent, collaborate with another developer, or deploy from a repository. Git gives you commit history, branches for isolated edits, and a single source of truth instead of passing ZIP folders back and forth.

Use **Download codebase** only when you want a point-in-time snapshot for inspection or archival. Changes made inside an extracted ZIP folder do not sync back into Lovable.

Remember that exporting source files, migrating a database, and switching live hosting are separate operations. This guide focuses solely on getting the right source commit into a GitHub account you control. Before connecting, decide whether the repository belongs under your personal GitHub account or a team organization so you do not have to transfer ownership later.

## Open Project settings in Lovable

Open the project you want to export, click the project name in the upper-left corner, and select the gear icon labeled **Project settings**.

<figure class="fig"><a href="/shots/lovable-export-project-settings.png" target="_blank" rel="noopener" aria-label="Open full-size screenshot: Lovable project menu with the gear icon next to the project name, labeled 'Project settings'"><img src="/shots/lovable-export-project-settings.png" alt="Lovable project menu with the gear icon next to the project name, labeled 'Project settings'" width="1052" height="502" fetchpriority="high" decoding="async"></a><figcaption>Open the project menu and then click the gear icon next to the name.</figcaption></figure>

Confirm you are in the right project before connecting Git. Remixes, duplicates, and client copies often share similar titles. Pick one recognizable detail from your latest edit—such as a headline, route, or form field—so you can confirm later that GitHub received the exact version you expected. You do not need to copy files individually from the **Code** tab; the gear icon takes you straight to the export controls.

## Locate the GitHub settings tab

In the left settings sidebar, select **Git** and open the **GitHub** tab. The **Download codebase** ZIP option appears on the same screen.

<figure class="fig"><a href="/shots/lovable-export-git-settings.png" target="_blank" rel="noopener" aria-label="Open full-size screenshot: Lovable Git settings page with the GitHub two-way sync card and the ZIP button to download the codebase"><img src="/shots/lovable-export-git-settings.png" alt="Lovable Git settings page with the GitHub two-way sync card and the ZIP button to download the codebase" width="1782" height="1098" loading="lazy" decoding="async"></a><figcaption>The Git screen includes both the GitHub connection and the separate ZIP download.</figcaption></figure>

If the screen already shows a connected repository, verify who owns it before adding another account. If another Git provider is linked for a team workflow, check with the project owner rather than disconnecting an active integration.

## Connect the right GitHub account

To authorize GitHub at the workspace level, a workspace owner or admin opens **Workspace settings → Git → GitHub → Add connection**, selects **Add account**, picks the target user or organization, and completes **Install & Authorize** on GitHub.

Back in **Project settings → Git → GitHub**, connect the project to that account. Lovable creates a private repository automatically, so you do not need to pre-create an empty repo on GitHub. This matches [Lovable's GitHub integration docs](https://docs.lovable.dev/integrations/github) (checked October 21, 2026).

Check the target owner on the GitHub authorization screen carefully. If you meant to export a client or company app into an organization, pause and switch accounts before authorizing. Double-check the repository owner back inside Lovable once the redirect completes.

## Verify branch and sync status

The connected card lists the repository slug, active **branch**, and sync state. When it reads **In sync with GitHub**, Lovable and GitHub point to the same commit.

<figure class="fig"><a href="/shots/lovable-export-github-connected.png" target="_blank" rel="noopener" aria-label="Open full-size screenshot: Lovable GitHub repository connection with Connected, main branch, in sync with GitHub, re-check, and HTTPS clone URL"><img src="/shots/lovable-export-github-connected.png" alt="Lovable GitHub repository connection with Connected, main branch, In sync with GitHub, Re-check, and HTTPS clone URL" width="1794" height="1094" loading="lazy" decoding="async"></a><figcaption>Check the repository, branch, and sync status before creating a local copy.</figcaption></figure>

Your active branch may be something other than `main`, so record both the repository URL and the exact branch name. Clicking **Re-check** refreshes the status indicator; it does not push or pull commits. See [Lovable's Git Sync overview](https://docs.lovable.dev/integrations/git-sync-overview) for details on how sync state updates.

Open the repository on GitHub and inspect the recent commit and the UI change you noted earlier. Confirming that specific edit proves the right branch synced rather than just checking that files exist.

## Clone the repository with your agent

Copy the clone URL from the connection card. HTTPS, SSH, and GitHub CLI all work—your agent can use whichever credential helper is configured on your machine (see [GitHub's cloning documentation](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository)).

Hand the repository URL and branch to your agent:

```text
Clone [REPOSITORY URL] on branch [BRANCH] into my projects folder.
Verify the repository owner and latest commit, then create a feature branch
for local edits. Tell me the local folder path and leave remote branches untouched.
```

If you want to run or verify the clone directly in a terminal, target the synced branch explicitly and check the latest commit before editing:

```sh
git clone --branch main https://github.com/YOUR-ORG/YOUR-REPO.git
cd YOUR-REPO
git log -n 5 --oneline
git switch -c feat/local-review
```

For private repositories, complete the GitHub sign-in prompt in your browser or credential manager—never paste personal access tokens into chat. If a folder for this project already exists on disk, have your agent inspect that checkout first rather than cloning a second copy and editing the wrong directory.

## Inspect what was exported

Once cloned, ask your agent for a concise technical summary rather than a raw directory listing:

```text
Inspect this exported Lovable project. Identify the framework, package
manager, dev/build scripts, and connected backend services. Confirm that
[RECENT CHANGE] is present, and list required environment variable names
without printing secret values. Do not modify code or touch live data.
```

A good inspection checks `package.json`, build configuration, and API clients to explain how the app actually runs—for instance, whether forms hit Supabase directly or call a server route. Because exported code often keeps pointing at the live database and storage bucket, confirm which backend the app targets before submitting forms or creating test accounts locally. See [how to run a Lovable project locally](/blog/run-lovable-project-locally) for safe local test setup.

When you make your first local edit, pick something small and visible—a button label or heading—so you can verify the full edit-and-preview loop before changing auth or data models.

## Use Download codebase for a ZIP export

If you only need an offline archive, open **Project settings → Git → Download codebase**, extract the ZIP, and open that folder in your editor. Lovable documents direct downloads for paid plans in its [Git Sync overview](https://docs.lovable.dev/integrations/git-sync-overview).

Name the extracted directory with a date or version tag so you never confuse an older snapshot with a newer export. Tell your agent the folder came from a ZIP download so it does not expect Git history; if you later want version control, ask the agent to initialize Git and push to a confirmed owner account as a separate step.

## Troubleshoot a stalled export

If syncing fails or the status card shows an error, share the exact message and a screenshot of the connection status with your agent—never share passwords or tokens.

```text
Diagnose this Lovable export issue: [EXACT MESSAGE].
Target repository is [URL] on branch [BRANCH]. Check access, branch name,
and recent commits first. Propose the smallest fix without disconnecting
the repo, rewriting history, or restoring a backup yet.
```

If GitHub accounts do not appear in the dropdown, check permissions with your workspace owner or admin. If the GitHub OAuth popup fails to open, check browser popup blockers as noted in [Lovable's GitHub troubleshooting guide](https://docs.lovable.dev/integrations/github#troubleshooting). If a commit seems missing on GitHub, compare the selected branch in Lovable against the latest commits on GitHub; if you need to recover overwritten Lovable edits, coordinate with the project owner using Lovable's [work restoration guide](https://docs.lovable.dev/integrations/git-sync-overview#restore-lovable-work-after-a-push-replaces-it).

## FAQ

### Does Lovable give you the full frontend source code?

Yes. Either via two-way GitHub sync or via **Download codebase** as a ZIP archive. Always inspect the exported files and verify a recent change before assuming the handoff is complete.

### Can I sync a Lovable project into an existing GitHub repository?

No. Lovable's GitHub integration creates a new repository rather than importing an existing one, as noted in [Lovable's GitHub limitations](https://docs.lovable.dev/integrations/github#limitations). Check existing connections before reorganizing repositories.

### Does exporting to GitHub affect the published app or database?

No. Syncing source code to GitHub does not copy database rows, transfer uploaded files, or redeploy your live site, as explained in the [Lovable Git Sync FAQ](https://docs.lovable.dev/integrations/git-sync-overview#faq). Data migration and hosting cutover are separate follow-up steps.

## Test hosting in Dev when you are ready

Once your agent confirms the repository builds cleanly, you can test a Dev preview on ohmyhost while leaving your Lovable workflow intact. The [Free plan](/pricing) provides {{ number plan.freeCredits }} credits per UTC month, covering builds and measured runtime usage; ask your agent to review the app and estimate consumption before running larger workloads.

Start from the cloned project with this prompt:

```text
{{ prompt }}
```

Next, follow [hosting a Lovable app after export](/blog/host-a-lovable-app-after-export) for the full deployment checklist, or read [a Lovable alternative with your own LLM](/blog/lovable-alternative-bring-your-own-llm) if you are evaluating editors first.
