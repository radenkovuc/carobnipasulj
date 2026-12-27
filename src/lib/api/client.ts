import type {LoginResponse} from "./types";

const TOKEN_KEY = "token";
const REFRESH_TOKEN_KEY = "refreshToken";

export class ApiError extends Error {
    readonly status: number;
    readonly body: unknown;

    constructor(message: string, status: number, body: unknown = null) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.body = body;
    }
}

// ---------------------------------------------------------------------------
// Token storage
// ---------------------------------------------------------------------------

const hasStorage = () => typeof window !== "undefined" && !!window.localStorage;

export const tokenStorage = {
    getToken: () => (hasStorage() ? localStorage.getItem(TOKEN_KEY) : null),
    getRefreshToken: () => (hasStorage() ? localStorage.getItem(REFRESH_TOKEN_KEY) : null),
    save: (session: Pick<LoginResponse, "token" | "refreshToken">) => {
        if (!hasStorage()) return;
        localStorage.setItem(TOKEN_KEY, session.token);
        if (session.refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, session.refreshToken);
        else localStorage.removeItem(REFRESH_TOKEN_KEY);
    },
    clear: () => {
        if (!hasStorage()) return;
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
    },
    isLoggedIn: () => hasStorage() && !!localStorage.getItem(TOKEN_KEY),
};

// ---------------------------------------------------------------------------
// Refresh (deduplicated: concurrent 401s share one refresh call)
// ---------------------------------------------------------------------------

let refreshPromise: Promise<boolean> | null = null;

export const refreshSession = (): Promise<boolean> => {
    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) return Promise.resolve(false);

    refreshPromise ??= (async () => {
        try {
            const res = await fetch("/api/mobile/refresh", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({refreshToken}),
            });
            if (res.ok) {
                tokenStorage.save((await res.json()) as LoginResponse);
                return true;
            }
            if (res.status < 500) tokenStorage.clear();
            return false;
        } catch {
            return false;
        }
    })().finally(() => {
        refreshPromise = null;
    });

    return refreshPromise;
};

// ---------------------------------------------------------------------------
// Request
// ---------------------------------------------------------------------------

export type RequestOptions = Omit<RequestInit, "body"> & {
    /** Plain objects/arrays are sent as JSON; FormData, Blob, string etc. are sent as-is. */
    body?: unknown;
    /** Attach the bearer token (default true). */
    auth?: boolean;
};

const isJsonBody = (body: unknown) =>
    body != null &&
    typeof body === "object" &&
    !(body instanceof FormData) &&
    !(body instanceof Blob) &&
    !(body instanceof ArrayBuffer) &&
    !(body instanceof URLSearchParams);

const parseBody = async (res: Response): Promise<unknown> => {
    if (res.status === 204) return undefined;
    const text = await res.text();
    if (!text) return undefined;
    if ((res.headers.get("Content-Type") ?? "").includes("application/json")) {
        try {
            return JSON.parse(text);
        } catch {
            return text;
        }
    }
    return text;
};

const errorMessage = (res: Response, body: unknown) => {
    if (typeof body === "string" && body.trim()) return body;
    if (body && typeof body === "object") {
        for (const key of ["message", "error", "detail", "title"]) {
            const value = (body as Record<string, unknown>)[key];
            if (typeof value === "string" && value.trim()) return value;
        }
    }
    return `${res.status} - ${res.statusText || "Zahtjev nije uspio."}`;
};

/** Low-level request: returns the raw Response, retrying once after a token refresh on 401. */
export const request = async (url: string, options: RequestOptions = {}): Promise<Response> => {
    const {auth = true, body, headers, ...init} = options;
    const payload = isJsonBody(body) ? JSON.stringify(body) : (body as BodyInit | undefined);

    const send = async () => {
        const h = new Headers(headers);
        if (auth) {
            const token = tokenStorage.getToken();
            if (token) h.set("Authorization", `Bearer ${token}`);
        }
        if (isJsonBody(body)) h.set("Content-Type", "application/json");
        try {
            return await fetch(url, {...init, headers: h, body: payload});
        } catch (e) {
            throw new ApiError(e instanceof Error ? e.message : String(e), 0);
        }
    };

    let res = await send();
    if (auth && res.status === 401 && (await refreshSession())) res = await send();
    return res;
};

const ensureOk = async (res: Response) => {
    if (res.ok) return res;
    const body = await parseBody(res);
    throw new ApiError(errorMessage(res, body), res.status, body);
};

/** Parsed response (JSON or text). Throws ApiError on non-2xx. */
export const requestData = async <T>(url: string, options?: RequestOptions): Promise<T> =>
    (await parseBody(await ensureOk(await request(url, options)))) as T;

/** Response as Blob (PDF/CSV/XLSX downloads). Throws ApiError on non-2xx. */
export const requestBlob = async (url: string, options?: RequestOptions): Promise<Blob> =>
    (await ensureOk(await request(url, options))).blob();

export const http = {
    get: <T>(url: string, options?: RequestOptions) =>
        requestData<T>(url, {...options, method: "GET"}),
    post: <T>(url: string, body?: unknown, options?: RequestOptions) =>
        requestData<T>(url, {...options, method: "POST", body}),
    put: <T>(url: string, body?: unknown, options?: RequestOptions) =>
        requestData<T>(url, {...options, method: "PUT", body}),
    delete: <T = void>(url: string, body?: unknown, options?: RequestOptions) =>
        requestData<T>(url, {...options, method: "DELETE", body}),
    blob: requestBlob,
};

/** Path segment encoder for values interpolated into URLs. */
export const seg = (value: string | number) => encodeURIComponent(String(value));

/** Query-string builder that skips null/undefined values. */
export const qs = (params: Record<string, string | number | boolean | null | undefined>) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v != null) sp.set(k, String(v));
    const s = sp.toString();
    return s ? `?${s}` : "";
};
