import {useState} from "react";
import {useNavigate} from "react-router";
import {Heart, User, UserPlus} from "lucide-react";
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar.tsx";
import {Button} from "@/components/ui/button.tsx";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from "@/components/ui/empty.tsx";
import {Skeleton} from "@/components/ui/skeleton.tsx";
import {SetImage} from "@/components/SetImage.tsx";
import {getAvatarUrlFromUrl} from "@/lib/api.ts";
import type {LegoSet} from "@/types";
import {collapseActivity, describeItems, timeAgo, type ActivityEntry} from "./activity.ts";
import {useFriendActivity} from "./useFriendActivity.ts";

const MAX_THUMBNAILS = 4;

type FriendActivityProps = {
    userId: string;
    onSelect: (set: LegoSet) => void;
};

export function FriendActivity({userId, onSelect}: FriendActivityProps) {
    const navigate = useNavigate();
    const activity = useFriendActivity(userId);
    const [expanded, setExpanded] = useState(false);

    if (activity.status === "pending") return <Skeleton className="h-80 w-full rounded-md lg:h-full" />;
    if (activity.status === "ready" && activity.entries.length === 0) return null;

    const entries = activity.status === "ready" ? activity.entries : [];
    const collapsed = collapseActivity(entries);

    const openEntry = (entry: ActivityEntry) => {
        if (entry.items.length === 1) onSelect(entry.items[0].sets);
        else navigate(`/${entry.list}/${entry.friend.friend_id}`);
    };

    return (
        <div className="lg:relative lg:min-h-80">
            <Card className="rounded-md outline-2 outline-primary lg:absolute lg:inset-0">
                <CardHeader>
                    <CardTitle>Friend Activity</CardTitle>
                </CardHeader>
                <CardContent className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                    {activity.status === "error" && (
                        <p className="text-muted-foreground">Couldn't load friend activity right now</p>
                    )}
                    {activity.status === "no-friends" && (
                        <Empty>
                            <EmptyHeader>
                                <EmptyTitle>No Friends Yet</EmptyTitle>
                                <EmptyDescription>Add a friend to see what they're collecting</EmptyDescription>
                            </EmptyHeader>
                            <EmptyContent>
                                <Button onClick={() => navigate("/connections")}>
                                    <UserPlus />
                                    <span>Add A Friend</span>
                                </Button>
                            </EmptyContent>
                        </Empty>
                    )}
                    {activity.status === "ready" && (
                        <ul className="-mx-2 flex flex-col gap-1">
                            {(expanded ? entries : collapsed).map((entry) => (
                                <li key={entry.key}>
                                    <button
                                        type="button"
                                        className="flex w-full items-start gap-3 rounded-md p-2 text-left hover:bg-muted"
                                        onClick={() => openEntry(entry)}
                                    >
                                        {entry.list === "wishlist"
                                            ? <WishlistEntry entry={entry} now={activity.loadedAt} />
                                            : <CollectionEntry entry={entry} now={activity.loadedAt} />
                                        }
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
                {!expanded && entries.length > collapsed.length && (
                    <div className="shrink-0 px-(--card-spacing)">
                        <Button variant="outline" className="w-full" onClick={() => setExpanded(true)}>
                            Show More
                        </Button>
                    </div>
                )}
            </Card>
        </div>
    );
}

type EntryProps = { entry: ActivityEntry; now: number };

function CollectionEntry({entry, now}: EntryProps) {
    const {friend, items, latest} = entry;
    const hidden = items.length - MAX_THUMBNAILS;

    return (
        <>
            <Avatar size="lg">
                {friend.friend_avatar_url && (
                    <AvatarImage src={getAvatarUrlFromUrl(friend.friend_avatar_url, friend.created_at!)} alt="" />
                )}
                <AvatarFallback><User className="size-5" /></AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="line-clamp-2">
                    <span className="font-bold">{friend.friend_display_name}</span> added {describeItems(items)}
                </span>
                <span className="text-xs text-muted-foreground">{timeAgo(latest, now)}</span>
                <span className="mt-1 flex items-center gap-2">
                    {items.slice(0, MAX_THUMBNAILS).map((item) => (
                        <SetImage key={item.id} className="size-12 rounded-md p-1" src={item.sets.image_url} isFigure={Boolean(item.sets.blind_box_series)} />
                    ))}
                    {hidden > 0 && <span className="text-xs text-muted-foreground">+{hidden}</span>}
                </span>
            </span>
        </>
    );
}

function WishlistEntry({entry, now}: EntryProps) {
    return (
        <span className="flex w-full min-w-0 items-center gap-3 text-xs text-muted-foreground">
            <span className="flex w-10 shrink-0 justify-center"><Heart className="size-4" /></span>
            <span className="line-clamp-2 min-w-0 flex-1">
                <span className="font-bold">{entry.friend.friend_display_name}</span> wants {describeItems(entry.items)}
            </span>
            <span className="shrink-0">{timeAgo(entry.latest, now)}</span>
        </span>
    );
}
