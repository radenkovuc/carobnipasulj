"use client";

import type {ErrorInfo} from "next/error";
import ErrorView from "@/components/ErrorView";

/** Errors outside the logged-in shell (e.g. /login). */
const ErrorPage = ({error, retry}: ErrorInfo) => {
    return <ErrorView error={error} retry={retry} fullScreen />;
};

export default ErrorPage;
