import type {LegoSet, SetListKind} from "@/types";
import {collectionDecrement, collectionInsert, wishlistDecrement, wishlistInsert} from "@/lib/api.ts";
import {toast} from "@/components/ui/toast.tsx";

type AddToListProps = {
    legoSet: LegoSet;
    onClose: () => void;
};

const addToList = async (list: SetListKind, {legoSet, onClose}: AddToListProps) => {
    let toastType = "error";
    let toastDescription = `Failed to add set to ${list}`;
    try {
        const {data, error} = await (list === "wishlist" ? wishlistInsert(legoSet.id) : collectionInsert(legoSet.id));
        if (error) {
            console.error(error);
        } else if (data) {
            toastType = "success";
            toastDescription = `Successfully added set to ${list}`;
            onClose();
        }
    } catch (error) {
        console.error(error);
    } finally {
        toast.add({type: toastType, description: toastDescription});
    }
}

export const addToCollection = (props: AddToListProps) => addToList("collection", props);

export const addToWishlist = (props: AddToListProps) => addToList("wishlist", props);

export const removeFromList = async (list: SetListKind, set: LegoSet) => {
    const {data, error} = await (list === "wishlist" ? wishlistDecrement(set.id) : collectionDecrement(set.id));
    if (error) {
        console.error(error);
        toast.add({type: "error", description: `Failed to remove set from ${list}`});
        return null;
    }
    const remaining = data?.id ? data.quantity ?? 1 : 0;
    toast.add({
        type: "success",
        description: remaining > 0
            ? `Successfully decreased set quantity in ${list}`
            : `Successfully removed set from ${list}`
    });
    return remaining;
}
