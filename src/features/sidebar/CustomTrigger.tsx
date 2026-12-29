import {SidebarTrigger} from "@/components/ui/sidebar.tsx";
import { Separator } from "@/components/ui/separator"
import {useIsMobile} from "@/hooks/use-mobile.ts";
import {useFriendRequests} from "@/providers/friend-requests/FriendRequestsContext.ts";

export function CustomTrigger() {
    const isMobile = useIsMobile();
    const { pendingCount } = useFriendRequests();
    return (
        isMobile && (
            <div className="flex flex-row items-center gap-2">
                <div className="relative flex">
                    <SidebarTrigger
                        aria-label={pendingCount > 0
                            ? "Toggle Sidebar, pending friend requests"
                            : undefined
                        }
                    />
                    {pendingCount > 0 && (
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-0 right-0 size-2 rounded-full
                               bg-primary ring-2 ring-background"
                        />
                    )}
                </div>
                <Separator orientation="vertical" className="h-10" />
            </div>
        )
    )
}