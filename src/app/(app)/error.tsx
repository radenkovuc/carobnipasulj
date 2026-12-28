"use client";

import type {ErrorInfo} from "next/error";
import ErrorView from "@/components/ErrorView";

/** Errors inside the logged-in pages; the AppShell header stays visible. */
const ErrorPage = ({error, retry}: ErrorInfo) => {
    return <ErrorView error={error} retry={retry} />;
};

export default ErrorPage;
