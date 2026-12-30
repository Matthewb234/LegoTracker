import {supabase} from "./supabase";
import type {BoxCodeLookup, Profile, SetListKind, SetSummary} from "@/types";

//---------------------------------Function CALLS-----------------------------------
export function lookupSet(setNum: string) {
    return supabase.functions.invoke('set-lookup', {body: { setNum }});
}

export function collectionInsert(setNum: string) {
    return supabase.functions.invoke('collection-insert', {body: { setNum }});
}

export function searchSetsRemote(query: string) {
    return supabase.functions.invoke<{ data: SetSummary[] }>('set-search', {body: { query }});
}

//---------------------------------RPC CALLS-----------------------------------
function ownerFilter(list: SetListKind, ownerId?: string) {
    return list === 'wishlist' ? { wishlist_user_id: ownerId } : { collection_user_id: ownerId };
}

export function searchSets(query: string, list: SetListKind, ownerId?: string, maxResults = 5) {
    return supabase.rpc('search_sets', { query, max_results: maxResults, ...ownerFilter(list, ownerId) });
}

export async function lookupBoxCode(code: string) {
    const {data, error} = await supabase.rpc('lookup_box_code', { p_code: code });
    return {data: data as BoxCodeLookup | null, error};
}

export function reportBoxCode(code: string, setId: string) {
    return supabase.rpc('report_box_code', { p_code: code, p_set_id: setId });
}

export function getBoxSeriesOptions(code: string) {
    return supabase.rpc('box_series_options', { p_code: code });
}

export function getBoxSeriesFigures(baseSet: string) {
    return supabase.rpc('box_series_figures', { p_base: baseSet });
}

export function getSetMinifigures(setId: string) {
    return supabase
        .from('set_minifigs')
        .select('quantity, minifigs(id, name, image_url)')
        .eq('set_id', setId)
        .order('minifig_id');
}

export function getBoxCodeStatus() {
    return supabase
        .from('box_codes')
        .select('updated_at', { count: 'exact' })
        .order('updated_at', { ascending: false })
        .limit(1);
}

export function searchSetsCount(query: string, list: SetListKind, ownerId?: string) {
    return supabase.rpc('search_sets_count', { query, ...ownerFilter(list, ownerId) });
}

export function collectionDecrement(setNum: string) {
    return supabase.rpc('decrement_in_collection', {p_set_id: setNum})
}

export function wishlistInsert(setNum: string) {
    return supabase.rpc('add_to_wishlist', {p_set_id: setNum})
}

export function wishlistDecrement(setNum: string) {
    return supabase.rpc('decrement_in_wishlist', {p_set_id: setNum})
}

export function isUsernameAvailable(username: string, excludedId?: string) {
    return supabase.rpc('is_display_name_available', { p_name: username, p_exclude: excludedId });
}

export function sendConnectionRequest(targetId:string) {
    return supabase.rpc('send_connection_request', { p_target_id: targetId });
}

export function searchProfiles(search: string, limit = 5, exact = false) {
    return supabase.rpc('search_profiles', {
        p_search: search,
        p_limit: limit,
        p_exact: exact
    });
}

//---------------------------------TABLE PROCESSES-----------------------------------
export function getProfile(userId: string) {
    return supabase.from('profiles').select('*').eq('id', userId).single();
}

export function updateDisplayName(userId: string, displayName: string) {
    return supabase.from('profiles').update({ display_name: displayName }).eq('id', userId).select('*');
}

export async function updateAvatar(userId: string, avatar: Blob) {
    const path = `${userId}/avatar.jpg`
    const { error } = await supabase.storage.from('avatars').upload(path, avatar, {
        upsert: true,
        contentType: avatar.type,
    })

    if (error) {
        return {error: error};
    }
    return await supabase.from('profiles').update({ avatar_url: path }).eq('id', userId)
}

export function getAvatarUrl(profile: Profile) {
    const { data } = supabase.storage.from('avatars').getPublicUrl(profile?.avatar_url ?? '')
    return `${data.publicUrl}?v=${profile.updated_at}`
}

export function getAvatarUrlFromUrl(url: string, timeStamp: string) {
    const { data } = supabase.storage.from('avatars').getPublicUrl(url)
    return `${data.publicUrl}?v=${timeStamp}`
}

export function getCollection(userId: string) {
    return supabase.from('collection_items')
        .select('*, sets(*, blind_box_series)')
        .order('added_at', {ascending: false})
        .eq('user_id', userId);
}

export function getWishlist(userId: string) {
    return supabase.from('wishlist_items')
        .select('*, sets(*, blind_box_series)')
        .order('added_at', {ascending: false})
        .eq('user_id', userId);
}

export function getSetOwnership(userId: string, setId: string) {
    return Promise.all([
        supabase.from('collection_items').select('quantity').eq('user_id', userId).eq('set_id', setId).maybeSingle(),
        supabase.from('wishlist_items').select('quantity').eq('user_id', userId).eq('set_id', setId).maybeSingle(),
    ]);
}

export function getOwnedSetIds(userId: string, setIds: string[]) {
    return supabase.from('collection_items').select('set_id').eq('user_id', userId).in('set_id', setIds);
}

export function getRecentSets(list: SetListKind, userIds: string[], since: string) {
    return supabase.from(list === 'wishlist' ? 'wishlist_items' : 'collection_items')
        .select('*, sets(*, blind_box_series)')
        .in('user_id', userIds)
        .gte('added_at', since)
        .order('added_at', {ascending: false});
}

export function acceptConnectionRequest(connectionId:string) {
    return supabase.from('connections').update({ 'status': 'accepted' }).eq('id', connectionId).select('*');
}

export function deleteConnection(connectionId:string) {
    return supabase.from('connections').delete().eq('id', connectionId).select('*');
}

export function favoriteConnection(userId:string, connectionId:string) {
    return supabase.from('connection_favorites').insert({user_id: userId, connection_id: connectionId}).select('*');
}

export function unfavoriteConnection(userId:string, connectionId:string) {
    return supabase.from('connection_favorites').delete().eq('connection_id', connectionId).eq('user_id', userId);
}

export function getIncomingRequestCount() {
    return supabase.from('my_connections')
        .select('connection_id', { count: 'exact', head: true })
        .eq('status', 'pending')
        .eq('direction', 'incoming');
}

export function getConnections(
    status: 'pending' | 'accepted',
    direction?: 'incoming' | 'outgoing'
) {
    const query = supabase.from('my_connections')
        .select('*')
        .eq('status', status);

    if (direction) query.eq('direction', direction);

    return status === 'accepted'
        ? query.order('favorited', { ascending: false })
            .order('friend_display_name')
        : query.order('created_at', { ascending: false });
}

//---------------------------------TABLE PROCESSES-----------------------------------

export async function signInWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: `${window.location.origin}/auth/callback`,
        },
    });

    if (error) {
        throw new Error("Couldn't start Google sign-in. Please try again.");
    }
}