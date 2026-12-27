import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase.ts";

export type CollectionCount = { sets: number; figures: number };

export function useCollectionCount(userId: string | undefined) {
    const [count, setCount] = useState<CollectionCount | null>(null);

    useEffect(() => {
        if (!userId) return;
        let cancelled = false;

        const fetchCount = async () => {
            const { data, error } = await supabase
                .from("collection_items")
                .select("set_id, sets(blind_box_series)")
                .eq("user_id", userId);

            if (cancelled || error) return;
            const figures = data.filter((item) => item.sets?.blind_box_series).length;
            setCount({ sets: data.length - figures, figures });
        };

        fetchCount();

        const channel = supabase
            .channel(`collection-count:${userId}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "collection_items",
                    filter: `user_id=eq.${userId}`,
                },
                () => fetchCount(),
            )
            .subscribe();

        return () => {
            cancelled = true;
            supabase.removeChannel(channel);
        };
    }, [userId]);

    return count;
}