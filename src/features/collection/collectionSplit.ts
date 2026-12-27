import type {CollectionItem} from "@/types";

export type FigureSeries = {
    key: string;
    name: string;
    year: number | null;
    items: CollectionItem[];
};

const suffixOf = (setId: string) => Number(setId.split("-")[1] ?? 0);

export function splitCollection(items: CollectionItem[]) {
    const sets: CollectionItem[] = [];
    const figures: CollectionItem[] = [];
    for (const item of items) {
        (item.sets.blind_box_series ? figures : sets).push(item);
    }
    return {sets, figures};
}

export function groupBySeries(figures: CollectionItem[]): FigureSeries[] {
    const groups = new Map<string, FigureSeries>();
    for (const item of figures) {
        const key = item.sets.id.split("-")[0];
        const group = groups.get(key) ?? {key, name: item.sets.blind_box_series ?? key, year: null, items: []};
        group.items.push(item);
        group.year = Math.max(group.year ?? 0, item.sets.year_released ?? 0) || null;
        groups.set(key, group);
    }
    for (const group of groups.values()) {
        group.items.sort((a, b) => suffixOf(a.sets.id) - suffixOf(b.sets.id));
    }
    return [...groups.values()].sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || Number(b.key) - Number(a.key));
}
