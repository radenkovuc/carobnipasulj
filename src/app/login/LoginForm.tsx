"use client";

import {useRouter} from "next/navigation";
import {useState, type FormEvent} from "react";
import {authApi} from "@/lib/api";
import styles from "./login.module.css";

const LoginForm = () => {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!username.trim() || !password) {
            setError("Unesite korisničko ime i šifru.");
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const result = await authApi.login({username: username.trim(), password, rememberMe});
            if (result.type === "pending_approval") {
                setError(
                    "Vaš nalog je u procesu odobravanja. Sačekajte potvrdu administratora prije prijave.",
                );
                return;
            }
            router.replace("/");
        } catch {
            setError("Neispravno korisničko ime ili lozinka. Pokušajte ponovo.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <form className={styles.form} onSubmit={onSubmit} noValidate>
            <label className={styles.field}>
                <span>Korisničko ime</span>
                <input
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    placeholder="Korisničko ime"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                />
            </label>

            <label className={styles.field}>
                <span>Šifra</span>
                <input
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Šifra"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                />
            </label>

            <label className={styles.checkbox}>
                <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={loading}
                />
                <span>Ostani prijavljen</span>
            </label>

            {error && (
                <p className={styles.error} role="alert">
                    {error}
                </p>
            )}

            <button className={styles.submit} type="submit" disabled={loading}>
                {loading ? "Prijava…" : "Prijavi se"}
            </button>
        </form>
    );
};

export default LoginForm;
