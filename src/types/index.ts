import type { Database } from "./database.types.ts";
import type {Session} from "@supabase/supabase-js";
import {type getCollection, type getSetMinifigures} from "@/lib/api.ts";

export type Theme = "dark" | "light" | "system"

type SetRow = Database['public']['Tables']['sets']['Row'];
export type LegoSet = Omit<SetRow, 'blind_box_series'> & { blind_box_series?: string | null };
export type SetSummary = Pick<LegoSet, 'id' | 'name' | 'year_released' | 'piece_count' | 'image_url'>;
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Connection = Database['public']['Views']['my_connections']['Row'];
export type ProfileSearchResult = Database['public']['Functions']['search_profiles']['Returns'][number];

export type SetListKind = "collection" | "wishlist";

export type CollectionItem = NonNullable<Awaited<ReturnType<typeof getCollection>>['data']>[number];

export type SetMinifigure = NonNullable<Awaited<ReturnType<typeof getSetMinifigures>>['data']>[number];

export type BoxCodeLookup =
    {status: 'confirmed' | 'likely'; base_set: string; set: LegoSet}
    | {status: 'disputed' | 'unmatched'; base_set: string; set: null}
    | {status: 'unknown'; base_set: null; set: null};

export type SearchState =
    {status: 'idle'}
    | {status: 'looking_up'; setNum: string}
    | {status: 'viewing'; set: LegoSet; note?: string; boxCode?: string}
    | {status: 'picking'; boxCode: string; correction: boolean}
    | {status: 'error'; message: string};

export type UsernameState =
    { status: 'idle' }
    | { status: 'invalid'; message: string }
    | { status: 'checking' }
    | { status: 'available' }
    | { status: 'taken' }
    | { status: 'unknown' };

export type ConnectionType =
    { status: 'accepted' }
    | { status: 'pending', dir: 'outgoing' }
    | { status: 'pending', dir: 'incoming' };

export type AuthContextValue = {session: Session | null, profile: Profile | null, loading: boolean};
