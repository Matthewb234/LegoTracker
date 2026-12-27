import type {CollectionItem} from "@/types";
import {splitCollection} from "@/features/collection/collectionSplit.ts";

const TOP_THEME_COUNT = 3;

const countPieces = (items: CollectionItem[]) =>
    items.reduce((sum, item) => sum + (item.sets.piece_count ?? 0) * (item.quantity ?? 1), 0);

export function buildSnapshot(items: CollectionItem[], now = new Date()) {
    const {sets, figures} = splitCollection(items);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const themes = new Map<string, number>();

    for (const {sets: {theme}} of sets) {
        if (theme) themes.set(theme, (themes.get(theme) ?? 0) + 1);
    }

    const bySize = sets
        .filter((item) => item.sets.piece_count)
        .sort((a, b) => b.sets.piece_count! - a.sets.piece_count!);
    const byAge = sets
        .filter((item) => item.sets.year_released)
        .sort((a, b) => a.sets.year_released! - b.sets.year_released!);

    return {
        setCount: sets.length,
        figureCount: figures.length,
        pieces: countPieces(items),
        newPieces: countPieces(items.filter((item) => new Date(item.added_at).getTime() >= monthStart)),
        topThemes: [...themes]
            .map(([name, count]) => ({name, count}))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
            .slice(0, TOP_THEME_COUNT),
        biggest: bySize.at(0) ?? null,
        oldest: byAge.at(0) ?? null,
    };
}
