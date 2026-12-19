import { useState } from "react";
import { Funnel } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Slider } from "@/components/ui/slider.tsx";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog.tsx";
import {
    countActiveFilters,
    EMPTY_FILTERS,
    normalizeRange,
    type CollectionBounds,
    type CollectionFilters,
    type Range,
    type ThemeOption,
} from "./collectionFilter.ts";

const sectionClass = "m-1 flex flex-col gap-2 rounded-lg p-3 outline-2 outline-primary";

type CollectionFilterDialogProps = {
    value: CollectionFilters;
    onChange: (value: CollectionFilters) => void;
    themeOptions: ThemeOption[];
    bounds: CollectionBounds;
};

export function CollectionFilterDialog({ value, onChange, themeOptions, bounds }: CollectionFilterDialogProps) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<CollectionFilters>(EMPTY_FILTERS);
    const [query, setQuery] = useState("");

    const activeCount = countActiveFilters(value);
    const normalizedQuery = query.trim().toLowerCase();
    const visibleThemes = normalizedQuery
        ? themeOptions.filter((option) => option.name.toLowerCase().includes(normalizedQuery))
        : themeOptions;

    const handleOpenChange = (next: boolean) => {
        if (next) {
            setDraft(value);
            setQuery("");
        }
        setOpen(next);
    };

    const toggleTheme = (id: number, checked: boolean) => {
        setDraft((current) => ({
            ...current,
            themes: checked ? [...current.themes, id] : current.themes.filter((themeId) => themeId !== id),
        }));
    };

    const apply = () => {
        onChange(draft);
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger
                render={
                    <Button
                        variant="outline"
                        className="relative"
                        aria-label={activeCount ? `Filter (${activeCount} active)` : "Filter"}
                    />
                }
            >
                <Funnel />
                <span className="hidden sm:inline">Filter</span>
                {activeCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground tabular-nums">
                        {activeCount}
                    </span>
                )}
            </DialogTrigger>
            <DialogContent className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto]">
                <DialogHeader>
                    <DialogTitle>Filter</DialogTitle>
                </DialogHeader>
                <div className="-m-1 flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain p-1">
                    <section className={sectionClass}>
                        <div className="flex items-baseline justify-between">
                            <h3 className="font-medium">Themes</h3>
                            {draft.themes.length > 0 && (
                                <span className="text-xs text-muted-foreground">
                                    {draft.themes.length} selected
                                </span>
                            )}
                        </div>
                        <Input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search themes..."
                            aria-label="Search themes"
                        />
                        <div className="-mx-1 max-h-64 min-h-24 overflow-y-auto overscroll-contain">
                            {visibleThemes.length === 0 ? (
                                <p className="px-2 py-4 text-center text-muted-foreground">
                                    {themeOptions.length === 0 ? "No themes in this collection" : "No themes match your search"}
                                </p>
                            ) : (
                                visibleThemes.map((option) => (
                                    <label
                                        key={option.id}
                                        className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-muted"
                                    >
                                        <Checkbox
                                            checked={draft.themes.includes(option.id)}
                                            onCheckedChange={(checked) => toggleTheme(option.id, checked)}
                                        />
                                        <span className="flex-1 truncate">{option.name}</span>
                                        <span className="text-muted-foreground tabular-nums">{option.count}</span>
                                    </label>
                                ))
                            )}
                        </div>
                    </section>
                    <RangeFilter
                        title="Year Released"
                        bounds={bounds.year}
                        value={draft.year}
                        onChange={(year) => setDraft((current) => ({ ...current, year }))}
                        format={String}
                    />
                    <RangeFilter
                        title="Piece Count"
                        bounds={bounds.pieces}
                        value={draft.pieces}
                        onChange={(pieces) => setDraft((current) => ({ ...current, pieces }))}
                        format={(n) => n.toLocaleString()}
                    />
                </div>
                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => setDraft(EMPTY_FILTERS)}
                        disabled={countActiveFilters(draft) === 0}
                    >
                        Clear
                    </Button>
                    <Button onClick={apply}>Apply</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

type RangeFilterProps = {
    title: string;
    bounds: Range | null;
    value: Range | null;
    onChange: (value: Range | null) => void;
    format: (value: number) => string;
};

function RangeFilter({ title, bounds, value, onChange, format }: RangeFilterProps) {
    if (!bounds || bounds[0] === bounds[1]) return null;
    const current = value ?? bounds;

    return (
        <section className={sectionClass}>
            <div className="flex items-baseline justify-between">
                <h3 className="font-medium">{title}</h3>
                <span className="text-xs text-muted-foreground tabular-nums">
                    {format(current[0])} – {format(current[1])}
                </span>
            </div>
            <Slider
                className="py-2"
                min={bounds[0]}
                max={bounds[1]}
                value={current}
                onValueChange={(next) => {
                    if (Array.isArray(next)) onChange(normalizeRange([next[0], next[1]], bounds));
                }}
                aria-label={title}
            />
        </section>
    );
}
