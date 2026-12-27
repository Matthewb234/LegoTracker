import {useEffect, useState} from "react";
import {getConnections, getRecentSets} from "@/lib/api.ts";
import {buildActivity, type ActivityEntry} from "./activity.ts";

const ACTIVITY_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

type FriendActivityState =
    | {status: "pending"}
    | {status: "error"}
    | {status: "no-friends"}
    | {status: "ready"; entries: ActivityEntry[]; loadedAt: number};

async function loadActivity(): Promise<FriendActivityState> {
    const {data: friends, error} = await getConnections("accepted");
    if (error) throw error;

    const friendIds = friends.flatMap((friend) => friend.friend_id ?? []);
    if (friendIds.length === 0) return {status: "no-friends"};

    const loadedAt = Date.now();
    const since = new Date(loadedAt - ACTIVITY_WINDOW_MS).toISOString();
    const [collection, wishlist] = await Promise.all([
        getRecentSets("collection", friendIds, since),
        getRecentSets("wishlist", friendIds, since),
    ]);
    if (collection.error) throw collection.error;
    if (wishlist.error) throw wishlist.error;

    return {status: "ready", entries: buildActivity(friends, collection.data, wishlist.data), loadedAt};
}

export function useFriendActivity(userId: string) {
    const [state, setState] = useState<FriendActivityState>({status: "pending"});

    useEffect(() => {
        let ignore = false;

        loadActivity()
            .then((next) => { if (!ignore) setState(next); })
            .catch((error) => {
                console.error(error);
                if (!ignore) setState({status: "error"});
            });

        return () => { ignore = true; };
    }, [userId]);

    return state;
}
