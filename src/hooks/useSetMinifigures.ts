import {useEffect, useState} from "react";
import {getSetMinifigures} from "@/lib/api.ts";
import type {LegoSet, SetMinifigure} from "@/types";

type LoadedMinifigures = { setId: string; minifigures: SetMinifigure[]; failed: boolean };

function visibleMinifigCount(set: LegoSet) {
    const count = set.minifig_count ?? 0;
    const isSingleFigure = Boolean(set.blind_box_series)
        || (set.theme === 'Collectible Minifigures' && count === 1);
    return isSingleFigure ? 0 : count;
}

export function useSetMinifigures(set: LegoSet) {
    const [loaded, setLoaded] = useState<LoadedMinifigures | null>(null);
    const total = visibleMinifigCount(set);
    const hasMinifigures = total > 0;

    useEffect(() => {
        if (!hasMinifigures) return;
        let ignore = false;
        getSetMinifigures(set.id).then(({ data, error }) => {
            if (ignore) return;
            if (error) console.error(error);
            setLoaded({ setId: set.id, minifigures: data ?? [], failed: Boolean(error) });
        });
        return () => { ignore = true; };
    }, [set.id, hasMinifigures]);

    const current = loaded?.setId === set.id ? loaded : null;
    return {
        total,
        minifigures: current?.minifigures ?? [],
        status: !current ? 'loading' as const : current.failed ? 'error' as const : 'ready' as const,
    };
}
