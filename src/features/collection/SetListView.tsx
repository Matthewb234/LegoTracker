import {useMemo} from "react";
import type {ReactNode} from "react";
import {CustomTrigger} from "@/features/sidebar/CustomTrigger.tsx";
import {SetSearchBar} from "@/components/SetSearchBar.tsx";
import {SetViewDialog} from "@/components/SetViewDialog.tsx";
import {CollectionGrid} from "./CollectionGrid.tsx";
import {CollectionSortMenu} from "./CollectionSortMenu.tsx";
import {CollectionFilterDialog} from "./CollectionFilterDialog.tsx";
import {CollectionViewToggle} from "./CollectionViewToggle.tsx";
import {MinifigureSections} from "./MinifigureSections.tsx";
import {useCollectionView} from "./useCollectionView.ts";
import {useCollectionTab} from "./useCollectionTab.ts";
import {splitCollection} from "./collectionSplit.ts";
import type {CollectionItem, LegoSet, SetListKind} from "@/types";

export type ViewingSet = { set: LegoSet; quantity?: number };

type SetListViewProps = {
    list: SetListKind;
    ownerId: string | undefined;
    items: CollectionItem[];
    loading: boolean;
    title?: string;
    hintText: string;
    notOwnedMessage: string;
    viewing: ViewingSet | null;
    onViewingChange: (viewing: ViewingSet | null) => void;
    children?: ReactNode;
};

export function SetListView({
    list,
    ownerId,
    items,
    loading,
    title,
    hintText,
    notOwnedMessage,
    viewing,
    onViewingChange,
    children
}: SetListViewProps) {
    const split = useMemo(() => splitCollection(items), [items]);
    const view = useCollectionView(split.sets);
    const [tab, setTab] = useCollectionTab();

    const selectItem = (item: CollectionItem) => onViewingChange({set: item.sets, quantity: item.quantity ?? 1});

    return (
        <>
            <div className="flex flex-col flex-1 min-h-0 gap-2">
                {title && <p className="text-lg font-bold truncate shrink-0">{title}</p>}
                <div className="flex flex-row items-center gap-2 shrink-0">
                    <CustomTrigger />
                    <SetSearchBar
                        hintText={hintText}
                        notOwnedMessage={notOwnedMessage}
                        list={list}
                        ownerId={ownerId}
                        className="w-full"
                        onResult={(set: LegoSet) => {
                            const existing = items.find((item) => item.set_id === set.id);
                            onViewingChange({set, quantity: existing?.quantity ?? undefined});
                        }}
                    />
                    {tab === "sets" && (
                        <>
                            <CollectionFilterDialog value={view.filters} onChange={view.setFilters} themeOptions={view.themeOptions} bounds={view.bounds} />
                            <CollectionSortMenu value={view.sort} onChange={view.setSort} />
                        </>
                    )}
                </div>
                <CollectionViewToggle tab={tab} onChange={setTab} setCount={split.sets.length} figureCount={split.figures.length} />
                {tab === "sets" ? (
                    <CollectionGrid
                        list={list}
                        items={view.visibleItems}
                        isFiltered={view.isFiltered}
                        onClearFilters={view.clearFilters}
                        loading={loading}
                        className="flex-1 min-h-0"
                        onSelect={selectItem}
                    />
                ) : (
                    <MinifigureSections
                        list={list}
                        items={split.figures}
                        loading={loading}
                        className="flex-1 min-h-0"
                        onSelect={selectItem}
                    />
                )}
            </div>
            {viewing && (
                <SetViewDialog set={viewing.set} quantity={viewing.quantity} close={() => onViewingChange(null)}>
                    {children}
                </SetViewDialog>
            )}
        </>
    );
}
