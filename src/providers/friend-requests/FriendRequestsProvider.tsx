import {useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from "react";
import {useLocation} from "react-router";
import {getIncomingRequestCount} from "@/lib/api.ts";
import {FriendRequestsContext} from "./FriendRequestsContext.ts";

export function FriendRequestsProvider({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    const [pendingCount, setPendingCount] = useState(0);
    const latestRequest = useRef(0);

    const refreshPendingCount = useCallback(async () => {
        const request = ++latestRequest.current;
        const { count, error } = await getIncomingRequestCount();

        if (request !== latestRequest.current) return;
        if (error) {
            console.error(error);
            return;
        }
        setPendingCount(count ?? 0);
    }, []);

    useEffect(() => {
        const load = async () => { await refreshPendingCount(); };
        load();
    }, [pathname, refreshPendingCount]);

    useEffect(() => {
        const onVisible = () => {
            if (document.visibilityState === 'visible') refreshPendingCount();
        };
        window.addEventListener('focus', onVisible);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            window.removeEventListener('focus', onVisible);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [refreshPendingCount]);

    const value = useMemo(
        () => ({ pendingCount, refreshPendingCount }),
        [pendingCount, refreshPendingCount]
    );

    return (
        <FriendRequestsContext value={value}>
            {children}
        </FriendRequestsContext>
    );
}
