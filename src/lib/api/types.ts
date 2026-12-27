/**
 * Types for the Čarobni pasulj API.
 * Shapes marked "observed" were verified against live responses; the rest are inferred
 * from the web client and are intentionally loose (extend them as you learn more).
 */

export type Id = number;
/** ISO date, `YYYY-MM-DD`. */
export type IsoDate = string;

export type UserRole =
    "ADMIN" | "WORKER" | "PARENT" | "KINDERGARTEN" | "COMPANY_ADMIN" | "OPERATOR" | "INTERNAL";

// --- Auth -----------------------------------------------------------------

export interface LoginRequest {
    username: string;
    password: string;
    rememberMe?: boolean;
}

/** observed */
export interface LoginResponse {
    token: string;
    role: UserRole;
    refreshToken?: string | null;
}

export type LoginResult =
    {type: "authenticated"; session: LoginResponse} | {type: "pending_approval"};

/** observed (JWT payload) */
export interface JwtPayload {
    aud: string;
    iss: string;
    userName: string;
    userId: Id;
    role: UserRole;
    permissions: string[];
    exp: number;
}

export interface SetPasswordRequest {
    token: string;
    password: string;
    [key: string]: unknown;
}

export interface ChangePasswordRequest {
    currentPassword: string;
    newPassword: string;
    [key: string]: unknown;
}

// --- User -----------------------------------------------------------------

/** observed */
export interface UserType {
    type: UserRole;
    onboarded: boolean;
    permissions?: string[];
}

/** observed */
export interface UserProfile {
    id: Id;
    name: string;
    username: string;
    role: UserRole;
    placeOfWork: string | null;
    placeAddress: string | null;
    email: string | null;
    phoneNumber: string | null;
    childName: string | null;
    workerCode: string | null;
    permissions: string[] | null;
}

// --- Meals / menus --------------------------------------------------------

export type IngredientUnit = "GRAMS" | "MILLILITERS" | "PIECES";

export interface Ingredient {
    id: Id;
    name: string;
    unit: IngredientUnit;
}

/** Kotlin `Pair` serialized as {first, second}. */
export interface Pair<A, B> {
    first: A;
    second: B;
}

/** observed */
export interface Meal {
    id: Id;
    name: string;
    description: string;
    ingredients: Pair<Ingredient, number>[];
    halal: boolean;
    imageUrl: string | null;
    shifts: number[] | null;
}

/** observed: `/api/menu/between/{from}/{to}` */
export type MenusByDate = Record<IsoDate, Meal[]>;

/** observed: `/api/menus/{year}/{month}` (one entry per day that has a menu) */
export interface DailyMenu {
    id: Id;
    entityId: Id;
    date: IsoDate;
    /** All meals (main + default). */
    meals: Meal[];
    /** Meals of the day ("Glavna jela"). */
    mainMeals: Meal[];
    /** Always-available meals ("Stalni meni"). */
    defaultMeals: Meal[];
    groupId: string;
    companyId: Id;
    companyName: string;
}

// --- Company / worker -----------------------------------------------------

/** observed */
export interface Company {
    id: Id;
    name: string;
    parentCompanyId: Id | null;
    description: string | null;
    location: string | null;
    deliveryTimes: string[];
    fullService: boolean | null;
    price: number;
}

/** observed */
export interface WorkerIdentification {
    orderPlacerId: Id;
    confirmationKey: string;
}

// --- Orders ---------------------------------------------------------------

/** observed */
export interface Order {
    id: Id;
    date: IsoDate;
    pickupDate: IsoDate | null;
    price: number;
    orderPlacerId: Id;
    meal: Meal;
    delivered: boolean;
    shift: number;
    deliverToCompanyId: Id | null;
}

/** Body used by the web client when a worker orders a meal. */
export interface CreateOrderRequest {
    date: IsoDate;
    mealId: Id;
    shift: number;
}

export interface UpdateOrderRequest {
    mealId: Id;
    shift: number;
}

// --- Generic --------------------------------------------------------------

/** Loose payload for endpoints whose shape is not yet documented. */
export type Payload = Record<string, unknown>;

/** Report request (date range + filters); shape varies per report. */
export type ReportRequest = Payload;
