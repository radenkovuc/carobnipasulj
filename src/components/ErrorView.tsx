"use client";

import {useEffect} from "react";
import StatusPage from "./StatusPage";
import styles from "./StatusPage.module.css";

type Props = {error: unknown; retry: () => void; fullScreen?: boolean};

/** Shared body of the error.tsx boundaries. */
const ErrorView = ({error, retry, fullScreen}: Props) => {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <StatusPage
            icon="😕"
            title="Nešto nije u redu"
            message="Došlo je do neočekivane greške. Pokušajte ponovo ili se vratite na početnu."
            fullScreen={fullScreen}
        >
            <button type="button" className={styles.primary} onClick={retry}>
                Pokušaj ponovo
            </button>
        </StatusPage>
    );
};

export default ErrorView;
