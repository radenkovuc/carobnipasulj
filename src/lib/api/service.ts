/**
 * Čarobni pasulj API service — every endpoint used by https://app.carobnipasulj.ba.
 *
 * All calls go to the same-origin `/api/*` proxy (src/app/api/[...path]/route.ts),
 * which forwards them to the upstream backend. Use from client components.
 */
import {ApiError, http, qs, refreshSession, request, seg, tokenStorage} from "./client";
import type {
    ChangePasswordRequest,
    Company,
    CreateOrderRequest,
    DailyMenu,
    Id,
    IsoDate,
    LoginRequest,
    LoginResponse,
    LoginResult,
    Meal,
    MenusByDate,
    Order,
    Payload,
    ReportRequest,
    SetPasswordRequest,
    UpdateOrderRequest,
    UserProfile,
    UserType,
    WorkerIdentification,
} from "./types";

const csv = {"Content-Type": "text/csv"};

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

    /** POST /api/mobile/refresh */
    refresh: refreshSession,

    /** POST /api/register (public self-registration, expects 201) */
    register: (data: Payload) => http.post<string>("/api/register", data, {auth: false}),

    /** GET /api/set-password/validate?token= — returns null when the token is invalid. */
    validateSetPasswordToken: async (token: string) => {
        const res = await request(`/api/set-password/validate${qs({token})}`, {auth: false});
        if (res.status === 400) return null;
        if (!res.ok) throw new ApiError(`${res.status}`, res.status);
        return (await res.json()) as unknown;
    },

    /** POST /api/set-password */
    setPassword: (data: SetPasswordRequest) =>
        http.post<unknown>("/api/set-password", data, {auth: false}),
};

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

export const userApi = {
    /** GET /api/user/my/type */
    getMyType: () => http.get<UserType>("/api/user/my/type"),
    /** GET /api/user/my/profile */
    getMyProfile: () => http.get<UserProfile>("/api/user/my/profile"),
    /** POST /api/user/my/onboarded */
    markOnboarded: () => http.post<void>("/api/user/my/onboarded"),
    /** POST /api/user/change-password (400 = wrong current password) */
    changePassword: (data: ChangePasswordRequest) =>
        http.post<void>("/api/user/change-password", data),
    /** DELETE /api/user/my — deletes own account */
    deleteMyAccount: (data: Payload) => http.delete("/api/user/my", data),
    /** POST /api/user/operator — create operator user */
    createOperator: (data: Payload) => http.post<unknown>("/api/user/operator", data),
};

// ---------------------------------------------------------------------------
// Companies
// ---------------------------------------------------------------------------

export const companyApi = {
    /** GET /api/companies */
    getAll: () => http.get<Company[]>("/api/companies"),
    /** GET /api/company-admin/companies */
    getForCompanyAdmin: () => http.get<Company[]>("/api/company-admin/companies"),
    /** GET /api/companies/without-menu/{date} */
    getWithoutMenu: (date: IsoDate) =>
        http.get<Company[]>(`/api/companies/without-menu/${seg(date)}`),
    /** GET /api/company/{id} */
    getById: (id: Id) => http.get<Company>(`/api/company/${seg(id)}`),
    /** GET /api/company/{id}/with-children — flattened to [parent, ...children] */
    getWithChildren: async (id: Id) => {
        const res = await http.get<{first?: Company; second?: Company[]} | null>(
            `/api/company/${seg(id)}/with-children`,
        );
        return res?.first ? [res.first, ...(res.second ?? [])] : [];
    },
    /** POST /api/company */
    create: (data: Payload) => http.post<unknown>("/api/company", data),
    /** PUT /api/company/{id} */
    update: (id: Id, data: Payload) => http.put<void>(`/api/company/${seg(id)}`, data),
    /** DELETE /api/company/{id} */
    delete: (id: Id) => http.delete(`/api/company/${seg(id)}`),
    /** GET /api/company/{id}/default-menu */
    getDefaultMenu: (id: Id) => http.get<Meal[]>(`/api/company/${seg(id)}/default-menu`),
    /** POST /api/company/{id}/default-menu */
    setDefaultMenu: (id: Id, mealIds: Id[]) =>
        http.post<unknown>(`/api/company/${seg(id)}/default-menu`, {meals: mealIds}),
    /** GET /api/company/shifts/{orderPlacerId} */
    getShifts: (orderPlacerId: Id) =>
        http.get<unknown>(`/api/company/shifts/${seg(orderPlacerId)}`),
};

