import {useEffect, useState} from "react";
import {getOwnedSetIds} from "@/lib/api.ts";

const NONE_OWNED: ReadonlySet<string> = new Set();

export function useOwnedSetIds(setIds: string[], userId: string | undefined): ReadonlySet<string> {
    const [owned, setOwned] = useState<{ userId: string; ids: ReadonlySet<string> } | null>(null);
    const key = setIds.join(",");

    useEffect(() => {
        if (!userId || !key) return;
        let ignore = false;
        getOwnedSetIds(userId, key.split(",")).then(({data, error}) => {
            if (ignore) return;
            if (error) console.error(error);
            setOwned({userId, ids: new Set(data?.map((item) => item.set_id))});
        });
        return () => { ignore = true; };
    }, [key, userId]);

    return userId && owned?.userId === userId ? owned.ids : NONE_OWNED;
}
