import type { CollectionItem, SetListKind } from "@/types";
import { CollectionCard, CollectionCardSkeleton } from "./CollectionCard.tsx";
import {Empty, EmptyContent, EmptyDescription, EmptyMedia, EmptyTitle} from "@/components/ui/empty.tsx";
import {FunnelX, PackageX} from "lucide-react";
import {Button} from "@/components/ui/button.tsx";
import {cn} from "cn";

type CollectionGridProps = {
    list?: SetListKind;
    items: CollectionItem[];
    ownedIds?: ReadonlySet<string>;
    loading: boolean;
    onSelect: (item: CollectionItem) => void;
    className?: string;
    isFiltered?: boolean;
    onClearFilters?: () => void;
};

export function CollectionGrid({ list = "collection", items, ownedIds, loading, onSelect, className, isFiltered, onClearFilters }: CollectionGridProps) {
    if (!loading && items.length === 0 && isFiltered) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Empty>
                    <EmptyMedia variant="icon" className="size-18">
                        <FunnelX className="size-10"/>
                    </EmptyMedia>
                    <EmptyTitle>No Matching Sets</EmptyTitle>
                    <EmptyDescription>
                        No Sets Match Your Filters
                    </EmptyDescription>
                    {onClearFilters && (
                        <EmptyContent>
                            <Button variant="outline" onClick={onClearFilters}>Clear Filters</Button>
                        </EmptyContent>
                    )}
                </Empty>
            </div>
        );
    }

    if (!loading && items.length === 0) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Empty>
                    <EmptyMedia variant="icon" className="size-18">
                        <PackageX className="size-10"/>
                    </EmptyMedia>
                    <EmptyTitle>{list === "wishlist" ? "Wishlist" : "Collection"} Empty</EmptyTitle>
                    <EmptyDescription>
                        There Are No Sets In This {list === "wishlist" ? "Wishlist" : "Collection"}
                    </EmptyDescription>
                </Empty>
            </div>
        );
    }

    return (
        <div className={cn("rounded-lg overflow-y-auto overscroll-contain -ml-4 -mr-2 -mb-4", className)}>
            <div className="grid py-4 pl-4 pr-2 gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {loading
                    ? Array.from({ length: 8 }).map((_, i) => <CollectionCardSkeleton key={i} />)
                    : items.map((item) => (
                        <CollectionCard key={item.id} item={item} owned={ownedIds?.has(item.set_id)} onClick={() => onSelect(item)} />
                    ))
                }
            </div>
        </div>
    );
}