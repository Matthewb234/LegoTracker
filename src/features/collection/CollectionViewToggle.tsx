import type {CollectionTab} from "./useCollectionTab.ts";
import {ToggleGroup, ToggleGroupItem} from "@/components/ui/toggle-group.tsx";

type CollectionViewToggleProps = {
    tab: CollectionTab;
    onChange: (tab: CollectionTab) => void;
    setCount: number;
    figureCount: number;
};

export function CollectionViewToggle({tab, onChange, setCount, figureCount}: CollectionViewToggleProps) {
    return (
        <ToggleGroup
            variant="outline"
            spacing={0}
            className="w-full"
            value={[tab]}
            onValueChange={(values) => {
                const next = values[0];
                if (next === "sets" || next === "minifigures") onChange(next);
            }}
        >
            <ToggleGroupItem value="sets" className="flex-1">Sets ({setCount})</ToggleGroupItem>
            <ToggleGroupItem value="minifigures" className="flex-1">Minifigures ({figureCount})</ToggleGroupItem>
        </ToggleGroup>
    );
}