// ---------------------------------------------------------------------------
// Workers
// ---------------------------------------------------------------------------

export const workerApi = {
    /** GET /api/workers/{companyId} */
    getByCompany: (companyId: Id) => http.get<unknown[]>(`/api/workers/${seg(companyId)}`),
    /** GET /api/workers/search/{companyId}/{query} */
    search: (companyId: Id, query: string) =>
        http.get<unknown[]>(`/api/workers/search/${seg(companyId)}/${seg(query)}`),
    /** GET /api/workers/my/identification — data for the worker's QR code */
    getMyIdentification: () => http.get<WorkerIdentification>("/api/workers/my/identification"),
    /** POST /api/workers/import/{companyId} — CSV upload, returns a CSV with credentials */
    import: (companyId: Id, file: File) =>
        http.blob(`/api/workers/import/${seg(companyId)}`, {
            method: "POST",
            headers: {...csv, "X-Input-Filename": encodeURIComponent(file.name)},
            body: file,
        }),
    /** GET /api/worker/my/company */
    getMyCompany: () => http.get<Company>("/api/worker/my/company"),
    /** POST /api/worker */
    create: (data: Payload) => http.post<unknown>("/api/worker", data),
    /** PUT /api/worker/{id} */
    update: (id: Id, data: Payload) => http.put<void>(`/api/worker/${seg(id)}`, data),
    /** DELETE /api/worker/{id} */
    delete: (id: Id) => http.delete(`/api/worker/${seg(id)}`),
    /** POST /api/worker/{id}/move */
    move: (id: Id, targetCompanyId: Id) =>
        http.post<void>(`/api/worker/${seg(id)}/move`, {targetCompanyId}),
    /** POST /api/worker/{id}/signup-link */
    createSignupLink: (id: Id) => http.post<unknown>(`/api/worker/${seg(id)}/signup-link`),
};

// ---------------------------------------------------------------------------
// Internal users & permissions
// ---------------------------------------------------------------------------

export const internalWorkerApi = {
    /** GET /api/internal-workers */
    getAll: () => http.get<unknown[]>("/api/internal-workers"),
    /** POST /api/internal-workers */
    create: (data: Payload) => http.post<unknown>("/api/internal-workers", data),
    /** PUT /api/internal-workers/{id} */
    update: (id: Id, data: Payload) => http.put<unknown>(`/api/internal-workers/${seg(id)}`, data),
    /** DELETE /api/internal-workers/{id} */
    delete: (id: Id) => http.delete(`/api/internal-workers/${seg(id)}`),
};

export const permissionApi = {
    /** GET /api/permissions */
    getAll: () => http.get<unknown[]>("/api/permissions"),
    /** POST /api/permissions/import (CSV body) */
    import: (csvContent: string | Blob) =>
        http.post<unknown>("/api/permissions/import", csvContent, {headers: csv}),
};

// ---------------------------------------------------------------------------
// Kindergartens & schools
// ---------------------------------------------------------------------------

export const kindergartenApi = {
    /** GET /api/kindergartens */
    getAll: () => http.get<unknown[]>("/api/kindergartens"),
    /** GET /api/kindergartens/search/{query} */
    search: (query: string) => http.get<unknown[]>(`/api/kindergartens/search/${seg(query)}`),
    /** GET /api/kindergarten/{id} */
    getById: (id: Id) => http.get<unknown>(`/api/kindergarten/${seg(id)}`),
    /** POST /api/kindergarten */
    create: (data: Payload) => http.post<string>("/api/kindergarten", data),
    /** PUT /api/kindergarten/{id} */
    update: (id: Id, data: Payload) => http.put<string>(`/api/kindergarten/${seg(id)}`, data),
    /** DELETE /api/kindergarten/{id} */
    delete: (id: Id) => http.delete(`/api/kindergarten/${seg(id)}`),
};

