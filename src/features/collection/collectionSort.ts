import type { CollectionItem } from "@/types";

export const SORT_OPTIONS = [
    { value: "recent", label: "Recently Added" },
    { value: "pieces-desc", label: "Pieces: High to Low" },
    { value: "pieces-asc", label: "Pieces: Low to High" },
    { value: "year-asc", label: "Year: Oldest to Newest" },
    { value: "year-desc", label: "Year: Newest to Oldest" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

export const DEFAULT_SORT: SortKey = "recent";

export function isSortKey(value: unknown): value is SortKey {
    return SORT_OPTIONS.some((option) => option.value === value);
}

const byRecent = (a: CollectionItem, b: CollectionItem) =>
    b.added_at.localeCompare(a.added_at);

function byNumber(
    pick: (item: CollectionItem) => number | null | undefined,
    direction: 1 | -1,
) {
    return (a: CollectionItem, b: CollectionItem) => {
        const av = pick(a);
        const bv = pick(b);
        if (av == null && bv == null) return byRecent(a, b);
        if (av == null) return 1;
        if (bv == null) return -1;
        return (av - bv) * direction || byRecent(a, b);
    };
}

const comparators: Record<SortKey, (a: CollectionItem, b: CollectionItem) => number> = {
    "recent": byRecent,
    "pieces-desc": byNumber((item) => item.sets?.piece_count, -1),
    "pieces-asc": byNumber((item) => item.sets?.piece_count, 1),
    "year-asc": byNumber((item) => item.sets?.year_released, 1),
    "year-desc": byNumber((item) => item.sets?.year_released, -1),
};

export function sortCollection(items: CollectionItem[], sort: SortKey): CollectionItem[] {
    return [...items].sort(comparators[sort]);
}
