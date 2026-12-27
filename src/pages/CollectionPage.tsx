import {useState} from "react";
import type {LegoSet} from "@/types";
import {useAuth} from "@/providers/auth/AuthContext.ts";
import {Button} from "@/components/ui/button.tsx";
import {SetListView, type ViewingSet} from "@/features/collection/SetListView.tsx";
import {useSetList} from "@/features/collection/useSetList.ts";
import {removeFromList} from "@/features/collection/collectionUtils.ts";

export function CollectionPage() {
    const {session} = useAuth();
    const [viewing, setViewing] = useState<ViewingSet | null>(null);
    const {items, loading, refresh} = useSetList("collection", session?.user.id);

    const remove = async (set: LegoSet) => {
        const remaining = await removeFromList("collection", set);
        if (remaining !== null) setViewing(remaining > 0 ? {set, quantity: remaining} : null);
        refresh();
    };

    return (
        <SetListView
            list="collection"
            ownerId={session?.user.id}
            items={items}
            loading={loading}
            hintText="Search Your Collection..."
            notOwnedMessage="Not in your collection"
            viewing={viewing}
            onViewingChange={setViewing}
        >
            {viewing && (
                <div className="text-center rounded-b-xl bg-muted/50 -m-4 p-4">
                    <Button className="w-full" onClick={() => remove(viewing.set)}>
                        Remove From Collection
                    </Button>
                </div>
            )}
        </SetListView>
    );
}
