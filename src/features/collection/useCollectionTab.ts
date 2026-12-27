import {useSearchParams} from "react-router";

export type CollectionTab = "sets" | "minifigures";

export function useCollectionTab() {
    const [searchParams, setSearchParams] = useSearchParams();
    const tab: CollectionTab = searchParams.get("view") === "minifigures" ? "minifigures" : "sets";

    const setTab = (next: CollectionTab) => {
        if (next === tab) return;
        const params = new URLSearchParams(searchParams);
        if (next === "minifigures") params.set("view", "minifigures");
        else params.delete("view");
        setSearchParams(params);
    };

    return [tab, setTab] as const;
}
