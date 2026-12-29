import {useEffect, useState} from "react";
import {getSetMinifigures} from "@/lib/api.ts";
import type {LegoSet, SetMinifigure} from "@/types";

const NONE: SetMinifigure[] = [];

export function useSetMinifigures(set: LegoSet) {
    const [loaded, setLoaded] = useState<{ setId: string; minifigures: SetMinifigure[] } | null>(null);

    useEffect(() => {
        let ignore = false;
        getSetMinifigures(set.id).then(({ data, error }) => {
            if (ignore) return;
            if (error) {
                console.error(error);
                return;
            }
            setLoaded({ setId: set.id, minifigures: data ?? [] });
        });
        return () => { ignore = true; };
    }, [set.id]);

    const minifigures = loaded?.setId === set.id ? loaded.minifigures : NONE;
    const total = minifigures.reduce((sum, item) => sum + item.quantity, 0);
    const isSingleFigure = Boolean(set.blind_box_series)
        || (set.theme === 'Collectible Minifigures' && total === 1);

    return isSingleFigure ? { minifigures: NONE, total: 0 } : { minifigures, total };
}
