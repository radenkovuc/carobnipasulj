"use client";

import type {ErrorInfo} from "next/error";
import ErrorView from "@/components/ErrorView";
import "./globals.css";

/** Last-resort boundary: replaces the root layout, so it renders its own document. */
const GlobalError = ({error, retry}: ErrorInfo) => {
    return (
        <html lang="bs">
            <body>
                <title>Greška · Čarobni pasulj</title>
                <ErrorView error={error} retry={retry} fullScreen />
            </body>
        </html>
    );
};

export default GlobalError;
