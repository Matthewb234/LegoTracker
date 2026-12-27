import { useParams } from "react-router";
import { useEffect, useMemo, useState } from "react";
import { CustomTrigger } from "@/features/sidebar/CustomTrigger.tsx";
import { SetViewDialog } from "@/components/SetViewDialog.tsx";
import { SetSearchBar } from "@/components/SetSearchBar.tsx";
import { CollectionGrid } from "@/features/collection/CollectionGrid.tsx";
import { CollectionSortMenu } from "@/features/collection/CollectionSortMenu.tsx";
import { CollectionFilterDialog } from "@/features/collection/CollectionFilterDialog.tsx";
import { useCollectionView } from "@/features/collection/useCollectionView.ts";
import {CollectionViewToggle} from "@/features/collection/CollectionViewToggle.tsx";
import {useCollectionTab} from "@/features/collection/useCollectionTab.ts";
import {MinifigureSections} from "@/features/collection/MinifigureSections.tsx";
import {splitCollection} from "@/features/collection/collectionSplit.ts";
import { getCollection, getProfile } from "@/lib/api.ts";
import type { CollectionItem, LegoSet, Profile } from "@/types";

type Viewing = { set: LegoSet; quantity?: number };

export function FriendCollectionPage() {
    const { userId } = useParams<{ userId: string }>();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [items, setItems] = useState<CollectionItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [viewing, setViewing] = useState<Viewing | null>(null);
    const split = useMemo(() => splitCollection(items), [items]);
    const view = useCollectionView(split.sets);
    const [tab, setTab] = useCollectionTab();
    const ownerName = profile?.display_name;

    useEffect(() => {
        if (!userId) return;
        let ignore = false;

        const fetch = async () => {
            setLoading(true);
            const [profileRes, itemsRes] = await Promise.all([
                getProfile(userId),
                getCollection(userId)
            ]);
            if (ignore) return;

            if (profileRes.error) console.error(profileRes.error);
            else setProfile(profileRes.data);

            if (itemsRes.error) console.error(itemsRes.error);
            else setItems(itemsRes.data ?? []);
        };

        fetch().finally(() => { if (!ignore) setLoading(false); });
        return () => { ignore = true; };
    }, [userId]);

    return (
        <>
            <div className="flex flex-col flex-1 min-h-0 gap-2">
                <div className="flex flex-col gap-2 shrink-0">
                    <p className="text-lg font-bold truncate">
                        {ownerName ? `${ownerName}'s Collection` : "Collection"}
                    </p>
                    <div className="flex flex-row items-center gap-2">
                        <CustomTrigger />
                        <SetSearchBar
                            hintText={ownerName ? `Search ${ownerName}'s Collection...` : "Search Collection..."}
                            notOwnedMessage={ownerName ? `Not in ${ownerName}'s collection` : "Not in this collection"}
                            collectionUserId={userId}
                            className="w-full"
                            onResult={(set: LegoSet) => {
                                const owned = items.find((item) => item.set_id === set.id);
                                setViewing({ set, quantity: owned?.quantity ?? undefined });
                            }}
                        />
                        {tab === "sets" && (
                            <>
                                <CollectionFilterDialog value={view.filters} onChange={view.setFilters} themeOptions={view.themeOptions} bounds={view.bounds} />
                                <CollectionSortMenu value={view.sort} onChange={view.setSort} />
                            </>
                        )}
                    </div>
                </div>
                <CollectionViewToggle tab={tab} onChange={setTab} setCount={split.sets.length} figureCount={split.figures.length} />
                {tab === "sets" ? (
                    <CollectionGrid
                        items={view.visibleItems}
                        isFiltered={view.isFiltered}
                        onClearFilters={view.clearFilters}
                        loading={loading}
                        className="flex-1 min-h-0"
                        onSelect={(item) => setViewing({ set: item.sets, quantity: item.quantity ?? 1 })}
                    />
                ) : (
                    <MinifigureSections
                        items={split.figures}
                        loading={loading}
                        className="flex-1 min-h-0"
                        onSelect={(item) => setViewing({ set: item.sets, quantity: item.quantity ?? 1 })}
                    />
                )}
            </div>
            {viewing && (
                <SetViewDialog
                    set={viewing.set}
                    quantity={viewing.quantity}
                    close={() => setViewing(null)}
                />
            )}
        </>
    );
}