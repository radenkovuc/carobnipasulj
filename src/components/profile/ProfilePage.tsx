"use client";

import {useProfile} from "@/components/AppShell";
import type {UserRole} from "@/lib/api";
import ChangePasswordForm from "./ChangePasswordForm";
import styles from "./profile.module.css";

const ROLE_LABELS: Partial<Record<UserRole, string>> = {
    ADMIN: "Administrator",
    WORKER: "Radnik",
    PARENT: "Roditelj",
    KINDERGARTEN: "Vrtić",
    COMPANY_ADMIN: "Administrator kompanije",
    OPERATOR: "Operator",
};

type Item = {label: string; value: string | null | undefined};

const InfoCard = ({title, items}: {title: string; items: Item[]}) => {
    const filled = items.filter((item) => item.value);
    if (filled.length === 0) return null;
    return (
        <section className={styles.card}>
            <h2 className={styles.cardTitle}>{title}</h2>
            <dl className={styles.list}>
                {filled.map(({label, value}) => (
                    <div key={label} className={styles.row}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
};

const ProfilePage = () => {
    const profile = useProfile();
    const role = ROLE_LABELS[profile.role] ?? profile.role;

    return (
        <div className={styles.page}>
            <header className={styles.summary}>
                <h1 className={styles.name}>{profile.name || profile.username}</h1>
                <p className={styles.role}>{role}</p>
            </header>

            <div className={styles.grid}>
                <InfoCard
                    title="Nalog"
                    items={[
                        {label: "Ime", value: profile.name},
                        {label: "Korisničko ime", value: profile.username},
                        {label: "Uloga", value: role},
                    ]}
                />
                <InfoCard
                    title="Organizacija"
                    items={[
                        {label: "Mjesto rada", value: profile.placeOfWork},
                        {label: "Adresa", value: profile.placeAddress},
                        {label: "Šifra radnika", value: profile.workerCode},
                    ]}
                />
                <InfoCard
                    title="Kontakt"
                    items={[
                        {label: "Email", value: profile.email},
                        {label: "Telefon", value: profile.phoneNumber},
                    ]}
                />
            </div>

            <section className={styles.card}>
                <h2 className={styles.cardTitle}>Promjena lozinke</h2>
                <ChangePasswordForm />
            </section>
        </div>
    );
};

export default ProfilePage;
