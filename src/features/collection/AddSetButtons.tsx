import {Check, Heart} from "lucide-react";
import {Button} from "@/components/ui/button.tsx";
import {useAuth} from "@/providers/auth/AuthContext.ts";
import {addToCollection, addToWishlist} from "./collectionUtils.ts";
import {useSetOwnership} from "./useSetOwnership.ts";
import type {LegoSet} from "@/types";

type AddSetButtonsProps = {
    legoSet: LegoSet;
    onClose: () => void;
};

export function AddSetButtons({legoSet, onClose}: AddSetButtonsProps) {
    const {session} = useAuth();
    const owned = useSetOwnership(legoSet.id, session?.user.id);

    return (
        <>
            {owned.collection > 0 && (
                <p className="flex items-center justify-center gap-1.5 text-sm font-medium">
                    <Check className="size-4 text-primary"/>
                    In your collection{owned.collection > 1 && ` · Qty ${owned.collection}`}
                </p>
            )}
            {owned.wishlist > 0 && (
                <p className="flex items-center justify-center gap-1.5 text-sm font-medium">
                    <Heart className="size-4 text-primary"/>
                    On your wishlist{owned.wishlist > 1 && ` · Qty ${owned.wishlist}`}
                </p>
            )}
            <Button className="w-full" onClick={() => addToCollection({legoSet, onClose})}>
                {owned.collection > 0 ? "Add Another" : "Add To Collection"}
            </Button>
            <Button variant="outline" className="w-full" onClick={() => addToWishlist({legoSet, onClose})}>
                Add To Wishlist
            </Button>
        </>
    );
}
