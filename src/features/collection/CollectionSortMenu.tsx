import { ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { isSortKey, SORT_OPTIONS, type SortKey } from "./collectionSort.ts";

type CollectionSortMenuProps = {
    value: SortKey;
    onChange: (value: SortKey) => void;
    labels?: Partial<Record<SortKey, string>>;
};

export function CollectionSortMenu({ value, onChange, labels }: CollectionSortMenuProps) {
    const options = SORT_OPTIONS.map((option) => ({ ...option, label: labels?.[option.value] ?? option.label }));
    const current = options.find((option) => option.value === value);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={<Button variant="outline" aria-label={`Sort: ${current?.label}`} />}
            >
                <ArrowUpDown />
                <span className="hidden sm:inline">{current?.label}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-52">
                <DropdownMenuRadioGroup
                    value={value}
                    onValueChange={(next) => { if (isSortKey(next)) onChange(next); }}
                >
                    {options.map((option) => (
                        <DropdownMenuRadioItem key={option.value} value={option.value}>
                            {option.label}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
