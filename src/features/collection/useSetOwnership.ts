import {useEffect, useState} from "react";
import {getSetOwnership} from "@/lib/api.ts";

type Ownership = { collection: number; wishlist: number };

const NOT_OWNED: Ownership = {collection: 0, wishlist: 0};

export function useSetOwnership(setId: string, userId: string | undefined): Ownership {
    const [loaded, setLoaded] = useState<Ownership & { key: string } | null>(null);
    const key = `${userId}:${setId}`;

    useEffect(() => {
        if (!userId) return;
        let ignore = false;
        getSetOwnership(userId, setId).then(([collection, wishlist]) => {
            if (ignore) return;
            if (collection.error) console.error(collection.error);
            if (wishlist.error) console.error(wishlist.error);
            setLoaded({
                key,
                collection: collection.data ? collection.data.quantity ?? 1 : 0,
                wishlist: wishlist.data ? wishlist.data.quantity ?? 1 : 0,
            });
        });
        return () => { ignore = true; };
    }, [key, setId, userId]);

    return loaded?.key === key ? loaded : NOT_OWNED;
}
