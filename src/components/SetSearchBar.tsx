import {cn} from "cn";
import {InputGroup, InputGroupAddon, InputGroupInput} from "@/components/ui/input-group.tsx";
import {Check, Search} from "lucide-react";
import {SetImage} from "@/components/SetImage.tsx";
import {useEffect, useId, useState} from "react";
import {lookupSet, searchSets, searchSetsCount, searchSetsRemote} from "@/lib/api.ts";
import {Spinner} from "@/components/ui/spinner.tsx";
import type {LegoSet, SearchState, SetListKind, SetSummary} from "@/types";
import {useOwnedSetIds} from "@/features/collection/useOwnedSetIds.ts";
import {useAuth} from "@/providers/auth/AuthContext.ts";
import {SearchResultsDialog} from "@/components/SearchResultsDialog.tsx";

const MIN_QUERY_LENGTH = 2;
const REMOTE_MIN_QUERY_LENGTH = 3;
const DEBOUNCE_MS = 200;
const NOTICE_MS = 4000;

type Suggestion = { summary: SetSummary; full: LegoSet | null };

type SuggestionResults = {
    term: string;
    status: 'results' | 'empty' | 'error';
    items: Suggestion[];
    total: number;
};

type SetSearchBarProps = React.ComponentProps<"div"> & {
    onResult: (set: LegoSet) => void;
    hintText: string;
    list?: SetListKind;
    ownerId?: string;
    notOwnedMessage?: string;
};

