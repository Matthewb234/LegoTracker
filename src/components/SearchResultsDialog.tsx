import { useEffect, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog.tsx";
import { CollectionGrid } from "@/features/collection/CollectionGrid.tsx";
import { CollectionFilterDialog } from "@/features/collection/CollectionFilterDialog.tsx";
import { CollectionSortMenu } from "@/features/collection/CollectionSortMenu.tsx";
import { useCollectionView } from "@/features/collection/useCollectionView.ts";
import { useOwnedSetIds } from "@/features/collection/useOwnedSetIds.ts";
import { useAuth } from "@/providers/auth/AuthContext.ts";
import { searchSets } from "@/lib/api.ts";
import type { CollectionItem, LegoSet, SetListKind } from "@/types";

const MAX_RESULTS = 100;

const asItem = (set: LegoSet): CollectionItem => ({
    id: set.id,
    set_id: set.id,
    user_id: "",
    added_at: "",
    notes: null,
    quantity: null,
    sets: {...set, blind_box_series: set.blind_box_series ?? null},
});

type SearchResultsDialogProps = {
    query: string;
    total: number;
    list: SetListKind;
    ownerId?: string;
    onSelect: (set: LegoSet) => void;
    onClose: () => void;
};

export function SearchResultsDialog({ query, total, list, ownerId, onSelect, onClose }: SearchResultsDialogProps) {
    const [results, setResults] = useState<CollectionItem[]>([]);
    const [loading, setLoading] = useState(true);
    const view = useCollectionView(results);
    const { session } = useAuth();
    const ownedIds = useOwnedSetIds(results.map((item) => item.set_id), ownerId ? undefined : session?.user.id);

    useEffect(() => {
        let cancelled = false;
        searchSets(query, list, ownerId, MAX_RESULTS).then(({ data, error }) => {
            if (cancelled) return;
            if (error) console.error(error);
            setResults((data ?? []).map(asItem));
            setLoading(false);
        });
        return () => { cancelled = true; };
    }, [query, list, ownerId]);

    const description = loading
        ? "Searching..."
        : total > results.length
            ? `Showing the top ${results.length} of ${total.toLocaleString()} matches`
            : `${results.length} ${results.length === 1 ? "match" : "matches"}`;

    return (
        <Dialog defaultOpen onOpenChange={(open) => { if (!open) onClose(); }}>
            <DialogContent className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)] sm:max-w-3xl">
                <div className="flex items-center gap-2 pr-8">
                    <DialogHeader className="min-w-0 flex-1 gap-1">
                        <DialogTitle className="truncate">Results for “{query}”</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>
                    <CollectionFilterDialog value={view.filters} onChange={view.setFilters} themeOptions={view.themeOptions} bounds={view.bounds} />
                    <CollectionSortMenu value={view.sort} onChange={view.setSort} labels={{ recent: "Best Match" }} exclude={["quantity"]} />
                </div>
                <CollectionGrid
                    items={view.visibleItems}
                    ownedIds={ownedIds}
                    loading={loading}
                    isFiltered={view.isFiltered}
                    onClearFilters={view.clearFilters}
                    className="min-h-0"
                    onSelect={(item) => onSelect(item.sets)}
                />
            </DialogContent>
        </Dialog>
    );
}
