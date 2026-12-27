import {SetSearchBar} from "@/components/SetSearchBar.tsx";
import {useState} from "react";
import type {LegoSet} from "@/types";
import {SetViewDialog} from "@/components/SetViewDialog.tsx";
import {CustomTrigger} from "@/features/sidebar/CustomTrigger.tsx";
import {useAuth} from "@/providers/auth/AuthContext.ts";
import {useNavigate} from "react-router";
import {Button} from "@/components/ui/button.tsx";
import {CameraButton} from "@/features/scan/CameraButton.tsx";
import {AddSetButtons} from "@/features/collection/AddSetButtons.tsx";
import {useSetList} from "@/features/collection/useSetList.ts";
import {CollectionSnapshot} from "@/features/home/CollectionSnapshot.tsx";
import {FriendActivity} from "@/features/home/FriendActivity.tsx";

import DinoIcon from '../assets/sad-dino.svg?react';
import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from "@/components/ui/empty.tsx";
import {LogIn} from "lucide-react";

export function HomePage() {
    const [legoSet, setLegoSet] = useState<LegoSet|null>(null);
    const { session } = useAuth()
    const navigate = useNavigate();
    const {items, status, refresh} = useSetList("collection", session?.user.id);

    return (
        <>
            <div className="flex flex-col flex-1 min-h-0">
                <div className="flex flex-row items-center gap-2">
                    {session && (<CustomTrigger />)}
                    <SetSearchBar onResult={setLegoSet} hintText="Search Sets..." className="w-full" />
                </div>
                {session && (
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain -mx-4 -mb-4">
                        <div className="grid gap-4 p-4 pb-32 lg:grid-cols-2">
                            <CollectionSnapshot items={items} status={status} onSelect={setLegoSet} />
                            <FriendActivity userId={session.user.id} onSelect={setLegoSet} />
                        </div>
                    </div>
                )}
                {session == null && (
                    <div className="flex flex-1 items-center justify-center">
                        <Empty>
                            <EmptyHeader>
                                <DinoIcon className="size-50 fill-primary"/>
                                <EmptyTitle>You're Not Signed In</EmptyTitle>
                                <EmptyDescription>You can log in using the button below to access your collection</EmptyDescription>
                            </EmptyHeader>
                            <EmptyContent>
                                <Button onClick={() => navigate("/login")}>
                                    <LogIn />
                                    <span>Log In</span>
                                </Button>
                            </EmptyContent>
                        </Empty>
                    </div>
                )}
            </div>

            <CameraButton className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-[calc(1rem+env(safe-area-inset-right))] z-40"/>

            {legoSet && <SetViewDialog set={legoSet} close={() => setLegoSet(null)}>
              <div className="text-center rounded-b-xl bg-muted/50 -m-4 p-4 flex flex-col gap-3">
                <AddSetButtons
                    legoSet={legoSet}
                    onClose={() => {
                        setLegoSet(null);
                        refresh();
                    }}
                />
              </div>
            </SetViewDialog>}
        </>
    )
}