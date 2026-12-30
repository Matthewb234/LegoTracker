import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { nextSort, SORT_OPTIONS, type Sort, type SortField } from "./collectionSort.ts";

type CollectionSortMenuProps = {
    value: Sort;
    onChange: (value: Sort) => void;
    labels?: Partial<Record<SortField, string>>;
    exclude?: readonly SortField[];
};

export function CollectionSortMenu({ value, onChange, labels, exclude }: CollectionSortMenuProps) {
    const options = SORT_OPTIONS
        .filter((option) => !exclude?.includes(option.field))
        .map((option) => ({ ...option, label: labels?.[option.field] ?? option.label }));
    const current = options.find((option) => option.field === value.field);
    const currentDirection = current?.directions?.[value.direction];
    const currentLabel = currentDirection ? `${current?.label}: ${currentDirection}` : current?.label;
    const DirectionIcon = value.direction === "asc" ? ArrowUp : ArrowDown;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={<Button variant="outline" aria-label={`Sort: ${currentLabel}`} />}
            >
                <ArrowUpDown />
                <span className="hidden sm:inline">{currentLabel}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-64">
                <DropdownMenuRadioGroup value={value.field}>
                    {options.map((option) => (
                        <DropdownMenuRadioItem
                            key={option.field}
                            value={option.field}
                            onClick={() => onChange(nextSort(value, option.field))}
                        >
                            {option.label}
                            {option.directions && option.field === value.field && (
                                <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                                    {option.directions[value.direction]}
                                    <DirectionIcon className="size-3.5" />
                                </span>
                            )}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