export const schoolApi = {
    /** GET /api/schools */
    getAll: () => http.get<unknown[]>("/api/schools"),
    /** GET /api/schools/all (public, used on registration) */
    getAllPublic: () => http.get<unknown[]>("/api/schools/all", {auth: false}),
    /** GET /api/schools/search/{query} */
    search: (query: string) => http.get<unknown[]>(`/api/schools/search/${seg(query)}`),
    /** GET /api/school/{id} */
    getById: (id: Id) => http.get<unknown>(`/api/school/${seg(id)}`),
    /** POST /api/school */
    create: (data: Payload) => http.post<string>("/api/school", data),
    /** PUT /api/school/{id} */
    update: (id: Id, data: Payload) => http.put<string>(`/api/school/${seg(id)}`, data),
    /** DELETE /api/school/{id} */
    delete: (id: Id) => http.delete(`/api/school/${seg(id)}`),
};

// ---------------------------------------------------------------------------
// Parents (school/kindergarten children)
// ---------------------------------------------------------------------------

export const parentApi = {
    /** GET /api/parents/active/{schoolId} */
    getActive: (schoolId: Id) => http.get<unknown[]>(`/api/parents/active/${seg(schoolId)}`),
    /** GET /api/parents/pending/{schoolId} */
    getPending: (schoolId: Id) => http.get<unknown[]>(`/api/parents/pending/${seg(schoolId)}`),
    /** GET /api/parents/active/search/{schoolId}/{query} */
    searchActive: (schoolId: Id, query: string) =>
        http.get<unknown[]>(`/api/parents/active/search/${seg(schoolId)}/${seg(query)}`),
    /** GET /api/parents/pending/search/{schoolId}/{query} */
    searchPending: (schoolId: Id, query: string) =>
        http.get<unknown[]>(`/api/parents/pending/search/${seg(schoolId)}/${seg(query)}`),
    /** PUT /api/parent/{id} */
    update: (id: Id, data: Payload) => http.put<string>(`/api/parent/${seg(id)}`, data),
    /** PUT /api/parent/approve/{id} */
    approve: (id: Id) => http.put<void>(`/api/parent/approve/${seg(id)}`),
    /** DELETE /api/parent/{id} */
    delete: (id: Id) => http.delete(`/api/parent/${seg(id)}`),
    /** POST /api/parents/import/{schoolId} — CSV upload, returns a CSV with credentials */
    import: (schoolId: Id, csvContent: string | Blob) =>
        http.blob(`/api/parents/import/${seg(schoolId)}`, {
            method: "POST",
            headers: csv,
            body: csvContent,
        }),
    /** GET /api/parents/absences/{year}/{month} */
    getAbsences: (year: number, month: number) =>
        http.get<unknown[]>(`/api/parents/absences/${seg(year)}/${seg(month)}`),
    /** PUT /api/parents/absence */
    setAbsence: (data: Payload) => http.put<void>("/api/parents/absence", data),
};

export const paymentApi = {
    /** POST /api/payment — body: {parentUserId, paymentFor, date, ...} */
    create: (data: Payload) => http.post<string>("/api/payment", data),
    /** GET /api/payments/parent/{parentUserId} */
    getByParent: (parentUserId: Id) =>
        http.get<unknown[]>(`/api/payments/parent/${seg(parentUserId)}`),
};

// ---------------------------------------------------------------------------
// Meals & ingredients
// ---------------------------------------------------------------------------

const mealFormData = (meal: Payload, image?: Blob | null) => {
    const fd = new FormData();
    fd.append("data", JSON.stringify(meal));
    if (image) fd.append("image", image);
    return fd;
};

export const mealApi = {
    /** GET /api/meals */
    getAll: () => http.get<Meal[]>("/api/meals"),
    /** GET /api/meals/search/{query} */
    search: (query: string) => http.get<Meal[]>(`/api/meals/search/${seg(query)}`),
    /** GET /api/meal/{id} */
    getById: (id: Id) => http.get<Meal>(`/api/meal/${seg(id)}`),
    /** POST /api/meal (multipart: data=JSON, image=file) */
    create: (meal: Payload, image?: Blob | null) =>
        http.post<string>("/api/meal", mealFormData(meal, image)),
    /** PUT /api/meal/{id} (multipart: data=JSON, image=file) */
    update: (id: Id, meal: Payload, image?: Blob | null) =>
        http.put<string>(`/api/meal/${seg(id)}`, mealFormData(meal, image)),
    /** DELETE /api/meal/{id} */
    delete: (id: Id) => http.delete(`/api/meal/${seg(id)}`),
};

