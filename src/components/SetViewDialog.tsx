import type {LegoSet} from "@/types";
import { useRef, useState } from "react";
import {
    Dialog,
    DialogContent
} from "@/components/ui/dialog.tsx"
import BrickIcon from '../assets/brick-icon.svg?react';
import CalendarIcon from '../assets/calendar-icon.svg?react';
import MinifigIcon from '../assets/minifig-icon.svg?react';
import PoundIcon from '../assets/pound-icon.svg?react';
import {SetImage} from "@/components/SetImage.tsx";
import {SetMinifiguresView} from "@/components/SetMinifiguresView.tsx";
import {useSetMinifigures} from "@/hooks/useSetMinifigures.ts";
import {cn} from "cn";


interface SetViewDialogProps {
    set: LegoSet;
    quantity?: number;
    close: () => void;
    children?: React.ReactNode;
}

export function SetViewDialog({ set, quantity, close, children } : SetViewDialogProps) {
    const focusRef = useRef<HTMLDivElement>(null);
    const [view, setView] = useState<'initial' | 'minifigures' | 'details'>('initial');
    const { minifigures, total, status } = useSetMinifigures(set);

    return (
        <Dialog defaultOpen={Boolean(set)} onOpenChange={close}>
            <DialogContent
                className={cn(
                    "max-h-9/10 outline-2 outline-primary text-center",
                    view === 'minifigures' && "flex flex-col"
                )}
                showCloseButton={false}
                initialFocus={focusRef}
            >
                {view === 'minifigures' ? (
                    <SetMinifiguresView
                        setName={set.name}
                        minifigures={minifigures}
                        total={total}
                        status={status}
                        onBack={() => setView('details')}
                    />
                ) : (
                    <>
                        <div className="bg-primary-darkened rounded-t-xl rounded-b-[2rem] outline-2 outline-primary p-4 -m-4 sm:p-6" ref={focusRef}>
                            <SetImage className="rounded-xl w-full aspect-4/3 p-3 sm:p-4" src={set.image_url} alt={set.name ?? "set image"} isFigure={Boolean(set.blind_box_series)}/>
                        </div>
                        <div className="pt-2 sm:pt-4 ">
                            {set.theme && (
                                <p className="text-xs">{/lego/i.test(set.theme) ? set.theme : "LEGO " + set.theme}</p>
                            )}
                            <p className="text-xl font-bold">{set.name}</p>
                            {quantity && <p>{"Qty: " + quantity}</p>}
                        </div>
                        <div className={cn("grid text-xs pb-4", total > 0 ? "grid-cols-4" : "grid-cols-3")}>
                            <div className="flex flex-col items-center">
                                <BrickIcon className="size-6"/>
                                <p>Pieces</p>
                                <p>{set.piece_count}</p>
                            </div>
                            <div className="flex flex-col items-center">
                                <CalendarIcon className="size-6"/>
                                <p>Year</p>
                                <p>{set.year_released}</p>
                            </div>
                            <div className="flex flex-col items-center">
                                <PoundIcon className="size-6"/>
                                <p>Set</p>
                                <p>{set.id}</p>
                            </div>
                            {total > 0 && (
                                <button
                                    type="button"
                                    autoFocus={view === 'details'}
                                    className="flex cursor-pointer flex-col items-center rounded-md
                                       outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                                    onClick={() => setView('minifigures')}
                                    aria-label={`View ${total} ${total === 1 ? "minifigure" : "minifigures"}`}
                                >
                                    <MinifigIcon className="size-6"/>
                                    <span>Minifigs</span>
                                    <span>{total}</span>
                                </button>
                            )}
                        </div>
                        {children}
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}
