# ohmyhost Is Now Available as a ChatGPT Plugin

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published November 4, 2026 · Updated December 13, 2026

ohmyhost is now available directly inside ChatGPT as a plugin. Describe the web app you want, authorize your ohmyhost account via OAuth, test a live Dev preview from the conversation, and promote the verified build to Prod only when you sign off.

<figure class="fig"><a href="https://chatgpt.com/plugins/plugin_asdk_app_6ac65badeff48191b585ba035bb78f6b" target="_blank" rel="noopener" aria-label="Open the ohmyhost plugin listing in ChatGPT"><img src="/shots/chatgpt-plugin-listing.png" alt="The ohmyhost ChatGPT plugin listing with the Install plugin button and example prompts for creating and continuing an app" width="1200" height="630" fetchpriority="high" decoding="async"></a><figcaption>The ohmyhost plugin in ChatGPT. Screenshot from November 4, 2026. <a href="https://chatgpt.com/plugins/plugin_asdk_app_6ac65badeff48191b585ba035bb78f6b" target="_blank" rel="noopener">Open the plugin listing</a>.</figcaption></figure>

## Build, preview, and version directly from chat

Whether you need a small internal tool, a personal dashboard, or a landing site, ChatGPT can create the project, save managed app versions on ohmyhost, and deploy straight to Dev. You can return to the thread later to iterate on the UI, inspect diffs, or roll back to an earlier snapshot—or link an authorized GitHub repository if the code already lives on GitHub.

Try it with a bounded prompt that separates building in Dev from publishing to Prod:

```text
Build a small web app to track my reading list with status filters and notes.
Deploy a Dev preview first and return the link. Wait until I verify the preview
and explicitly ask before promoting to Prod.
```

Open the preview URL, verify adding and removing entries works as expected, and then decide whether to refine the app or publish it.

The plugin supports Vite, Next.js, and TanStack Start, using your ohmyhost account and shared credit balance. Changes, environment secrets, and production promotions always stay behind your explicit approval.

If you also edit the project locally in Cursor, Claude Code, or Codex, [connect your local coding agent via MCP](https://docs.ohmyho.st/agents/mcp) to work against the exact same project. Starting in release `0.1.95`, supported chats and local MCP clients also render [interactive MCP Apps](/blog/interactive-mcp-apps-on-ohmyho-st) inline without external network calls.

[Install ohmyhost in ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6ac65badeff48191b585ba035bb78f6b) · [Introducing ohmyhost](/blog/introducing-ohmyho-st)
