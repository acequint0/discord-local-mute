# LocalMute (BetterDiscord plugin)

Mute someone **on your own account only**, for a fixed amount of time. It hides
their messages from you until the timer runs out, then they reappear on their
own. Nothing is sent to Discord and nobody else sees any difference.

## Install

1. Install [BetterDiscord](https://betterdiscord.app/).
2. Open **User Settings → Plugins → Open Plugin Folder**.
3. Drop `LocalMute.plugin.js` in there.
4. Enable **LocalMute** in the plugins list (Ctrl+R reloads Discord if it was
   already running).

## Use

- Right-click a user (message author, member list, or profile) → **Mute locally**
  → pick `5 minutes`, `15 minutes`, `30 minutes`, `1 hour`, `6 hours`,
  `1 day` or `3 days`.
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
