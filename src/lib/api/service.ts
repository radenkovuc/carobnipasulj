/**
 * Čarobni pasulj API service.
 *
 * All calls go to the same-origin `/api/*` proxy (src/app/api/[...path]/route.ts),
 * which forwards them to the upstream backend. Use from client components.
 */
import {ApiError, http, request, seg, tokenStorage} from "./client";
import type {
    ChangePasswordRequest,
    Company,
    CreateOrderRequest,
    DailyMenu,
    Id,
    LoginRequest,
    LoginResponse,
    LoginResult,
    Order,
    UpdateOrderRequest,
    UserProfile,
} from "./types";

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const authApi = {
    /** POST /api/mobile/login — stores the tokens on success. 403 = account awaiting approval. */
    login: async (credentials: LoginRequest): Promise<LoginResult> => {
        const res = await request("/api/mobile/login", {
            method: "POST",
            body: credentials,
            auth: false,
        });
        if (res.status === 403) return {type: "pending_approval"};
        if (!res.ok) {
            throw new ApiError(
                "Neispravno korisničko ime ili lozinka.",
                res.status,
                await res.text(),
            );
        }
        const session = (await res.json()) as LoginResponse;
        tokenStorage.save(session);
        return {type: "authenticated", session};
    },

    /** POST /api/mobile/logout — clears local tokens and revokes the refresh token. */
    logout: async () => {
        const refreshToken = tokenStorage.getRefreshToken();
        tokenStorage.clear();
        if (!refreshToken) return;
        await fetch("/api/mobile/logout", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({refreshToken}),
            keepalive: true,
        }).catch(() => {});
    },
};

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

export const userApi = {
    /** GET /api/user/my/profile */
    getMyProfile: () => http.get<UserProfile>("/api/user/my/profile"),
    /** POST /api/user/change-password (400 = wrong current password) */
    changePassword: (data: ChangePasswordRequest) =>
        http.post<void>("/api/user/change-password", data),
};

// ---------------------------------------------------------------------------
// Workers
// ---------------------------------------------------------------------------

export const workerApi = {
    /** GET /api/worker/my/company */
    getMyCompany: () => http.get<Company>("/api/worker/my/company"),
};

// ---------------------------------------------------------------------------
// Menus
// ---------------------------------------------------------------------------

export const menuApi = {
    /** GET /api/menus/{year}/{month} — current user's daily menus for a month */
    getByMonth: (year: number, month: number) =>
        http.get<DailyMenu[]>(`/api/menus/${seg(year)}/${seg(month)}`),
};

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export const orderApi = {
    /** GET /api/order/year-month/{year}/{month} — current user's orders for a month */
    getByMonth: (year: number, month: number) =>
        http.get<Order[]>(`/api/order/year-month/${seg(year)}/${seg(month)}`),
    /** POST /api/order — body: {date, mealId, shift} */
    create: (data: CreateOrderRequest) => http.post<string>("/api/order", data),
    /** PUT /api/order/worker/{orderId} — body: {mealId, shift} */
    update: (orderId: Id, data: UpdateOrderRequest) =>
        http.put<string>(`/api/order/worker/${seg(orderId)}`, data),
    /** DELETE /api/order/{orderId} */
    delete: (orderId: Id) => http.delete(`/api/order/${seg(orderId)}`),
};
