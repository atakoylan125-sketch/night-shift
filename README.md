# Night Shift

An interactive voxel office by Ata Koylan. Walk through the studio, put on the radio and watch Exa bring film research to Codex, Claude Code or Devin.

**[Open the web office](https://night-shift.atakoylan.chatgpt.site/)** · [Try a saved scene](https://night-shift.atakoylan.chatgpt.site/?replay=claude) · [Connect a desk](https://night-shift.atakoylan.chatgpt.site/?connect=1)

![Night Shift, a snowy pixel-art studio with a coffee corner and three agent desks](docs/studio.jpg)

## Make it yours

[**Fork Night Shift**](https://github.com/atakoylan125-sketch/night-shift/fork) to keep an editable copy on GitHub. For a local copy, choose **Code → Download ZIP** or clone your fork. No credentials or account data are bundled.

Try changing the desk dialogue in [app.js](public/app.js), the furniture in [room.js](public/room.js), or the film art in [public/](public/). Use the hosted office for live research and the guest preview for your own experiments.

## Connect your own agents

Open the web office in a browser. Visitors do not need GitHub, Node.js or access to this repository. To see the same desk on another Mac, sign in with the same ChatGPT account. Drafts and preferences stay in the original browser. Someone else should sign in with their own account and pair their own agent. On a shared Mac, use separate browser profiles.

1. Choose **Sign in** and open **My office**. Select a desk.
2. In an agent that supports remote MCP servers, add **Night Shift** using the desk URL shown in the office. Connect **Exa** separately in the agent. Availability depends on the agent, plan and workspace.
3. Choose **Copy pairing message**. Send it in a private chat that has both tools enabled. The check should report the desk name without using Exa. Look for **Desk reached**.
4. Choose **Watch desk**. Ask the paired agent a question using the same chat. For example, “Use Exa to find a Roger Deakins interview about the orange light in Blade Runner 2049. Report the start and the result to my Night Shift desk, including the source URL.”
5. Use **Disconnect** when finished. Your agent and Exa may charge for real requests.

A pairing message contains a temporary write code for one desk. It expires after eight hours. Replacing it stops the previous code from working. Keep the message out of issues, screenshots and commits. A different user needs their own code.

Night Shift displays events sent by a cooperating agent. The agent calls Exa and reports the result. The room cannot see unrelated conversations or independently verify that a search ran. Check the agent's tool history if needed. A replay always uses a saved example.

## Run your copy

Use Node.js 22.13 or newer. From the repository folder, run the following commands. There are no external packages to install.

```sh
npm test
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173/). Stop with Control+C. If the port is busy, use `PORT=4174 npm start`. The preview serves the room on loopback in guest mode. **Sign in** takes you to the hosted office for real accounts and research. The preview does not run a local agent or accept incoming research reports.

| Action | Control |
| --- | --- |
| Walk | Click the floor, WASD or arrow keys |
| Rotate or pan | Drag or Shift-drag |
| Look at your desk or the bookshelf | M or R |
| Choose who calls Exa | E, then click a robot |
| Replay Codex, Claude Code or Devin | 1, 2 or 3 |
| Reset camera | Escape |

## Share a guest preview

Run `npm run build` and serve the contents of `dist/` with a static web host. Relative asset paths also work under a project subdirectory. The exported preview includes the room, sound, controls and replay scenes. Its account button opens the hosted office. Forking this project never grants access to the original deployment.

## Project map

| Path | Purpose |
| --- | --- |
| [public/room.js](public/room.js) | Orthographic voxel renderer, depth buffer and furniture |
| [public/exa-scene.js](public/exa-scene.js) | Timing, flight paths and handoffs |
| [public/account.js](public/account.js) | Account and desk pairing controls |
| [public/signals.js](public/signals.js) | Updates the room from reported activity |
| [worker/studio.html](worker/studio.html) | Office entry point |
| [worker/index.ts](worker/index.ts) | Hosted request routing |
| [worker/desk.mjs](worker/desk.mjs) | Desk grants, revocation and expiry |
| [worker/research.mjs](worker/research.mjs) | MCP tools and research events |
| [scripts/preview.mjs](scripts/preview.mjs) | Local guest server |

## Hosting requirements

This source snapshot includes the web app, worker, tests and media. The hosted deployment, project identifiers, storage contents and personal sessions are separate. The old Mac companion is outside this web project.

For a full independent deployment, replace the hosted links in the preview scripts and provide your own authentication and storage. The worker expects a bundler with HTML raw imports, static assets served from `public/`, an R2-compatible `BUCKET` binding and a trusted authentication gateway covering the sign-in and sign-out routes. The gateway must remove any incoming `oai-authenticated-user-id` header and set it only from a verified session. Never expose the worker directly to untrusted identity headers. Static hosting alone supports only a preview.

The native authenticated MCP endpoint is `/mcp`. The remote reporting endpoint is `/desk`. Pairing checks and event writes use `report_exa_search`. One active search is tracked per office. The status endpoint shows only recent activity, for up to two minutes. A time limit on display does not guarantee deletion from storage.

City data is adapted from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the attribution with the data.

## Reuse

You may fork the project and customize the studio for your personal use. The film artwork, music, recordings and third-party marks are not offered under a general redistribution license. Use your own media for a public rebrand.
