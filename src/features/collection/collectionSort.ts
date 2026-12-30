import type { CollectionItem } from "@/types";

export type SortField = "recent" | "pieces" | "year" | "quantity";
export type SortDirection = "asc" | "desc";
export type Sort = { field: SortField; direction: SortDirection };

type SortOption = {
    field: SortField;
    label: string;
    directions?: Record<SortDirection, string>;
};

export const SORT_OPTIONS: readonly SortOption[] = [
    { field: "recent", label: "Recently Added" },
    { field: "pieces", label: "Pieces", directions: { desc: "High to Low", asc: "Low to High" } },
    { field: "year", label: "Year", directions: { desc: "Newest First", asc: "Oldest First" } },
    { field: "quantity", label: "Quantity", directions: { desc: "High to Low", asc: "Low to High" } },
];

export const DEFAULT_SORT: Sort = { field: "recent", direction: "desc" };

export function nextSort(current: Sort, field: SortField): Sort {
    const reverse = current.field === field && field !== "recent" && current.direction === "desc";
    return { field, direction: reverse ? "asc" : "desc" };
}

const byRecent = (a: CollectionItem, b: CollectionItem) =>
    b.added_at.localeCompare(a.added_at);

function byNumber(
    pick: (item: CollectionItem) => number | null | undefined,
    direction: SortDirection,
) {
    const sign = direction === "asc" ? 1 : -1;
    return (a: CollectionItem, b: CollectionItem) => {
        const av = pick(a);
        const bv = pick(b);
        if (av == null && bv == null) return byRecent(a, b);
        if (av == null) return 1;
        if (bv == null) return -1;
        return (av - bv) * sign || byRecent(a, b);
    };
}

const pickers: Record<Exclude<SortField, "recent">, (item: CollectionItem) => number | null | undefined> = {
    pieces: (item) => item.sets?.piece_count,
    year: (item) => item.sets?.year_released,
    quantity: (item) => item.quantity ?? 1,
};

export function sortCollection(items: CollectionItem[], { field, direction }: Sort): CollectionItem[] {
    return [...items].sort(field === "recent" ? byRecent : byNumber(pickers[field], direction));
}
