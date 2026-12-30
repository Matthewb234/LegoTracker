import {Check} from "lucide-react";
import {Card, CardContent} from "@/components/ui/card.tsx";
import type {CollectionItem} from "@/types";
import {Skeleton} from "@/components/ui/skeleton.tsx";
import {SetImage} from "@/components/SetImage.tsx";

type CollectionCardProps = {item: CollectionItem; owned?: boolean; onClick: () => void}

export function CollectionCard({ item, owned, onClick }: CollectionCardProps) {
    const quantity = item.quantity ?? 1;

    return (
        <Card className="rounded-md outline-2 outline-primary" onClick={onClick}>
            <CardContent className="flex flex-col gap-2 -m-2">
                <div className="relative">
                    <SetImage className="rounded-lg w-full aspect-4/3" src={item.sets.image_url} alt={item.sets.name ?? "set image"} isFigure={Boolean(item.sets.blind_box_series)}/>
                    {owned && (
                        <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <Check className="size-4" role="img" aria-label="In your collection"/>
                        </span>
                    )}
                    {quantity > 1 && (
                        <span
                            role="img"
                            aria-label={`Quantity ${quantity}`}
                            className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-2 text-xs font-bold text-primary-foreground"
                        >
                            x{quantity}
                        </span>
                    )}
                </div>
                <p className="-mb-2 text-xl font-bold line-clamp-2 min-h-[2lh]">{item.sets.name}</p>
                <p className="mt-auto">{"Pcs: " + (item.sets.piece_count)}</p>
            </CardContent>
        </Card>
    )
}

export function CollectionCardSkeleton() {
    return (
        <Card className="rounded-md outline-2 outline-primary">
            <CardContent className="flex flex-col gap-2 -m-2">
                <Skeleton className="rounded-lg w-full aspect-4/3 shrink-0" />
                <div className="-mb-2 min-h-[2lh] flex flex-col gap-1.5 justify-start">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/5" />
                </div>
                <Skeleton className="mt-auto h-5 w-16" />
            </CardContent>
        </Card>
    )
}