export const ingredientApi = {
    /** GET /api/ingredients */
    getAll: () => http.get<unknown[]>("/api/ingredients"),
    /** POST /api/ingredient */
    create: (data: Payload) => http.post<string>("/api/ingredient", data),
    /** DELETE /api/ingredient/{id} */
    delete: (id: Id) => http.delete(`/api/ingredient/${seg(id)}`),
};

// ---------------------------------------------------------------------------
// Menus
// ---------------------------------------------------------------------------

export const menuApi = {
    /** GET /api/menu/date/{date} — meals available to the current user on a date */
    getByDate: (date: IsoDate) => http.get<Meal[]>(`/api/menu/date/${seg(date)}`),
    /** GET /api/menu/between/{from}/{to} */
    getBetween: (from: IsoDate, to: IsoDate) =>
        http.get<MenusByDate>(`/api/menu/between/${seg(from)}/${seg(to)}`),
    /** GET /api/menu/{id} */
    getById: (id: Id) => http.get<unknown>(`/api/menu/${seg(id)}`),
    /** GET /api/menu/date/{date}/company/{companyId} */
    getByDateAndCompany: (date: IsoDate, companyId: Id) =>
        http.get<unknown>(`/api/menu/date/${seg(date)}/company/${seg(companyId)}`),
    /** GET /api/menu/preview/date/{date}/company/{companyId} */
    previewByDateAndCompany: (date: IsoDate, companyId: Id) =>
        http.get<unknown>(`/api/menu/preview/date/${seg(date)}/company/${seg(companyId)}`),
    /** GET /api/menu/default/{companyId} */
    getDefault: (companyId: Id) => http.get<unknown>(`/api/menu/default/${seg(companyId)}`),
    /** GET /api/menus/{year}/{month} — current user's daily menus for a month */
    getByMonth: (year: number, month: number) =>
        http.get<DailyMenu[]>(`/api/menus/${seg(year)}/${seg(month)}`),
    /** GET /api/menus/all/date/{date} */
    getAllByDate: (date: IsoDate) => http.get<unknown>(`/api/menus/all/date/${seg(date)}`),
    /** GET /api/menus/date/{date}/groups */
    getGroupsByDate: (date: IsoDate) => http.get<unknown>(`/api/menus/date/${seg(date)}/groups`),
    /** POST /api/menu */
    create: (data: Payload) => http.post<string>("/api/menu", data),
    /** DELETE /api/menu/{id} */
    delete: (id: Id) => http.delete(`/api/menu/${seg(id)}`),
    /** POST /api/menus/groups/{groupId}/companies */
    addCompaniesToGroup: (groupId: Id, companyIds: Id[]) =>
        http.post<unknown>(`/api/menus/groups/${seg(groupId)}/companies`, {companyIds}),
    /** POST /api/menu/{menuId}/meals */
    addMeals: (menuId: Id, mealIds: Id[]) =>
        http.post<unknown>(`/api/menu/${seg(menuId)}/meals`, {meals: mealIds}),
    /** PUT /api/menu/{menuId}/meals/{mealId}/shifts */
    setMealShifts: (menuId: Id, mealId: Id, shifts: number[]) =>
        http.put<unknown>(`/api/menu/${seg(menuId)}/meals/${seg(mealId)}/shifts`, {shifts}),
    /** PUT /api/menu-entity/{id}/edit-deadline */
    setEditDeadline: (menuEntityId: Id, data: Payload) =>
        http.put<string>(`/api/menu-entity/${seg(menuEntityId)}/edit-deadline`, data),

    // Kids (school/kindergarten) menus
    /** POST /api/menu/kids */
    createKids: (data: Payload) => http.post<string>("/api/menu/kids", data),
    /** PUT /api/menu/kids/{id} */
    updateKids: (id: Id, data: Payload) => http.put<string>(`/api/menu/kids/${seg(id)}`, data),
    /** DELETE /api/menu/kids/{id} */
    deleteKids: (id: Id) => http.delete(`/api/menu/kids/${seg(id)}`),
    /** GET /api/menu/kids/my/date/{date} */
    getMyKidsByDate: (date: IsoDate) => http.get<unknown>(`/api/menu/kids/my/date/${seg(date)}`),
    /** GET /api/menu/kids/my/ordering-settings */
    getMyKidsOrderingSettings: () => http.get<unknown>("/api/menu/kids/my/ordering-settings"),
};

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export const orderApi = {
    /** GET /api/orders/my */
    getMy: () => http.get<Order[]>("/api/orders/my"),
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
    /** POST /api/order/kindergarten */
    createKindergarten: (data: Payload) => http.post<string>("/api/order/kindergarten", data),

    // QR confirmation / operator
    /** POST /api/order/confirmation/{orderPlacerId} */
    confirm: (orderPlacerId: Id, confirmationKey: string) =>
        http.post<unknown>(`/api/order/confirmation/${seg(orderPlacerId)}`, {confirmationKey}),
    /** GET /api/order/operator/search-workers/{query} */
    operatorSearchWorkers: (query: string) =>
        http.get<unknown[]>(`/api/order/operator/search-workers/${seg(query)}`),
    /** POST /api/order/operator/confirm/{orderId} */
    operatorConfirm: (orderId: Id) =>
        http.post<unknown>(`/api/order/operator/confirm/${seg(orderId)}`),
    /** POST /api/order/operator/worker */
    operatorCreateForWorker: (data: Payload) =>
        http.post<string>("/api/order/operator/worker", data),

    // Admin
    /** POST /api/order/admin/worker */
    adminCreateForWorker: (data: Payload) => http.post<string>("/api/order/admin/worker", data),
    /** POST /api/order/admin/company/{companyId} */
    adminCreateForCompany: (companyId: Id, data: Payload) =>
        http.post<string>(`/api/order/admin/company/${seg(companyId)}`, data),
    /** POST /api/order/admin/reconcile/{companyId}?date=&shift= (CSV body) */
    adminReconcile: (companyId: Id, date: IsoDate, shift: number, csvContent: string | Blob) =>
        http.post<unknown>(
            `/api/order/admin/reconcile/${seg(companyId)}${qs({date, shift})}`,
            csvContent,
            {
                headers: csv,
            },
        ),
    /** POST /api/orders/parents/generate */
    generateParentOrders: (data: Payload) =>
        http.post<string>("/api/orders/parents/generate", data),

    // Overviews
    /** GET /api/orders/company/full/{year}/{month} */
    getCompanyFull: (year: number, month: number) =>
        http.get<unknown[]>(`/api/orders/company/full/${seg(year)}/${seg(month)}`),
    /** GET /api/orders/company/{companyId}/range?start=&end= */
    getCompanyRange: (companyId: Id, start: IsoDate, end: IsoDate) =>
        http.get<unknown[]>(`/api/orders/company/${seg(companyId)}/range${qs({start, end})}`),
    /** GET /api/orders/school/{year}/{month} */
    getSchoolByMonth: (year: number, month: number) =>
        http.get<unknown[]>(`/api/orders/school/${seg(year)}/${seg(month)}`),
    /** GET /api/orders/school/{schoolId}/between/{from}/{to} */
    getSchoolBetween: (schoolId: Id, from: IsoDate, to: IsoDate) =>
        http.get<unknown[]>(`/api/orders/school/${seg(schoolId)}/between/${seg(from)}/${seg(to)}`),
    /** GET /api/orders/kindergarten/{year}/{month} */
    getKindergartenByMonth: (year: number, month: number) =>
        http.get<unknown[]>(`/api/orders/kindergarten/${seg(year)}/${seg(month)}`),
};

