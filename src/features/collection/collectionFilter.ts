import type { CollectionItem } from "@/types";

export const UNKNOWN_THEME_ID = -1;

export type Range = [number, number];

export type CollectionFilters = {
    themes: number[];
    year: Range | null;
    pieces: Range | null;
};

export const EMPTY_FILTERS: CollectionFilters = { themes: [], year: null, pieces: null };

export type ThemeOption = {
    id: number;
    name: string;
    count: number;
};

export type CollectionBounds = {
    year: Range | null;
    pieces: Range | null;
};

const themeIdOf = (item: CollectionItem) => item.sets?.theme_id ?? UNKNOWN_THEME_ID;

export function getThemeOptions(items: CollectionItem[]): ThemeOption[] {
    const options = new Map<number, ThemeOption>();
    for (const item of items) {
        const id = themeIdOf(item);
        const existing = options.get(id);
        if (existing) {
            existing.count++;
        } else {
            const name = id === UNKNOWN_THEME_ID ? "Unknown" : item.sets?.theme ?? "Unknown";
            options.set(id, { id, name, count: 1 });
        }
    }
    return [...options.values()].sort((a, b) => {
        if (a.id === UNKNOWN_THEME_ID) return 1;
        if (b.id === UNKNOWN_THEME_ID) return -1;
        return a.name.localeCompare(b.name);
    });
}

function boundsOf(values: (number | null | undefined)[]): Range | null {
    let min = Infinity;
    let max = -Infinity;
    for (const value of values) {
        if (value == null) continue;
        if (value < min) min = value;
        if (value > max) max = value;
    }
    return min <= max ? [min, max] : null;
}

export function getBounds(items: CollectionItem[]): CollectionBounds {
    return {
        year: boundsOf(items.map((item) => item.sets?.year_released)),
        pieces: boundsOf(items.map((item) => item.sets?.piece_count)),
    };
}

export function normalizeRange(range: Range | null, bounds: Range | null): Range | null {
    if (!range || !bounds) return null;
    const low = Math.max(range[0], bounds[0]);
    const high = Math.min(range[1], bounds[1]);
    if (low > high) return null;
    if (low <= bounds[0] && high >= bounds[1]) return null;
    return [low, high];
}

export function countActiveFilters(filters: CollectionFilters): number {
    return filters.themes.length + (filters.year ? 1 : 0) + (filters.pieces ? 1 : 0);
}

const inRange = (value: number | null | undefined, range: Range | null) =>
    range === null || (value != null && value >= range[0] && value <= range[1]);

export function filterCollection(items: CollectionItem[], filters: CollectionFilters): CollectionItem[] {
    if (countActiveFilters(filters) === 0) return items;
    const selectedThemes = new Set(filters.themes);
    return items.filter((item) =>
        (selectedThemes.size === 0 || selectedThemes.has(themeIdOf(item)))
        && inRange(item.sets?.year_released, filters.year)
        && inRange(item.sets?.piece_count, filters.pieces),
    );
}
