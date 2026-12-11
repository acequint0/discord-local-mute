/**
 * @name LocalMute
 * @author acequint0 & Freebuff
 * @description Mute someone on your own client only, for a set amount of time. Their messages are hidden from you and reappear when the timer ends. Nothing is sent to Discord and nobody else is affected.
 * @version 1.0.2
 */

"use strict";

const PLUGIN_ID = "LocalMute";
const STORAGE_KEY = "mutes";

/** Durations offered in the context menu, in minutes. */
const DURATIONS = [
    { label: "5 minutes", minutes: 5 },
    { label: "15 minutes", minutes: 15 },
    { label: "30 minutes", minutes: 30 },
    { label: "1 hour", minutes: 60 },
    { label: "6 hours", minutes: 360 },
    { label: "1 day", minutes: 1440 },
    { label: "3 days", minutes: 4320 }
];

/** Parses "chat-messages-<channelId>-<messageId>". */
const MESSAGE_ID_RE = /chat-messages-(\d{5,})-(\d{5,})$/;

module.exports = class LocalMute {
    constructor(meta) {
        this.meta = meta;
        /** @type {Record<string, {until: number, name: string}>} */
        this.mutes = {};
        this.observer = null;
        this.timer = null;
        this.unpatchContextMenu = null;
        this._messageStore = null;
    }

    /* ------------------------------------------------------------------ */
    /* Lifecycle                                                          */
    /* ------------------------------------------------------------------ */

    start() {
        this.mutes = BdApi.Data.load(PLUGIN_ID, STORAGE_KEY) || {};
        this.prune(false);

        this.injectStyles();
        this.patchUserMenu();
        this.watchMessages();
        this.tagExistingMessages();
        // The message store can still be warming up when we start, so try once more.
        this.retryTagging = setTimeout(() => this.tagExistingMessages(), 3000);

        this.timer = setInterval(() => this.prune(true), 1000);
    }

    stop() {
        clearInterval(this.timer);
        this.timer = null;
        clearTimeout(this.retryTagging);

        this.observer?.disconnect();
        this.observer = null;

        this.unpatchContextMenu?.();
        this.unpatchContextMenu = null;

        BdApi.DOM.removeStyle(PLUGIN_ID);
        this.save();
    }

    /* ------------------------------------------------------------------ */
    /* Muting                                                             */
    /* ------------------------------------------------------------------ */

    mute(user, minutes) {
        const until = Date.now() + minutes * 60 * 1000;
        this.mutes[user.id] = {
            until,
            name: user.globalName || user.username || user.id
        };
        this.save();
        this.injectStyles();
        BdApi.UI.showToast(
            `Muted ${this.mutes[user.id].name} on your client for ${minutesText(minutes)}.`,
            { type: "success" }
        );
    }

    unmute(userId) {
        const muted = this.mutes[userId];
        if (!muted) return;
        delete this.mutes[userId];
        this.save();
        this.injectStyles();
        BdApi.UI.showToast(`Unmuted ${muted.name}.`, { type: "info" });
    }

    /** Drops expired mutes, optionally telling the user about them. */
    prune(notify) {
        const now = Date.now();
        let changed = false;
        for (const [id, mute] of Object.entries(this.mutes)) {
            if (mute.until <= now) {
                delete this.mutes[id];
                changed = true;
                if (notify) BdApi.UI.showToast(`Mute ended: ${mute.name} is visible again.`, { type: "info" });
            }
        }
        if (changed) {
            this.save();
            this.injectStyles();
        }
        return changed;
    }

    save() {
        BdApi.Data.save(PLUGIN_ID, STORAGE_KEY, this.mutes);
    }

    /* ------------------------------------------------------------------ */
    /* Hiding messages                                                    */
    /* ------------------------------------------------------------------ */

    injectStyles() {
        BdApi.DOM.removeStyle(PLUGIN_ID);
        const rules = Object.keys(this.mutes).map(
            id => `li[data-lm-author="${id}"] { display: none !important; }`
        );
        if (rules.length) BdApi.DOM.addStyle(PLUGIN_ID, rules.join("\n"));
    }

    /**
     * Discord does not put the author id in the DOM, but every message list item
     * carries its message id, which the message store can resolve to an author.
     * We copy that onto the <li> so a plain CSS rule can hide it.
     */
    tagMessage(li) {
        const raw = this.resolveMessageId(li);
        if (!raw || li.dataset.lmMessage === raw) return;

        const match = MESSAGE_ID_RE.exec(raw);
        if (!match) return;

        const message = this.messageStore?.getMessage?.(match[1], match[2]);
        const authorId = message?.author?.id;
        if (!authorId) return; // retried later, the store may still be loading

        li.dataset.lmMessage = raw;
        li.dataset.lmAuthor = authorId;
    }

    resolveMessageId(li) {
        if (li.id?.startsWith("chat-messages-")) return li.id;
        if (li.dataset.listItemId?.includes("___")) return li.dataset.listItemId.split("___").pop();
        return li.querySelector('[id^="chat-messages-"]')?.id || "";
    }

    tagExistingMessages() {
        for (const li of document.querySelectorAll('li[data-list-item-id^="chat-messages"], li[id^="chat-messages-"]')) {
            this.tagMessage(li);
        }
    }

    watchMessages() {
        this.observer = new MutationObserver(mutations => {
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (node.nodeType !== Node.ELEMENT_NODE) continue;

                    if (node.tagName === "LI") this.tagMessage(node);
                    for (const li of node.querySelectorAll('li[data-list-item-id^="chat-messages"], li[id^="chat-messages-"]')) {
                        this.tagMessage(li);
                    }
                }
            }
        });

        this.observer.observe(document.body, { childList: true, subtree: true });
    }

    get messageStore() {
        if (!this._messageStore) {
            try {
                this._messageStore = BdApi.Webpack.getStore?.("MessageStore")
                    ?? BdApi.Webpack.getByKeys("getMessage", "getMessages");
            }
            catch {
                this._messageStore = null;
            }
        }
        return this._messageStore;
    }

    /* ------------------------------------------------------------------ */
    /* Context menu                                                       */
    /* ------------------------------------------------------------------ */

    patchUserMenu() {
        this.unpatchContextMenu = BdApi.ContextMenu.patch("user-context", (tree, props) => {
            const user = props?.user;
            if (!user || user.id === currentUserId()) return;

            const muted = this.mutes[user.id];
            const items = [{ type: "separator" }];

            if (muted) {
                items.push({
                    type: "text",
                    id: "localmute-unmute",
                    label: `Unmute locally (${remainingText(muted.until)} left)`,
                    action: () => this.unmute(user.id)
                });
            }
            else {
                items.push({
                    type: "submenu",
                    id: "localmute-mute",
                    label: "Mute locally",
                    children: DURATIONS.map(duration => ({
                        type: "text",
                        id: `localmute-mute-${duration.minutes}`,
                        label: duration.label,
                        action: () => this.mute(user, duration.minutes)
                    }))
                });
            }

            const built = BdApi.ContextMenu.buildMenuChildren(items);
            const children = Array.isArray(tree.props?.children)
                ? tree.props.children
                : [tree.props.children].filter(Boolean);
            tree.props.children = [...children, ...built];
        });
    }
};

/* ---------------------------------------------------------------------- */
/* Helpers                                                                */
/* ---------------------------------------------------------------------- */

function currentUserId() {
    try {
        const user = BdApi.Webpack.getStore("UserStore")?.getCurrentUser?.();
        return user?.id ?? null;
    }
    catch {
        return null;
    }
}

function remainingText(until) {
    const seconds = Math.max(0, Math.round((until - Date.now()) / 1000));
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (days) return `${days}d ${hours}h`;
    if (hours) return `${hours}h ${minutes}m`;
    if (minutes) return `${minutes}m ${secs}s`;
    return `${secs}s`;
}

function minutesText(minutes) {
    if (minutes < 60) return `${minutes} minutes`;
    if (minutes < 1440) return minutes === 60 ? "1 hour" : `${minutes / 60} hours`;
    return minutes === 1440 ? "1 day" : `${minutes / 1440} days`;
}
