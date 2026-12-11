# LocalMute (BetterDiscord plugin)

[![Latest release](https://img.shields.io/github/v/release/acequint0/discord-local-mute)](https://github.com/acequint0/discord-local-mute/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![BetterDiscord](https://img.shields.io/badge/BetterDiscord-plugin-3a71c1.svg)](https://betterdiscord.app/)

Mute someone **on your own account only**, for a fixed amount of time. It hides
their messages from you until the timer runs out, then they reappear on their
own. Nothing is sent to Discord and nobody else sees any difference.

## Features

- **Per-user, temporary mute** from the right-click menu — no server changes, no
  roles, no DMs to anyone.
- **Fixed durations:** 5 minutes, 15 minutes, 30 minutes, 1 hour, 6 hours,
  1 day, or 3 days.
- **Instant hiding** across every channel, including messages that arrive while
  the mute is active.
- **Survives restarts** — mutes are stored locally and still apply after you
  reload or restart Discord. Expired mutes are cleaned up automatically.
- **End early** from the same menu, which shows the time remaining.
- **Toast confirmations** when a mute starts, ends, or is lifted.

## Install

1. Install [BetterDiscord](https://betterdiscord.app/).
2. Download [`LocalMute.plugin.js`](https://github.com/acequint0/discord-local-mute/releases/latest/download/LocalMute.plugin.js)
   from the latest release.
3. In Discord, open **User Settings → Plugins → Open Plugin Folder**.
4. Drop `LocalMute.plugin.js` into that folder.
5. Enable **LocalMute** in the plugins list. Press `Ctrl+R` to reload if Discord
   was already running.

## Use

- Right-click a user (message author, member list, or profile) → **Mute locally**
  → pick a duration.
- Their messages disappear from every channel instantly and stay hidden until the
  time is up. A toast confirms the mute and the expiry.
- Right-click the same user again → **Unmute locally (N left)** to end it early.
- Mutes are saved locally and survive a Discord restart; expired ones are cleaned
  up automatically.

## Limits

- It hides messages, it does not suppress notifications or pings. A muted user
  can still trigger a notification, and their channel stays unread.
- It hides chat messages only — not their typing indicator, DMs, profile, or
  reactions.
- Client-side only: it never affects the server, other people's views, or your
  ability to interact with them elsewhere.
- BetterDiscord only. Vencord's plugin API is different, so this file won't load
  there.

## Development

The plugin is a single file with no build step and no dependencies. BetterDiscord
loads it straight from the plugins folder.

1. Copy `LocalMute.plugin.js` into your BetterDiscord plugins folder while
   developing.
2. Edit the copy, then press `Ctrl+R` in Discord to reload it.
3. Check the Discord console for plugin errors; `stop()` removes styles, the
   mutation observer, and the context-menu patch cleanly, so reloads are safe.

State is kept through `BdApi.Data` under the `LocalMute` plugin id, so deleting
the plugin's data folder resets all mutes.

### Releasing

1. Bump `@version` in the file header.
2. Commit and push to `main`.
3. Create a release tagged `v<version>` and attach `LocalMute.plugin.js` so the
   "latest download" link above keeps working.

## License

[MIT](LICENSE) © 2026 acequint0
