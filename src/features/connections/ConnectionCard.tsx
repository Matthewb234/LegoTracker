import {Card, CardContent} from "@/components/ui/card.tsx";
import type {Connection, ConnectionType} from "@/types";
import {Skeleton} from "@/components/ui/skeleton.tsx";
import {Minus, Star, User} from "lucide-react";
import {Button} from "@/components/ui/button.tsx";
import {getAvatarUrlFromUrl} from "@/lib/api.ts";

type ConnectionCardProps = { connection: Connection }
    & {type: ConnectionType}
    & {onButtonClick: () => void}
    & { onViewWishlist: () => void }
    & { onRemove: () => void }
    & { onFavorite: () => void };

export function ConnectionCard({ connection, type, onButtonClick, onViewWishlist, onRemove, onFavorite }: ConnectionCardProps) {

    return (
        <Card className="rounded-md outline-2 outline-primary">
            <CardContent className="flex flex-col items-center gap-1 -m-2">
                <div className="flex flex-row w-full gap-1">
                    <Minus className="-mt-1 stroke-3  hover:stroke-red-500 hover:stroke-4" onClick={onRemove}/>
                    <div className="rounded-full outline-2 w-full h-full aspect-square outline-muted-foreground">
                        {connection.friend_avatar_url
                            ? <img
                                className="rounded-full w-full aspect-square object-cover shrink-0"
                                src={getAvatarUrlFromUrl(connection.friend_avatar_url, connection.created_at!)}
                                alt="user avatar"
                            />
                            : <User className="w-full h-full stroke-muted-foreground p-2" />
                        }
                    </div>
                    <Star
                        className={
                            `-mt-1 stroke-3 
                            ${connection.favorited ? "stroke-amber-300 fill-amber-300" : ""}
                            ${type.status != 'accepted' ? "invisible pointer-events-none" : ""}`
                        }
                        onClick={type.status != 'accepted' ? undefined : onFavorite}
                    />
                </div>
                <p className="text-xs font-bold my-2">{connection.friend_display_name}</p>
                {type.status === 'accepted' && (
                    <div className="flex w-full flex-wrap gap-1">
                        <Button className="flex-auto px-1 text-xs" onClick={onButtonClick}>
                            Collection
                        </Button>
                        <Button variant="outline" className="flex-auto px-1 text-xs" onClick={onViewWishlist}>
                            Wishlist
                        </Button>
                    </div>
                )}
                {type.status === 'pending' && type.dir === 'incoming' && (
                    <Button className="text-xs" onClick={onButtonClick}>
                        Accept Request
                    </Button>
                )}
            </CardContent>
        </Card>
    )
}

export function ConnectionCardSkeleton() {
    return (
        <Card className="rounded-md outline-2 outline-primary">
            <CardContent className="flex flex-col items-center gap-1 -m-2">
                <div className="flex flex-row w-full gap-1">
                    <Minus className="-mt-1 stroke-3 text-muted-foreground/30" />
                    <Skeleton className="rounded-full w-full h-full aspect-square" />
                    <Star className="-mt-1 stroke-3 text-muted-foreground/30" />
                </div>
                <Skeleton className="h-4 w-3/4 my-2" />
                <Skeleton className="h-8 w-full rounded-md" />
            </CardContent>
        </Card>
    )
}