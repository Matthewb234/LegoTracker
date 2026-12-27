import {useState} from "react";
import type {LegoSet} from "@/types";
import {useAuth} from "@/providers/auth/AuthContext.ts";
import {Button} from "@/components/ui/button.tsx";
import {SetListView, type ViewingSet} from "@/features/collection/SetListView.tsx";
import {useSetList} from "@/features/collection/useSetList.ts";
import {addToCollection, removeFromList} from "@/features/collection/collectionUtils.ts";

export function WishlistPage() {
    const {session} = useAuth();
    const [viewing, setViewing] = useState<ViewingSet | null>(null);
    const {items, loading, refresh} = useSetList("wishlist", session?.user.id);

    const remove = async (set: LegoSet) => {
        const remaining = await removeFromList("wishlist", set);
        if (remaining !== null) setViewing(remaining > 0 ? {set, quantity: remaining} : null);
        refresh();
    };

    const moveToCollection = async (legoSet: LegoSet) => {
        await addToCollection({legoSet, onClose: () => setViewing(null)});
        refresh();
    };

    return (
        <SetListView
            list="wishlist"
            ownerId={session?.user.id}
            items={items}
            loading={loading}
            hintText="Search Your Wishlist..."
            notOwnedMessage="Not in your wishlist"
            viewing={viewing}
            onViewingChange={setViewing}
        >
            {viewing && (
                <div className="text-center rounded-b-xl bg-muted/50 -m-4 p-4 flex flex-col gap-3">
                    <Button className="w-full" onClick={() => moveToCollection(viewing.set)}>
                        Move To Collection
                    </Button>
                    <Button variant="outline" className="w-full" onClick={() => remove(viewing.set)}>
                        Remove From Wishlist
                    </Button>
                </div>
            )}
        </SetListView>
    );
}