// ---------------------------------------------------------------------------
// Cafe
// ---------------------------------------------------------------------------

export const cafeApi = {
    /** GET /api/cafes */
    getAll: () => http.get<unknown[]>("/api/cafes"),
    /** POST /api/cafe */
    create: (data: Payload) => http.post<string>("/api/cafe", data),
    /** DELETE /api/cafe/{id} */
    delete: (id: Id) => http.delete(`/api/cafe/${seg(id)}`),
    /** GET /api/cafe-items/{cafeId} */
    getItems: (cafeId: Id) => http.get<unknown[]>(`/api/cafe-items/${seg(cafeId)}`),
    /** POST /api/cafe-item */
    createItem: (data: Payload) => http.post<string>("/api/cafe-item", data),
    /** PUT /api/cafe-item/{id} */
    updateItem: (id: Id, data: Payload) => http.put<string>(`/api/cafe-item/${seg(id)}`, data),
    /** DELETE /api/cafe-item/{id} */
    deleteItem: (id: Id) => http.delete(`/api/cafe-item/${seg(id)}`),
};

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

export const inventoryApi = {
    /** GET /api/inventory */
    getAll: () => http.get<unknown[]>("/api/inventory"),
    /** POST /api/inventory */
    create: (data: Payload) => http.post<unknown>("/api/inventory", data),
    /** PUT /api/inventory/{ingredientId} */
    updateSettings: (ingredientId: Id, settings: Payload) =>
        http.put<unknown>(`/api/inventory/${seg(ingredientId)}`, settings),
    /** PUT /api/inventory/{ingredientId}/quantity */
    setQuantity: (ingredientId: Id, quantity: number) =>
        http.put<unknown>(`/api/inventory/${seg(ingredientId)}/quantity`, {quantity}),
    /** POST /api/inventory/acquisitions */
    addAcquisitions: (items: Payload[]) =>
        http.post<unknown>("/api/inventory/acquisitions", {items}),
    /** POST /api/inventory/recalculate */
    recalculate: (date: IsoDate) => http.post<unknown>("/api/inventory/recalculate", {date}),
    /** GET /api/inventory/state */
    getState: () => http.get<unknown>("/api/inventory/state"),
    /** POST /api/inventory/shopping-list */
    getShoppingList: (data: Payload) => http.post<unknown>("/api/inventory/shopping-list", data),
};

