import type {CollectionItem, Connection, SetListKind} from "@/types";
import {splitCollection} from "@/features/collection/collectionSplit.ts";

const COLLAPSED_COUNT = 5;
const COLLAPSED_WISHLIST_LIMIT = 2;
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export type ActivityEntry = {
    key: string;
    list: SetListKind;
    friend: Connection;
    day: number;
    latest: number;
    items: CollectionItem[];
};

export function buildActivity(
    friends: Connection[],
    collectionItems: CollectionItem[],
    wishlistItems: CollectionItem[]
): ActivityEntry[] {
    const friendsById = new Map(friends.map((friend) => [friend.friend_id, friend]));
    const entries = new Map<string, ActivityEntry>();

    const collect = (list: SetListKind, items: CollectionItem[]) => {
        for (const item of items) {
            const friend = friendsById.get(item.user_id);
            if (!friend) continue;
            const latest = new Date(item.added_at).getTime();
            const day = new Date(latest).setHours(0, 0, 0, 0);
            const key = `${list}:${item.user_id}:${day}`;
            const entry = entries.get(key) ?? {key, list, friend, day, latest, items: []};
            entry.items.push(item);
            entry.latest = Math.max(entry.latest, latest);
            entries.set(key, entry);
        }
    };

    collect("collection", collectionItems);
    collect("wishlist", wishlistItems);

    return [...entries.values()].sort((a, b) =>
        b.day - a.day
        || Number(a.list === "wishlist") - Number(b.list === "wishlist")
        || b.latest - a.latest
    );
}

export function collapseActivity(entries: ActivityEntry[]) {
    const collectionCount = entries.filter((entry) => entry.list === "collection").length;
    const wishlistLimit = Math.max(COLLAPSED_WISHLIST_LIMIT, COLLAPSED_COUNT - collectionCount);
    let wishlistCount = 0;
    return entries
        .filter((entry) => entry.list === "collection" || ++wishlistCount <= wishlistLimit)
        .slice(0, COLLAPSED_COUNT);
}

const plural = (count: number, noun: string) => `${count.toLocaleString()} ${noun}${count === 1 ? "" : "s"}`;

export function describeItems(items: CollectionItem[]) {
    if (items.length === 1) return items[0].sets.name ?? `set ${items[0].set_id}`;
    const {sets, figures} = splitCollection(items);
    return [
        sets.length > 0 && plural(sets.length, "set"),
        figures.length > 0 && plural(figures.length, "minifigure"),
    ].filter(Boolean).join(" and ");
}

export function timeAgo(time: number, now: number) {
    const elapsed = now - time;
    if (elapsed < MINUTE_MS) return "just now";
    if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}m ago`;
    if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h ago`;
    return `${Math.floor(elapsed / DAY_MS)}d ago`;
}
