import {useEffect, useState} from "react";
import {Dialog, DialogContent, DialogDescription, DialogTitle} from "@/components/ui/dialog.tsx";
import {NativeSelect, NativeSelectOption} from "@/components/ui/native-select.tsx";
import {Spinner} from "@/components/ui/spinner.tsx";
import {SetImage} from "@/components/SetImage.tsx";
import {toast} from "@/components/ui/toast.tsx";
import {getBoxSeriesFigures, getBoxSeriesOptions, reportBoxCode} from "@/lib/api.ts";
import type {LegoSet} from "@/types";

type SeriesOption = {base_set: string; name: string; year_released: number | null; guessed: boolean};

type BoxFigurePickerProps = {
    boxCode: string;
    correction: boolean;
    onPicked: (set: LegoSet) => void;
    close: () => void;
};

export function BoxFigurePicker({boxCode, correction, onPicked, close}: BoxFigurePickerProps) {
    const [options, setOptions] = useState<SeriesOption[] | null>(null);
    const [baseSet, setBaseSet] = useState<string | null>(null);
    const [figures, setFigures] = useState<{baseSet: string; sets: LegoSet[]} | null>(null);
    const [saving, setSaving] = useState<string | null>(null);

    useEffect(() => {
        let ignore = false;
        getBoxSeriesOptions(boxCode).then(({data, error}) => {
            if (ignore) return;
            if (error) console.error(error);
            const list = data ?? [];
            setOptions(list);
            setBaseSet(list.find((o) => o.guessed)?.base_set ?? list[0]?.base_set ?? null);
        });
        return () => { ignore = true; };
    }, [boxCode]);

    useEffect(() => {
        if (!baseSet) return;
        let ignore = false;
        getBoxSeriesFigures(baseSet).then(({data, error}) => {
            if (ignore) return;
            if (error) console.error(error);
            setFigures({baseSet, sets: data ?? []});
        });
        return () => { ignore = true; };
    }, [baseSet]);

    const pick = async (set: LegoSet) => {
        setSaving(set.id);
        const {error} = await reportBoxCode(boxCode, set.id);
        setSaving(null);
        if (error) {
            console.error(error);
            toast.add({type: "error", description: "Couldn't save your pick"});
            return;
        }
        onPicked(set);
    };

    const loadingFigures = !figures || figures.baseSet !== baseSet;

    return (
        <Dialog defaultOpen onOpenChange={close}>
            <DialogContent className="max-h-9/10 flex flex-col gap-4">
                <div>
                    <DialogTitle>{correction ? "Which figure was inside?" : "We don't know this box yet"}</DialogTitle>
                    <DialogDescription>
                        {correction
                            ? "Pick the figure you got. It helps everyone's scans."
                            : "Pick the figure that was inside, and this box will be recognized next time. Not opened yet? Scan it again after opening."}
                    </DialogDescription>
                </div>
                {options === null ? (
                    <Spinner className="size-8 self-center"/>
                ) : options.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No blind-box series found.</p>
                ) : (
                    <>
                        <NativeSelect
                            className="w-full"
                            value={baseSet ?? ""}
                            onChange={(e) => setBaseSet(e.target.value)}
                            aria-label="Series"
                        >
                            {options.map((o) => (
                                <NativeSelectOption key={o.base_set} value={o.base_set}>
                                    {o.name}{o.year_released ? ` (${o.year_released})` : ""}
                                </NativeSelectOption>
                            ))}
                        </NativeSelect>
                        {loadingFigures ? (
                            <Spinner className="size-8 self-center"/>
                        ) : (
                            <div className="grid grid-cols-3 gap-2 overflow-y-auto min-h-0">
                                {figures.sets.map((set) => (
                                    <button
                                        key={set.id}
                                        type="button"
                                        className="flex flex-col items-center gap-1 rounded-lg p-1 text-xs hover:bg-muted disabled:opacity-50"
                                        disabled={saving !== null}
                                        onClick={() => pick(set)}
                                    >
                                        <SetImage className="rounded-lg w-full aspect-square" src={set.image_url} alt={set.name ?? set.id} isFigure/>
                                        <span className="line-clamp-2 text-center">{saving === set.id ? "Saving…" : set.name}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