// ---------------------------------------------------------------------------
// Reports (all POST with a filter body)
// ---------------------------------------------------------------------------

const report =
    (path: string) =>
    <T = unknown>(data: ReportRequest) =>
        http.post<T>(path, data);

export const reportApi = {
    companyOrders: report("/api/reports/company-orders"),
    companyAdminCompanyOrders: report("/api/reports/company-admin/company-orders"),
    periodicWorkerMealTotals: report("/api/reports/periodic/worker-meal-totals"),
    companyAdminPeriodicWorkerMealTotals: report(
        "/api/reports/company-admin/periodic/worker-meal-totals",
    ),
    schoolStudentMealTotals: report("/api/reports/school-student-meal-totals"),
    financialCompanies: report("/api/reports/financial/companies"),
    financialKindergartens: report("/api/reports/financial/kindergartens"),
    financialSchools: report("/api/reports/financial/schools"),
    financialSchoolsDetailed: report("/api/reports/financial/schools/detailed"),
    financialSchoolsSendOwedEmails: report("/api/reports/financial/schools/send-owed-emails"),
    kitchenProduction: report("/api/reports/kitchen-production"),
    kitchenProductionByCompany: report("/api/reports/kitchen-production-by-company"),
    kitchenProductionByCompanyShift: report("/api/reports/kitchen-production-by-company-shift"),
    companyAdminKitchenProductionByCompanyShift: report(
        "/api/reports/company-admin/kitchen-production-by-company-shift",
    ),
    kindergartenOrders: report("/api/reports/kindergarten-orders"),
    schoolMeals: report("/api/reports/school-meals"),
    mealsByDeliveryTime: report("/api/reports/meals-by-delivery-time"),
    labels: report("/api/reports/labels"),
    credentialsCards: report("/api/reports/credentials-cards"),
    companyWorkers: report("/api/reports/company/workers"),
    companyOnboarding: report("/api/reports/company/onboarding"),
    menu: report("/api/reports/menu"),
};

// ---------------------------------------------------------------------------

export const api = {
    auth: authApi,
    user: userApi,
    company: companyApi,
    worker: workerApi,
    internalWorker: internalWorkerApi,
    permission: permissionApi,
    kindergarten: kindergartenApi,
    school: schoolApi,
    parent: parentApi,
    payment: paymentApi,
    meal: mealApi,
    ingredient: ingredientApi,
    menu: menuApi,
    order: orderApi,
    cafe: cafeApi,
    inventory: inventoryApi,
    report: reportApi,
};

export default api;
