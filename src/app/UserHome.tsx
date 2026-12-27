"use client";

import {useRouter} from "next/navigation";
import {useEffect, useState} from "react";
import {authApi, tokenStorage, userApi, type UserProfile} from "@/lib/api";

const UserHome = () => {
    const router = useRouter();
    const [profile, setProfile] = useState<UserProfile | null>(null);

    useEffect(() => {
        if (!tokenStorage.isLoggedIn()) {
            router.replace("/login");
            return;
        }
        userApi
            .getMyProfile()
            .then(setProfile)
            .catch(() => {
                tokenStorage.clear();
                router.replace("/login");
            });
    }, [router]);

    const logout = async () => {
        await authApi.logout();
        router.replace("/login");
    };

    if (!profile) return <p>Učitavanje…</p>;

    return (
        <>
            <p>
                Prijavljeni ste kao <strong>{profile.name}</strong> ({profile.role})
                {profile.placeOfWork && <> · {profile.placeOfWork}</>}
            </p>
            <button type="button" onClick={logout}>
                Odjavi se
            </button>
        </>
    );
};

export default UserHome;
