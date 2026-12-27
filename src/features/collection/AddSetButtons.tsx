import {Button} from "@/components/ui/button.tsx";
import {addToCollection, addToWishlist} from "./collectionUtils.ts";
import type {LegoSet} from "@/types";

type AddSetButtonsProps = {
    legoSet: LegoSet;
    onClose: () => void;
};

export function AddSetButtons({legoSet, onClose}: AddSetButtonsProps) {
    return (
        <>
            <Button className="w-full" onClick={() => addToCollection({legoSet, onClose})}>
                Add To Collection
            </Button>
            <Button variant="outline" className="w-full" onClick={() => addToWishlist({legoSet, onClose})}>
                Add To Wishlist
            </Button>
        </>
    );
}
