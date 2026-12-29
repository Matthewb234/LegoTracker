import {ArrowLeft} from "lucide-react";
import {Button} from "@/components/ui/button.tsx";
import {DialogTitle} from "@/components/ui/dialog.tsx";
import {SetImage} from "@/components/SetImage.tsx";
import {Spinner} from "@/components/ui/spinner.tsx";
import {minifigLabels} from "@/lib/minifigNames.ts";
import type {SetMinifigure} from "@/types";

type SetMinifiguresViewProps = {
    setName: string | null;
    minifigures: SetMinifigure[];
    total: number;
    status: 'loading' | 'error' | 'ready';
    onBack: () => void;
};

export function SetMinifiguresView({ setName, minifigures, total, status, onBack }: SetMinifiguresViewProps) {
    const labels = minifigLabels(minifigures.map(({ minifigs }) => minifigs.name));

    return (
        <>
            <div className="flex items-center gap-2 text-left">
                <Button variant="ghost" size="icon-sm" aria-label="Back to set" autoFocus onClick={onBack}>
                    <ArrowLeft/>
                </Button>
                <div className="min-w-0">
                    <DialogTitle>Minifigures ({total})</DialogTitle>
                    <p className="truncate text-xs text-muted-foreground">{setName}</p>
                </div>
            </div>
            {status !== 'ready' && (
                <div className="flex items-center justify-center py-12 text-muted-foreground">
                    {status === 'loading' ? <Spinner/> : "Couldn't load minifigures right now"}
                </div>
            )}
            <ul className="-mx-4 -mb-4 grid min-h-0 grid-cols-2 gap-3 overflow-y-auto overscroll-contain p-4 pt-1">
                {minifigures.map(({ quantity, minifigs }, index) => (
                    <li key={minifigs.id} className="flex flex-col gap-1 last:odd:col-span-2 last:odd:w-[calc(50%-0.375rem)] last:odd:justify-self-center">
                        <div className="relative">
                            <SetImage className="aspect-square w-full rounded-lg" src={minifigs.image_url} alt={minifigs.name} isFigure/>
                            {quantity > 1 && (
                                <span className="absolute top-1 right-1 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                                    ×{quantity}
                                </span>
                            )}
                        </div>
                        <div title={minifigs.name}>
                            <p className="line-clamp-2 text-sm font-medium">{labels[index].short}</p>
                            {labels[index].descriptor && (
                                <p className="line-clamp-2 text-xs text-muted-foreground">{labels[index].descriptor}</p>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        </>
    );
}
