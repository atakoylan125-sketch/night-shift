# Night Shift

A snowy voxel office by Ata Koylan. Take a coffee back to your desk, turn on the radio and watch your agents report work. Exa brings research to the desk that requested it.

**[Open Night Shift](https://night-shift.atakoylan.chatgpt.site/)** · [Ask Exa](https://night-shift.atakoylan.chatgpt.site/?exa=1) · [Try a saved scene](https://night-shift.atakoylan.chatgpt.site/?replay=claude) · [Source version](release.json)

![Night Shift, a snowy pixel-art studio with a coffee corner and three agent desks](docs/studio.jpg)

## Give a desk a task

**Just looking for sources?** Select Exa or press E, type a question and choose **Search with Exa**. Your browser sends it to Exa. Free searches have network and quota limits. Select **View result** to read the sources.

**Want an agent to write the answer?** Use the desktop companion on a computer you trust. Each person uses their own provider accounts. Plan limits and extra usage charges may apply.

1. Install Node.js 22.13+ and an official command-line app for your desk. Choose [Codex](https://developers.openai.com/codex/cli/), [Claude Code](https://code.claude.com/docs/en/quickstart) or [Devin](https://docs.devin.ai/work-with-devin/devin-cli). Sign in through that app.
2. Open **Connect** in the [web office](https://night-shift.atakoylan.chatgpt.site/?connect=1) and download Night Shift. Extract it and run the included launcher. From a source checkout you can also run `node worker/companion.mjs`.
3. Keep the companion running. Work in the local office, or select **Connect → Link web office** to allow the original website in this browser to send tasks for up to 30 days. Use **Unlink web office** to revoke access.
4. Pick a desk, write a question and select **Start task**. With **Search with Exa first**, Exa receives your question and the selected agent receives the source excerpts. Click the activity label for the answer. Save anything you need before refreshing.

The shared GPT / Codex desk runs Codex locally. A browser sign-in alone cannot launch a desktop agent. The optional personal Exa key is set in the local companion and requires an explicit choice on each search. Never commit tokens, keys or pairing messages.

### Use a web chat without a download

Open **Agents → Use web chat**. Choose ChatGPT, Codex, Claude Code or Devin in a client that supports the required tools. Connect Night Shift and Exa there and follow the private pairing instructions for that desk. Never share the pairing message.

Send a short research question in the office. If your chat is idle, use **Copy request** and send it to the paired chat. Alternatively, send **Copy pickup request** to your chat first, then submit the question within 20 seconds. The chat must call `take_research_task` to collect it. A pending question expires after five minutes. Watch the desk for the agent’s search reports.

## Make it yours

[**Fork Night Shift**](https://github.com/atakoylan125-sketch/night-shift/fork) for an editable copy, or use **Code → Download ZIP**. Change the dialogue in [app.js](public/app.js), furniture in [room.js](public/room.js) and film art in [public/](public/).

Use Node.js 22.13 or newer. The guest preview and tests use Node's built-in modules.

```sh
npm run verify
npm test
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173/). Stop with Control+C. If the port is busy, use `PORT=4174 npm start`. The preview stays on loopback. The guest controls open the hosted office when you explicitly follow a live setup link. Local copies do not receive reports or access hosted sessions.

| Action | Control |
| --- | --- |
| Walk | Click the floor, WASD or arrow keys |
| Rotate or pan | Drag or Shift-drag |
| Look at your desk or the bookshelf | M or R |
| Open Exa | E |
| Replay a saved scene | Controls → Replay a saved scene |
| Reset camera | Escape |

### Share a guest preview

Run `npm run build` and serve the contents of `dist/` with a static host. Relative asset paths support a repository subdirectory. The export includes the room, controls, sound and replay scenes. Your preview uses [the guest adapter](scripts/guest.js). A fork does not grant access to the hosted deployment.

### Manage your data

See [Privacy & data](https://night-shift.atakoylan.chatgpt.site/privacy.html) for storage and deletion controls. Research reports expire within eight hours. Clear the office from its privacy page and revoke desktop access separately using **Unlink web office**. External providers retain data under their own policies.

### Self-host on Workers Free

Use [the free setup instructions](worker/free-setup.mjs) with an existing **Cloudflare Workers Free** account, a free D1 database and the included workers.dev address. Check your account plan before deploying. Stop if asked to enable billing or upgrade. This setup serves static assets separately and uses a scheduled cleanup. It supports guest offices and remote MCP reporting without Sites login, R2 or any shared AI API key. Quotas can interrupt live updates. Your agent or search service can still charge for its own usage.

This creates an independent office with an empty database. Reconnect your tools to its URL. Review the generated privacy notice and provide your own contact details. Keep the generated folder out of version control.

### Host with a trusted login gateway

The [Worker entry point](worker/index.ts) expects an HTML raw import, assets from `public/`, a D1-compatible `DB` and an optional `BUCKET` for migrating older desk records. Apply the [SQL migrations](drizzle/) in order to an empty database before enabling live reports. The schema in [db/schema.ts](db/schema.ts) uses Drizzle for development. The Worker executes prepared SQL directly. Configure your own domain and hosted links.

Place a trusted identity gateway in front of the Worker. Strip incoming `oai-authenticated-user-id` headers and set them only for verified sessions. Provide sign-in and sign-out routes for signed-in offices. Configure your own rate limits and data retention before exposing the reporting endpoints publicly. Keep all credentials and databases outside the repository.

| Endpoint | Purpose |
| --- | --- |
| `/desk` | Paired MCP reporting with `report_exa_search` |
| `/mcp` | Authenticated studio tools |
| `/api/question` | Submit or cancel a question for the paired chat |
| `/api/privacy` | Same-origin deletion for the current office |

### Published source

[release.json](release.json) records the published version and Git blob IDs for the shared source. Run `npm run verify` to check an unmodified copy. Edits to a fork will naturally change the hashes. GitHub-specific preview scripts, documentation and the screenshot are maintained separately. The hosted project configuration, storage contents, personal studio and unpublished edits are excluded.

City data is adapted from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the attribution with the data.

## Reuse

You may fork the project and customize the studio for your personal use. The film artwork, music, recordings and third-party marks are not offered under a general redistribution license. Use your own media for a public rebrand.