export function SetSearchBar({
    onResult,
    hintText,
    className,
    list = "collection",
    ownerId,
    notOwnedMessage
}: SetSearchBarProps) {
    const [setNum, setSetNum] = useState<string>("");
    const [state, setState] = useState<SearchState>({status: 'idle'});
    const [notice, setNotice] = useState<string | null>(null);
    const [results, setResults] = useState<SuggestionResults | null>(null);
    const [searchPending, setSearchPending] = useState(false);
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [allResults, setAllResults] = useState<{ query: string; total: number } | null>(null);
    const listId = useId();

    const term = setNum.trim();
    const hasQuery = term.length >= MIN_QUERY_LENGTH;
    const searching = searchPending && hasQuery;
    const items = hasQuery && results ? results.items : [];
    const {session} = useAuth();
    const ownedIds = useOwnedSetIds(items.map((item) => item.summary.id), ownerId ? undefined : session?.user.id);
    const canSeeAll = hasQuery && results !== null && results.total > results.items.length;
    const optionCount = items.length + (canSeeAll ? 1 : 0);

    useEffect(() => {
        if (term.length < MIN_QUERY_LENGTH) return;
        let cancelled = false;

        const timer = setTimeout(async () => {
            setSearchPending(true);
            try {
                const [local, count] = await Promise.all([
                    searchSets(term, list, ownerId),
                    searchSetsCount(term, list, ownerId)
                ]);
                if (cancelled) return;
                let found: Suggestion[] = (local.data ?? []).map((set) => ({ summary: set, full: set }));
                let total = count.data ?? found.length;
                let failed = Boolean(local.error);
                if (local.error) console.error(local.error);
                if (count.error) console.error(count.error);

                if (found.length === 0 && !ownerId && term.length >= REMOTE_MIN_QUERY_LENGTH) {
                    const remote = await searchSetsRemote(term);
                    if (cancelled) return;
                    if (remote.error) console.error(remote.error);
                    found = (remote.data?.data ?? []).map((summary) => ({ summary, full: null }));
                    total = found.length;
                    failed = failed && Boolean(remote.error);
                }

                setResults({
                    term,
                    status: found.length ? 'results' : failed ? 'error' : 'empty',
                    items: found,
                    total
                });
                setActiveIndex(-1);
            } finally {
                if (!cancelled) setSearchPending(false);
            }
        }, DEBOUNCE_MS);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [term, list, ownerId]);

    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => {
            setNotice(null);
            setState((current) => current.status === 'error' ? {status: 'idle'} : current);
        }, NOTICE_MS);
        return () => clearTimeout(timer);
    }, [notice]);

    const lookup = async (value: string) => {
        setState({status: 'looking_up', setNum: value});
        const {data, error} = await lookupSet(value);
        if (error) {
            setState({status: 'error', message: error.message});
            console.error(error)
        } else {
            if (data) onResult(data.data);
            setState({status: 'idle'});
        }
    }

    const selectSuggestion = async (suggestion: Suggestion) => {
        setOpen(false);
        setSetNum("");
        if (suggestion.full) {
            onResult(suggestion.full);
        } else {
            await lookup(suggestion.summary.id);
        }
    }

    const searchSet = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (canSeeAll && activeIndex === items.length) {
            openAllResults();
            return;
        }
        const current = results?.term === term ? results.items : [];
        const chosen = current[activeIndex] ?? current[0];
        if (chosen) {
            await selectSuggestion(chosen);
            return;
        }
        setOpen(false);
        if (notOwnedMessage) {
            await lookupOwned(term, notOwnedMessage);
            return;
        }
        try {
            await lookup(term);
        } finally {
            setSetNum("");
        }
    }

    const openAllResults = () => {
        if (!results) return;
        setAllResults({ query: results.term, total: results.total });
        setOpen(false);
        setSetNum("");
    }

    const lookupOwned = async (value: string, message: string) => {
        setState({status: 'looking_up', setNum: value});
        setSetNum("");
        const {data, error} = await searchSets(value, list, ownerId);
        if (error) {
            setState({status: 'error', message: error.message});
            console.error(error);
        } else if (data?.[0]) {
            setState({status: 'idle'});
            onResult(data[0]);
        } else {
            setState({status: 'error', message});
            setNotice(message);
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown' && optionCount) {
            e.preventDefault();
            setOpen(true);
            setActiveIndex((i) => (i + 1) % optionCount);
        } else if (e.key === 'ArrowUp' && optionCount) {
            e.preventDefault();
            setOpen(true);
            setActiveIndex((i) => (i <= 0 ? optionCount - 1 : i - 1));
        } else if (e.key === 'Escape') {
            setOpen(false);
        }
    }

    const showList = open && hasQuery && (results !== null || searching);
    const optionId = (index: number) => `${listId}-option-${index}`;

    return (
        <div className={cn("flex flex-col", className)}>
            <form onSubmit={searchSet} className="relative">
                <InputGroup className="group" aria-invalid={state.status === 'error'}>
                    <InputGroupInput className="group-aria-invalid:placeholder:text-destructive"
                        value={setNum}
                        placeholder={notice ?? hintText}
                        onInput={() => {
                            setState({status: 'idle'});
                            setNotice(null);
                        }}
                        onChange={(e) => {
                            setSetNum(e.target.value);
                            setOpen(true);
                        }}
                        onFocus={() => setOpen(true)}
                        onBlur={() => setOpen(false)}
                        onKeyDown={handleKeyDown}
                        disabled={state.status == 'looking_up'}
                        aria-invalid={state.status == 'error'}
                        role="combobox"
                        aria-autocomplete="list"
                        aria-expanded={showList}
                        aria-controls={listId}
                        aria-activedescendant={showList && activeIndex >= 0 ? optionId(activeIndex) : undefined}
                    />
                    <InputGroupAddon>
                        {state.status == 'looking_up' || searching
                            ? (<Spinner />)
                            : <Search className="group-aria-invalid:text-destructive"/>
                        }
                    </InputGroupAddon>
                </InputGroup>
                {showList && (
                    <div
                        id={listId}
                        role="listbox"
                        className="absolute inset-x-0 top-full z-50 mt-1 rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10"
                        onMouseDown={(e) => e.preventDefault()}
                    >
                        {items.length > 0 ? (
                            <>
                            {items.map((item, index) => (
                                <button
                                    key={item.summary.id}
                                    id={optionId(index)}
                                    type="button"
                                    role="option"
                                    aria-selected={index === activeIndex}
                                    className={cn(
                                        "flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left",
                                        index === activeIndex && "bg-muted"
                                    )}
                                    onMouseEnter={() => setActiveIndex(index)}
                                    onClick={() => selectSuggestion(item)}
                                >
                                    <SetImage className="size-10 rounded-md p-0.5" iconClassName="size-6" src={item.summary.image_url}/>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{item.summary.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {[
                                                item.summary.id,
                                                item.summary.year_released,
                                                item.summary.piece_count != null ? `${item.summary.piece_count.toLocaleString()} pcs` : null
                                            ].filter(Boolean).join(" · ")}
                                        </p>
                                    </div>
                                    {ownedIds.has(item.summary.id) && (
                                        <Check className="size-4 shrink-0 text-primary" role="img" aria-label="In your collection"/>
                                    )}
                                </button>
                            ))}
                            {canSeeAll && results && (
                                <button
                                    id={optionId(items.length)}
                                    type="button"
                                    role="option"
                                    aria-selected={activeIndex === items.length}
                                    className={cn(
                                        "mt-1 w-full rounded-md border-t px-2 py-2 text-center text-sm font-medium text-primary",
                                        activeIndex === items.length && "bg-muted"
                                    )}
                                    onMouseEnter={() => setActiveIndex(items.length)}
                                    onClick={openAllResults}
                                >
                                    See all {results.total.toLocaleString()} results
                                </button>
                            )}
                            </>
                        ) : results && results.status !== 'results' && !searching ? (
                            <div className="px-2 py-3 text-center">
                                <p className="text-sm font-medium">
                                    {results.status === 'error' ? "Couldn't search sets right now" : "No sets found"}
                                </p>
                                <p className="text-xs text-muted-foreground">Try the set number instead</p>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center gap-2 px-2 py-3 text-sm text-muted-foreground">
                                <Spinner/> Searching...
                            </div>
                        )}
                    </div>
                )}
            </form>
            {allResults && (
                <SearchResultsDialog
                    query={allResults.query}
                    total={allResults.total}
                    list={list}
                    ownerId={ownerId}
                    onClose={() => setAllResults(null)}
                    onSelect={(set) => {
                        setAllResults(null);
                        onResult(set);
                    }}
                />
            )}
        </div>
    )
}
