import { useMemo, useState } from "react";
import type { CollectionItem } from "@/types";
import { DEFAULT_SORT, sortCollection, type SortKey } from "./collectionSort.ts";
import {
    countActiveFilters,
    EMPTY_FILTERS,
    filterCollection,
    getBounds,
    getThemeOptions,
    normalizeRange,
    type CollectionFilters,
} from "./collectionFilter.ts";

export function useCollectionView(items: CollectionItem[]) {
    const [sort, setSort] = useState<SortKey>(DEFAULT_SORT);
    const [selectedFilters, setFilters] = useState<CollectionFilters>(EMPTY_FILTERS);

    const themeOptions = useMemo(() => getThemeOptions(items), [items]);
    const bounds = useMemo(() => getBounds(items), [items]);

    const filters = useMemo<CollectionFilters>(() => {
        const available = new Set(themeOptions.map((option) => option.id));
        return {
            themes: selectedFilters.themes.filter((id) => available.has(id)),
            year: normalizeRange(selectedFilters.year, bounds.year),
            pieces: normalizeRange(selectedFilters.pieces, bounds.pieces),
        };
    }, [selectedFilters, themeOptions, bounds]);

    const visibleItems = useMemo(
        () => sortCollection(filterCollection(items, filters), sort),
        [items, filters, sort],
    );

    return {
        sort,
        setSort,
        filters,
        setFilters,
        clearFilters: () => setFilters(EMPTY_FILTERS),
        isFiltered: countActiveFilters(filters) > 0,
        themeOptions,
        bounds,
        visibleItems,
    };
}
