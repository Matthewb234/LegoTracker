import {createContext, useContext} from "react";

type FriendRequestsContextValue = {
    pendingCount: number;
    refreshPendingCount: () => void;
};

export const FriendRequestsContext = createContext<FriendRequestsContextValue>({
    pendingCount: 0,
    refreshPendingCount: () => {},
});

export function useFriendRequests() {
    return useContext(FriendRequestsContext);
}
