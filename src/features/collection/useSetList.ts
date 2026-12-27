import {useCallback, useEffect, useState} from "react";
import type {CollectionItem, SetListKind} from "@/types";
import {getCollection, getWishlist} from "@/lib/api.ts";

export function useSetList(list: SetListKind, userId: string | undefined) {
    const [items, setItems] = useState<CollectionItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<"pending" | "ready" | "error">("pending");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        if (!userId) return;
        let ignore = false;

        const fetchItems = async () => {
            setLoading(true);
            const {data, error} = await (list === "wishlist" ? getWishlist(userId) : getCollection(userId));
            if (ignore) return;
            if (error) {
                console.error(error);
                setStatus("error");
            } else {
                setItems(data);
                setStatus("ready");
            }
        };

        fetchItems().finally(() => { if (!ignore) setLoading(false); });
        return () => { ignore = true; };
    }, [list, userId, refreshKey]);

    const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

    return {items, loading, status, refresh};
}
