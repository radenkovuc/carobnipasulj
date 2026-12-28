"use client";

import Link from "next/link";
import {usePathname, useRouter} from "next/navigation";
import {createContext, use, useEffect, useState, type ReactNode} from "react";
import {authApi, tokenStorage, userApi, type UserProfile} from "@/lib/api";
import styles from "./AppShell.module.css";

const ProfileContext = createContext<UserProfile | null>(null);

/** Profile of the logged-in user; only usable inside AppShell. */
export const useProfile = () => {
    const profile = use(ProfileContext);
    if (!profile) throw new Error("useProfile must be used inside AppShell");
    return profile;
};

const NAV = [
    {href: "/", label: "Narudžbe"},
    {href: "/me", label: "O meni"},
] as const;

/** Redirects to /login when there is no session; renders header + content otherwise. */
const AppShell = ({children}: {children: ReactNode}) => {
    const router = useRouter();
    const pathname = usePathname();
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
                <nav className={styles.nav} aria-label="Glavna navigacija">
                    {NAV.map(({href, label}) => (
                        <Link
                            key={href}
                            href={href}
                            className={styles.navLink}
                            aria-current={pathname === href ? "page" : undefined}
                        >
                            {label}
                        </Link>
                    ))}
                </nav>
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
            <main className={styles.main}>
                <ProfileContext value={profile}>{children}</ProfileContext>
            </main>
        </div>
    );
};

export default AppShell;
