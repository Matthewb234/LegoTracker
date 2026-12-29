import {useMemo} from "react";
import {Link, useNavigate} from "react-router";
import {Camera, ChevronRight} from "lucide-react";
import {Button} from "@/components/ui/button.tsx";
import {Card, CardAction, CardContent, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from "@/components/ui/empty.tsx";
import {Skeleton} from "@/components/ui/skeleton.tsx";
import {SetImage} from "@/components/SetImage.tsx";
import type {CollectionItem, LegoSet} from "@/types";
import {buildSnapshot} from "./snapshot.ts";

type CollectionSnapshotProps = {
    items: CollectionItem[];
    status: "pending" | "ready" | "error";
    onSelect: (set: LegoSet) => void;
};

export function CollectionSnapshot({items, status, onSelect}: CollectionSnapshotProps) {
    const navigate = useNavigate();
    const snapshot = useMemo(() => buildSnapshot(items), [items]);

    if (status === "pending") return <Skeleton className="h-80 w-full rounded-md lg:only:col-span-2" />;

    return (
        <Card className="group/snapshot rounded-md outline-2 outline-primary lg:only:col-span-2">
            <CardHeader>
                <CardTitle>Your Collection</CardTitle>
                {items.length > 0 && (
                    <CardAction>
                        <Link to="/collection" className="flex items-center text-sm text-muted-foreground hover:text-foreground">
                            View all <ChevronRight className="size-4" />
                        </Link>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent>
                {items.length > 0 ? (
                    <SnapshotDetails snapshot={snapshot} onSelect={onSelect} />
                ) : status === "error" ? (
                    <p className="text-muted-foreground">Couldn't load your collection right now</p>
                ) : (
                    <Empty>
                        <EmptyHeader>
                            <EmptyTitle>No Sets Yet</EmptyTitle>
                            <EmptyDescription>Scan a box or search above to start your collection</EmptyDescription>
                        </EmptyHeader>
                        <EmptyContent>
                            <Button onClick={() => navigate("/scan")}>
                                <Camera />
                                <span>Scan Your First Set</span>
                            </Button>
                        </EmptyContent>
                    </Empty>
                )}
            </CardContent>
        </Card>
    );
}

type SnapshotDetailsProps = {
    snapshot: ReturnType<typeof buildSnapshot>;
    onSelect: (set: LegoSet) => void;
};

function SnapshotDetails({snapshot, onSelect}: SnapshotDetailsProps) {
    const {setCount, figureCount, pieces, newPieces, topThemes, biggest, oldest} = snapshot;
    const sameSet = biggest !== null && biggest === oldest;

    return (
        <div className="grid gap-4 lg:group-only/snapshot:grid-cols-2">
            <div className="flex flex-col gap-4">
                <div>
                    <p className="text-3xl font-bold">
                        {pieces.toLocaleString()}{" "}
                        <span className="text-base font-normal text-muted-foreground">{pieces === 1 ? "piece" : "pieces"}</span>
                    </p>
                    {newPieces > 0 && (
                        <p className="text-muted-foreground">+{newPieces.toLocaleString()} this month</p>
                    )}
                    <p className="mt-4 border-t pt-4 text-base">
                        <span className="font-bold">{setCount.toLocaleString()}</span> {setCount === 1 ? "set" : "sets"}
                        {figureCount > 0 && (
                            <>
                                {" · "}
                                <span className="font-bold">{figureCount.toLocaleString()}</span> {figureCount === 1 ? "minifigure" : "minifigures"}
                            </>
                        )}
                    </p>
                </div>
                {topThemes.length > 0 && (
                    <div className="flex flex-col gap-2 border-t pt-4">
                        <p className="font-medium">Top themes</p>
                        <ul className="flex flex-col gap-2.5">
                            {topThemes.map((theme) => (
                                <li key={theme.name}>
                                    <div className="flex justify-between gap-2 text-xs">
                                        <span className="truncate">{theme.name}</span>
                                        <span className="shrink-0 tabular-nums text-muted-foreground">
                                            {theme.count} {theme.count === 1 ? "set" : "sets"}
                                        </span>
                                    </div>
                                    <div
                                        className="mt-1 h-2 rounded-r-sm bg-chart-3"
                                        style={{width: `${(theme.count / topThemes[0].count) * 100}%`}}
                                        aria-hidden
                                    />
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
            {(biggest || oldest) && (
                <div className="grid grid-cols-2 gap-3 border-t pt-4 lg:group-only/snapshot:border-t-0 lg:group-only/snapshot:pt-0">
                    {biggest && (
                        <Highlight
                            label={sameSet ? "Biggest & oldest" : "Biggest"}
                            detail={`${biggest.sets.piece_count?.toLocaleString()} pcs`}
                            item={biggest}
                            onSelect={onSelect}
                        />
                    )}
                    {oldest && !sameSet && (
                        <Highlight
                            label="Oldest"
                            detail={String(oldest.sets.year_released)}
                            item={oldest}
                            onSelect={onSelect}
                        />
                    )}
                </div>
            )}
        </div>
    );
}

type HighlightProps = {
    label: string;
    detail: string;
    item: CollectionItem;
    onSelect: (set: LegoSet) => void;
};

function Highlight({label, detail, item, onSelect}: HighlightProps) {
    return (
        <button
            type="button"
            className="flex min-w-0 flex-col gap-1 rounded-md bg-muted/50 p-2 text-left hover:bg-muted"
            onClick={() => onSelect(item.sets)}
        >
            <SetImage
                className="aspect-4/3 w-full rounded-md lg:group-only/snapshot:aspect-auto lg:group-only/snapshot:h-0 lg:group-only/snapshot:min-h-40 lg:group-only/snapshot:grow"
                src={item.sets.image_url}
                isFigure={Boolean(item.sets.blind_box_series)}
            />
            <span className="text-xs text-muted-foreground">{label} · {detail}</span>
            <span className="w-full truncate font-medium">{item.sets.name}</span>
        </button>
    );
}
