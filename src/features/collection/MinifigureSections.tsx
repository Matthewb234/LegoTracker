import {useMemo} from "react";
import {cn} from "cn";
import {UserRoundX} from "lucide-react";
import type {CollectionItem, SetListKind} from "@/types";
import {CollectionCard, CollectionCardSkeleton} from "./CollectionCard.tsx";
import {groupBySeries} from "./collectionSplit.ts";
import {Empty, EmptyDescription, EmptyMedia, EmptyTitle} from "@/components/ui/empty.tsx";

type MinifigureSectionsProps = {
    list: SetListKind;
    items: CollectionItem[];
    loading: boolean;
    onSelect: (item: CollectionItem) => void;
    className?: string;
};

export function MinifigureSections({list, items, loading, onSelect, className}: MinifigureSectionsProps) {
    const series = useMemo(() => groupBySeries(items), [items]);

    if (!loading && items.length === 0) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Empty>
                    <EmptyMedia variant="icon" className="size-18">
                        <UserRoundX className="size-10"/>
                    </EmptyMedia>
                    <EmptyTitle>No Minifigures</EmptyTitle>
                    <EmptyDescription>
                        There Are No Minifigures In This {list === "wishlist" ? "Wishlist" : "Collection"}
                    </EmptyDescription>
                </Empty>
            </div>
        );
    }

    return (
        <div className={cn("rounded-lg overflow-y-auto overscroll-contain -ml-4 -mr-2 -mb-4", className)}>
            {loading ? (
                <div className="grid py-4 pl-4 pr-2 gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {Array.from({length: 8}).map((_, i) => <CollectionCardSkeleton key={i}/>)}
                </div>
            ) : (
                series.map((group) => {
                    const owned = group.items.length;
                    return (
                        <section key={group.key} className="py-4 pl-4 pr-2">
                            <h2 className="mb-3 text-lg font-semibold">
                                {group.name}
                                <span className="ml-2 text-sm font-normal text-muted-foreground">
                                    {[group.year, `${owned} ${owned === 1 ? "figure" : "figures"}`].filter(Boolean).join(" · ")}
                                </span>
                            </h2>
                            <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                                {group.items.map((item) => (
                                    <CollectionCard key={item.id} item={item} onClick={() => onSelect(item)}/>
                                ))}
                            </div>
                        </section>
                    );
                })
            )}
        </div>
    );
}
