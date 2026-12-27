"use client";

import {useRouter} from "next/navigation";
import {useEffect, useState, type ReactNode} from "react";
import {authApi, tokenStorage, userApi, type UserProfile} from "@/lib/api";
import styles from "./AppShell.module.css";

/** Redirects to /login when there is no session; renders header + content otherwise. */
const AppShell = ({children}: {children: ReactNode}) => {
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

    if (!profile) {
        return (
            <div className={styles.loading} role="status">
                <span className={styles.spinner} aria-hidden="true" />
                Učitavanje…
            </div>
        );
    }

    return (
        <div className={styles.shell}>
            <header className={styles.header}>
                <div className={styles.brand}>
                    <span aria-hidden="true">🫘</span> Čarobni pasulj
                </div>
                <div className={styles.user}>
                    <span className={styles.userText}>
                        <strong>{profile.name}</strong>
                        {profile.placeOfWork && <span>{profile.placeOfWork}</span>}
                    </span>
                    <button type="button" className={styles.logout} onClick={logout}>
                        Odjavi se
                    </button>
                </div>
            </header>
            <main className={styles.main}>{children}</main>
        </div>
    );
};

export default AppShell;
