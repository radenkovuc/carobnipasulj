"use client";

import {useState, type FormEvent} from "react";
import {ApiError, userApi} from "@/lib/api";
import styles from "./profile.module.css";

const MIN_LENGTH = 8;

type Status = {type: "error" | "success"; message: string} | null;

const validate = (current: string, next: string, confirm: string) => {
    if (!current) return "Unesite trenutnu lozinku.";
    if (!next) return "Unesite novu lozinku.";
    if (next.length < MIN_LENGTH) return `Lozinka mora imati najmanje ${MIN_LENGTH} znakova.`;
    if (next !== confirm) return "Lozinke se ne poklapaju.";
    return null;
};

const ChangePasswordForm = () => {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [status, setStatus] = useState<Status>(null);
    const [loading, setLoading] = useState(false);

    const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const error = validate(currentPassword, newPassword, confirmPassword);
        if (error) {
            setStatus({type: "error", message: error});
            return;
        }

        setLoading(true);
        setStatus(null);
        try {
            await userApi.changePassword({currentPassword, newPassword});
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setStatus({type: "success", message: "Lozinka je promijenjena."});
        } catch (err) {
            setStatus({
                type: "error",
                message:
                    err instanceof ApiError && err.status === 400
                        ? "Trenutna lozinka nije ispravna."
                        : "Promjena lozinke nije uspjela. Pokušajte ponovo.",
            });
        } finally {
            setLoading(false);
        }
    };

    const field = (
        label: string,
        name: string,
        value: string,
        onChange: (value: string) => void,
        autoComplete: string,
    ) => (
        <label className={styles.field}>
            <span>{label}</span>
            <input
                name={name}
                type="password"
                autoComplete={autoComplete}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                disabled={loading}
            />
        </label>
    );

    return (
        <form className={styles.form} onSubmit={onSubmit} noValidate>
            {field(
                "Trenutna lozinka",
                "currentPassword",
                currentPassword,
                setCurrentPassword,
                "current-password",
            )}
            {field("Nova lozinka", "newPassword", newPassword, setNewPassword, "new-password")}
            {field(
                "Potvrdite novu lozinku",
                "confirmPassword",
                confirmPassword,
                setConfirmPassword,
                "new-password",
            )}

            {status && (
                <p
                    className={status.type === "error" ? styles.error : styles.success}
                    role={status.type === "error" ? "alert" : "status"}
                >
                    {status.message}
                </p>
            )}

            <button className={styles.submit} type="submit" disabled={loading}>
                {loading ? "Spremanje…" : "Promijeni lozinku"}
            </button>
        </form>
    );
};

export default ChangePasswordForm;
