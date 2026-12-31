# Night Shift

A snowy voxel office by Ata Koylan. [Visit the public demo](https://night-shift.atakoylan.chatgpt.site/) to meet Milo, Nova and Pixel. Choose a robot and watch a recorded task from its first question to its answer. No sign-in or model calls.

## Make it yours

| Choose a copy | What to do |
| --- | --- |
| [Download ZIP](https://github.com/atakoylan125-sketch/night-shift/archive/refs/heads/main.zip) | Choose **Code → Download ZIP**, then extract the folder. You can rename robots and change their roles, colors and providers without editing code or creating a GitHub account. |
| [Fork Night Shift](https://github.com/atakoylan125-sketch/night-shift/fork) | Create your own GitHub copy to change the scenery, furniture or code. Download or clone your fork. A fork gives no access to anyone’s agents or history. |

### Start your personal office

1. Install [Node.js 22.13 or later](https://nodejs.org/en/download). For agent tasks you only need **one** of the command-line apps below. Exa Only works without any agent.
2. Open the extracted folder containing `package.json`. On Mac, open **Start Night Shift.command**. On Windows, open **Start Night Shift.cmd**. If you prefer Terminal, run the following in that folder. No package installation is required.

   ```sh
   node worker/companion.mjs
   ```

3. Keep Terminal open. If your browser stays closed, open the **private link** printed there on the same computer. Never share that link. The helper listens on `127.0.0.1:48764`. Press **Ctrl+C** in Terminal to quit.
4. Pick a desk. If prompted, install its app, choose **Check Again**, and sign in through the official provider. When you return, review your draft and press **Start Task**. Signing in alone never sends it.
5. Start with **Search with Exa first** off. Try “Give me three shot ideas for a rainy night in Istanbul.” Watch the desk and choose **View Result**. Copy answers you want to keep before closing or reloading the tab.

| Default desk | App | Manual sign-in if needed |
| --- | --- | --- |
| Milo · GPT / Codex | [Codex CLI](https://developers.openai.com/codex/cli/) | `codex login` |
| Nova · Claude Code | [Claude Code](https://code.claude.com/docs/en/quickstart) | `claude auth login` |
| Pixel · Devin | [Devin CLI](https://docs.devin.ai/work-with-devin/devin-cli) | `devin auth login` |

Use the official executable available for your operating system. If a desk cannot find it, check that its command works in a fresh terminal and restart the helper. A browser subscription alone may not give you CLI access. The GPT / Codex desk uses Codex CLI and does not monitor open ChatGPT conversations.

### Customize a desk

Open **Agent Settings**. Set a name, color, role, instructions and provider, then choose **Save Changes**. Try renaming Milo to Panter. Settings stay in this browser. **Reset to Defaults** restores the original desk. Wait for a task to finish before changing its provider. Desks can use the same provider while keeping their results separate.

### Research and costs

- **Search with Exa first** sends the question to Exa and supplies the selected agent with the returned excerpts. Ask for references, then open **View Result** to inspect the sources. The agent receives the task, role and instructions.
- **Exa Only** sends the search to Exa without starting an agent. You can optionally supply a personal Exa key in **Office Settings**. The helper holds it in memory until removed or stopped.
- A failed search waits for **Retry Search** or **Continue Without Exa** where available. There is no automatic paid fallback. Your accounts, limits and usage charges apply. **Stop** requests cancellation. Check your provider if cancellation cannot be confirmed.
- Keep personal keys, private links, prompts and results out of source control. Do not expose the helper to a network. See [Privacy & data](https://night-shift.atakoylan.chatgpt.site/privacy.html) for storage details and controls for previous versions.

## Explore the public room

Pick Milo for a rainy Tokyo shoot, Nova for a three-angle shot list or Pixel for a small design plan. Select Exa on the shelf to see it bring references to a desk. **Demo · Recorded task** stays visible during playback. Use **View Sample Result** to read the matching notes and **Replay** to watch again.

![Night Shift, a snowy pixel-art studio with a coffee corner and three agent desks](docs/studio.jpg)

## Developer preview

| Command | Purpose |
| --- | --- |
| `npm start` | Read-only recorded demo at http://127.0.0.1:4173/ |
| `npm run build` | Static recorded demo in `dist/`, suitable for a subdirectory |
| `npm run office` | Personal office using the desktop helper on port 48764 |
| `npm test` | Offline room, helper, preview and release tests with simulated accounts |
| `npm run verify` | Check the published source against the release manifest |

The public demo and developer preview cannot submit personal tasks. Run the helper on your own computer for that. A fork or static host never needs your provider credentials.

### Published source

[release.json](release.json) records the published version and Git blob IDs for the shared source. Run `npm run verify` to check an unmodified copy. Edits to a fork will naturally change the hashes. GitHub-specific preview scripts, documentation and the screenshot are maintained separately. The hosted project configuration, storage contents, personal studio and unpublished edits are excluded.

City data is adapted from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the attribution with the data.

## Reuse

You may fork the project and customize the studio for your personal use. The film artwork, music, recordings and third-party marks are not offered under a general redistribution license. Use your own media for a public rebrand.
