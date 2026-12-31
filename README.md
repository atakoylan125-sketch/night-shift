# Night Shift

A snowy voxel office by Ata Koylan. Take a coffee back to your desk, turn on the radio and watch your agents report work. Exa brings research to the desk that requested it.

**[Open Night Shift](https://night-shift.atakoylan.chatgpt.site/)** · [Connect an automation](https://night-shift.atakoylan.chatgpt.site/?automations=1) · [Try a saved scene](https://night-shift.atakoylan.chatgpt.site/?replay=claude) · [Source version](release.json)

![Night Shift, a snowy pixel-art studio with a coffee corner and three agent desks](docs/studio.jpg)

## Bring your workflow

Open the web office in a browser. You can explore the room and connect a reporting workflow without installing anything. Your agent or workflow runner keeps its own schedule and permissions.

| Desk | What it shows |
| --- | --- |
| **Codex / GPT** | Choose Codex or ChatGPT inside the shared desk. Each has its own connections, drafts and reports. |
| **Claude Code** | Tasks from your Claude Code workflow. |
| **Devin** | Updates from your Devin sessions and automations. |

All three robots can work at once. An agent wakes up when its workflow reports a start. You can return later to see the result. The office only sees the events you send and the replies you paste. Check your agent's tool history to verify a search. Replays use saved examples.

### Connect a recurring job

1. Open [Automations](https://night-shift.atakoylan.chatgpt.site/?automations=1), choose the desk, name the workflow and select **Create connection**.
2. For an MCP-capable agent, add the server URL from **Copy MCP URL** in that agent's settings. Enable the reporting tool for the scheduled task. Add **Copy setup** instructions to the private task. Use **Copy connection check** in the agent and look for **Check received** in the office. A check runs no research.
3. For n8n, Make or a script, choose **Webhook** instead. Save the key as a secret header named `X-Night-Key`. Send a JSON POST to the copied URL, starting with `{"event":"check"}`. Map the same unique execution ID to `runId` throughout one job.
4. Choose **Watch office**. To stop receiving reports, open the link under **Automations → Manage connection → Disconnect**. The schedule remains in your original tool.

Use a secret header for shared MCP configurations. The private setup text includes a write-only key. Never put it in a public prompt, issue, screenshot or repository. You can replace a lost key in **Manage connection**. In a guest office, use **Browser access** to store a recovery key privately before changing browsers. That key grants management access to the whole office. Keep it out of your agent.

A workflow can send these JSON bodies as separate requests. Replace the sample ID each time the job runs.

```json
{"event":"start","runId":"review-3101","task":"Review new shots"}
```

```json
{"event":"progress","runId":"review-3101","message":"Checking lighting across cuts"}
```

```json
{"event":"complete","runId":"review-3101","message":"Three shots need another pass"}
```

Send `error` for a failed run. You can add a public HTTPS `url`, an increasing integer `seq` and `exa: true` when the task actually uses Exa. The office keeps up to 50 completed or inactive runs per link and displays up to 100 runs across desks. After 24 hours without an update a running task appears stale. Reports expire 72 hours after their last update. Inactive links expire after 90 days. Use a new run ID for each execution.

### Pair a single Exa search

Select a desk and open **Set up live research with Exa**. Add Night Shift and Exa separately in your agent's settings. Copy the pairing message into a private session with both tools enabled. Wait for **Desk reached**, then use **Watch desk**. Remote MCP availability depends on your agent and workspace. Real work can count against your provider limits.

The temporary reporting code is valid for eight hours. In a guest session, keep that tab open for the temporary desk. This is separate from a recurring automation link. The room can follow different desks in parallel. A single Exa robot delivers their results in turn.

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
| Choose who calls Exa | E, then click a robot |
| Replay with one of the three robots | 1, 2 or 3 |
| Reset camera | Escape |

### Share a guest preview

Run `npm run build` and serve the contents of `dist/` with a static host. Relative asset paths support a repository subdirectory. The export includes the room, controls, sound and replay scenes. Your preview uses [the guest adapter](scripts/guest.js). A fork does not grant access to the hosted deployment.

### Manage your data

Open [Privacy & data](https://night-shift.atakoylan.chatgpt.site/privacy.html) from Connections, Automations or the controls menu. Shift reports and pairing codes expire after eight hours. Expired records are filtered immediately and purged in batches. You can erase this office and revoke its links or clear just the saved runs of one automation. Deleting records here leaves your external workflow intact.

### Self-host on Workers Free

Use [the free setup instructions](worker/free-setup.mjs) with an existing **Cloudflare Workers Free** account, a free D1 database and the included workers.dev address. Check your account plan before deploying. Stop if asked to enable billing or upgrade. This setup serves static assets separately and uses a scheduled cleanup. It supports guest offices, API webhooks and remote MCP connections without Sites login, R2 or any shared AI API key. Quotas can interrupt live updates. Your agent or search service can still charge for its own usage.

This creates an independent office with an empty database. Reconnect your tools to its URL. Review the generated privacy notice and provide your own contact details. Keep the generated folder out of version control.

### Host with a trusted login gateway

The [Worker entry point](worker/index.ts) expects an HTML raw import, assets from `public/`, a D1-compatible `DB` and an optional `BUCKET` for migrating older desk records. Apply the [SQL migrations](drizzle/) in order to an empty database before enabling automations. The schema in [db/schema.ts](db/schema.ts) uses Drizzle for development. The Worker executes prepared SQL directly. Configure your own domain and hosted links.

Place a trusted identity gateway in front of the Worker. Strip incoming `oai-authenticated-user-id` headers and set them only for verified sessions. Provide sign-in and sign-out routes for signed-in offices. Configure your own rate limits and data retention before exposing the reporting endpoints publicly. Keep all credentials and databases outside the repository.

| Endpoint | Purpose |
| --- | --- |
| `/desk` | Remote MCP reporting through `report_exa_search` and `report_automation` |
| `/hooks` | Write-only HTTP updates for one automation link |
| `/mcp` | Authenticated studio tools, including native automation reports |
| `/api/automations` | Office-scoped connections and run history |
| `/api/privacy` | Same-origin deletion for the current office |

### Published source

[release.json](release.json) records the published version and Git blob IDs for the shared source. Run `npm run verify` to check an unmodified copy. Edits to a fork will naturally change the hashes. GitHub-specific preview scripts, documentation and the screenshot are maintained separately. The hosted project configuration, storage contents, personal studio and unpublished edits are excluded.

City data is adapted from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the attribution with the data.

## Reuse

You may fork the project and customize the studio for your personal use. The film artwork, music, recordings and third-party marks are not offered under a general redistribution license. Use your own media for a public rebrand.
