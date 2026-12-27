import {CameraView} from "@/features/scan/CameraView.tsx";
import {Button} from "@/components/ui/button.tsx";
import {ArrowLeft, Search, X} from "lucide-react";
import {useNavigate} from "react-router";
import {useState} from "react";
import {lookupBoxCode, lookupSet} from "@/lib/api.ts";
import type {LegoSet, SearchState} from "@/types";
import {BoxFigurePicker} from "@/features/scan/BoxFigurePicker.tsx";
import {SetViewDialog} from "@/components/SetViewDialog.tsx";
import {addToCollection} from "@/features/collection/collectionUtils.ts";
import {Spinner} from "@/components/ui/spinner.tsx";
import type {ScanHint, ScanResult} from "@/features/scan/useBarcodeScanner.ts";
import {SetSearchBar} from "@/components/SetSearchBar.tsx";

const HINT_TEXT: Record<ScanHint, string> = {
    unreadable: "Code spotted but not readable. Move closer and hold steady.",
    slow: "Having trouble? Hold the box closer and avoid glare, or search instead.",
};

export function ScanPage() {
    const [state, setState] = useState<SearchState>({status: 'idle'});
    const [hint, setHint] = useState<ScanHint | null>(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const navigate = useNavigate();

    const onDecode = async (result: ScanResult)=> {
        setHint(null);
        if (result.kind === 'datamatrix') {
            const boxCode = parseBoxCode(result.text);
            if (!boxCode) {
                setState({status: 'error', message: "That's not a LEGO set or minifigure box code."});
                return;
            }
            await onBoxCode(boxCode);
            return;
        }
        const setNum = parseSetNumberFromQr(result.text);
        if (!setNum) {
            setState({status: 'error', message: "That's not a LEGO set or minifigure box code."});
            return;
        }
        setState({status: 'looking_up', setNum: setNum});
        const {data, error} = await lookupSet(setNum);
        if (error) {
            setState({status: 'error', message: error.message});
            console.error(error)
        } else if (data) {
            setState({status: "viewing", set: data.data})
        }
    }

    const onBoxCode = async (boxCode: string) => {
        setState({status: 'looking_up', setNum: boxCode});
        const {data, error} = await lookupBoxCode(boxCode);
        if (error || !data) {
            setState({status: 'error', message: error?.message ?? 'Box code lookup failed.'});
            if (error) console.error(error);
            return;
        }
        if (data.status === 'confirmed' || data.status === 'likely') {
            setState({
                status: 'viewing',
                set: data.set,
                boxCode,
                note: data.status === 'likely' ? 'This match comes from one source.' : undefined
            });
            return;
        }
        setState({status: 'picking', boxCode, correction: false});
    }

    const onPicked = (set: LegoSet) => setState({
        status: 'viewing',
        set,
        note: 'Thanks! This box will be recognized next time.'
    });

    const onClose = () => setState({status: 'idle'});

    const openSearch = () => {
        setHint(null);
        setSearchOpen(true);
    };

    const onSearchResult = (set: LegoSet) => {
        setSearchOpen(false);
        setState({status: 'viewing', set});
    };

    const scanning = state.status === 'idle' && !searchOpen;

    return (
        <div className="flex flex-col flex-1 min-h-0 relative">
            {!searchOpen && (
                <Button
                    className="fixed top-[calc(1rem+env(safe-area-inset-top))] left-[calc(1rem+env(safe-area-inset-left))] z-40 rounded-full size-15 sm:hidden"
                    onClick={() => navigate('/')}
                >
                    <ArrowLeft className="size-3/4"/>
                </Button>
            )}
            <CameraView
                className="flex-1 min-h-0 w-full object-cover"
                onDecode={(result) => onDecode(result)}
                onHint={setHint}
                active={scanning}
            />
            {scanning && hint && (
                <div className="absolute top-[calc(5.5rem+env(safe-area-inset-top))] inset-x-4 z-30 mx-auto max-w-sm rounded-xl bg-black/70 p-3 text-center text-sm text-white sm:top-4">
                    {HINT_TEXT[hint]}
                </div>
            )}
            {scanning && (
                <Button
                    variant="secondary"
                    className="absolute bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 z-30 -translate-x-1/2 rounded-full shadow-lg"
                    onClick={openSearch}
                >
                    <Search/>
                    Search instead
                </Button>
            )}
            {searchOpen && (
                <div className="absolute inset-0 z-40 flex flex-col gap-3 bg-background p-4 pt-[calc(1rem+env(safe-area-inset-top))]">
                    <div className="flex flex-row items-center gap-2">
                        <SetSearchBar onResult={onSearchResult} hintText="Set number or figure name..." className="w-full"/>
                        <Button variant="ghost" size="icon" aria-label="Back to scanning" onClick={() => setSearchOpen(false)}>
                            <X/>
                        </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">Sets: type the number printed on the box. Opened minifigures: type the figure's name.</p>
                </div>
            )}
            {state.status === 'looking_up' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <Spinner className="size-30 text-primary" />
                </div>
            )}
            {state.status === 'error' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 p-6">
                    <div className="w-full max-w-sm rounded-xl bg-background p-4 text-center flex flex-col gap-4">
                        <p className="text-sm">{state.message}</p>
                        <Button className="w-full" onClick={onClose}>Scan again</Button>
                    </div>
                </div>
            )}
            {state.status === 'viewing' && (
                <SetViewDialog set={state.set} close={onClose}>
                    <div className="text-center rounded-b-xl bg-muted/50 -m-4 p-4 flex flex-col gap-3">
                        {state.note && <p className="text-xs text-muted-foreground">{state.note}</p>}
                        <Button className="w-full" onClick={() => addToCollection({legoSet: state.set, onClose})}>
                            Add To Collection
                        </Button>
                        {state.boxCode && (
                            <Button
                                variant="link"
                                className="text-xs"
                                onClick={() => setState({status: 'picking', boxCode: state.boxCode!, correction: true})}
                            >
                                Not the right figure?
                            </Button>
                        )}
                    </div>
                </SetViewDialog>
            )}
            {state.status === 'picking' && (
                <BoxFigurePicker
                    boxCode={state.boxCode}
                    correction={state.correction}
                    onPicked={onPicked}
                    close={onClose}
                />
            )}
        </div>
    )
}

const LEGO_QR_PATTERN = /^https?:\/\/(?:www\.)?lego\.com\/go\/38\/(\d+)\//i;

function parseSetNumberFromQr(raw: string): string | null {
    const match = LEGO_QR_PATTERN.exec(raw.trim());
    if (!match) return null;
    return String(Number(match[1]));
}

const BOX_CODE_PATTERN = /^(\d{7})/;

function parseBoxCode(raw: string): string | null {
    return BOX_CODE_PATTERN.exec(raw.trim())?.[1] ?? null;
}


