import {useEffect, useState} from "react";
import {Dialog, DialogContent, DialogDescription, DialogTitle} from "@/components/ui/dialog.tsx";
import {getBoxCodeStatus} from "@/lib/api.ts";

type DataSourcesDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

type BoxCodeStatus = {count: number; updatedAt: string | null};

const LSCAN_LICENSE = `Copyright (c) 2026 Oleksii Vasyliev

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

export function DataSourcesDialog({open, onOpenChange}: DataSourcesDialogProps) {
    const [status, setStatus] = useState<BoxCodeStatus | null>(null);

    useEffect(() => {
        if (!open) return;
        let ignore = false;
        getBoxCodeStatus().then(({data, count, error}) => {
            if (ignore) return;
            if (error) {
                console.error(error);
                return;
            }
            setStatus({count: count ?? 0, updatedAt: data?.[0]?.updated_at ?? null});
        });
        return () => { ignore = true; };
    }, [open]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-9/10 overflow-y-auto flex flex-col gap-4 text-sm">
                <div>
                    <DialogTitle>Data sources</DialogTitle>
                    <DialogDescription>Where the app's LEGO data comes from.</DialogDescription>
                </div>
                <section>
                    <h3 className="font-semibold">Rebrickable</h3>
                    <p className="text-muted-foreground">
                        Set and minifigure catalog and images, from{" "}
                        <a className="underline" href="https://rebrickable.com" target="_blank" rel="noreferrer">rebrickable.com</a>.
                    </p>
                </section>
                <section>
                    <h3 className="font-semibold">L-Scan</h3>
                    <p className="text-muted-foreground">
                        Minifigure box codes, from{" "}
                        <a className="underline" href="https://github.com/le0pard/lego-scanner" target="_blank" rel="noreferrer">le0pard/lego-scanner</a>,
                        used under the MIT License:
                    </p>
                    <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-muted p-2 text-xs">{LSCAN_LICENSE}</pre>
                </section>
                <section>
                    <h3 className="font-semibold">minifig-scanner</h3>
                    <p className="text-muted-foreground">
                        Minifigure box codes, from{" "}
                        <a className="underline" href="https://github.com/littleGex/minifig-scanner" target="_blank" rel="noreferrer">littleGex/minifig-scanner</a>,
                        released into the public domain.
                    </p>
                </section>
                <p className="text-xs text-muted-foreground">
                    {status === null
                        ? "Checking box codes…"
                        : `${status.count} box codes${status.updatedAt ? `, last updated ${new Date(status.updatedAt).toLocaleDateString()}` : ""}.`}
                </p>
            </DialogContent>
        </Dialog>
    );
}
