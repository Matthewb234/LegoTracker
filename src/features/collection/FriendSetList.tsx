import {useEffect, useState} from "react";
import {useParams} from "react-router";
import {SetListView, type ViewingSet} from "./SetListView.tsx";
import {useSetList} from "./useSetList.ts";
import {getProfile} from "@/lib/api.ts";
import type {Profile, SetListKind} from "@/types";

export function FriendSetList({list}: { list: SetListKind }) {
    const {userId} = useParams<{ userId: string }>();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [viewing, setViewing] = useState<ViewingSet | null>(null);
    const {items, loading} = useSetList(list, userId);
    const ownerName = profile?.display_name;
    const listName = list === "wishlist" ? "Wishlist" : "Collection";

    useEffect(() => {
        if (!userId) return;
        let ignore = false;

        getProfile(userId).then(({data, error}) => {
            if (ignore) return;
            if (error) console.error(error);
            else setProfile(data);
        });

        return () => { ignore = true; };
    }, [userId]);

    return (
        <SetListView
            list={list}
            ownerId={userId}
            items={items}
            loading={loading}
            title={ownerName ? `${ownerName}'s ${listName}` : listName}
            hintText={ownerName ? `Search ${ownerName}'s ${listName}...` : `Search ${listName}...`}
            notOwnedMessage={ownerName ? `Not in ${ownerName}'s ${list}` : `Not in this ${list}`}
            viewing={viewing}
            onViewingChange={setViewing}
        />
    );
}
