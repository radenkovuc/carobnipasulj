import type {IsoDate} from "@/lib/api";

export const MONTHS = [
    "Januar",
    "Februar",
    "Mart",
    "April",
    "Maj",
    "Jun",
    "Jul",
    "Avgust",
    "Septembar",
    "Oktobar",
    "Novembar",
    "Decembar",
];

export const WEEKDAYS_SHORT = ["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"];
const WEEKDAYS_LONG = [
    "nedjelja",
    "ponedjeljak",
    "utorak",
    "srijeda",
    "četvrtak",
    "petak",
    "subota",
];

const pad = (n: number) => String(n).padStart(2, "0");

export const toIso = (d: Date): IsoDate =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const fromIso = (iso: IsoDate) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
};

export const addDays = (d: Date, days: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

export const startOfToday = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/** e.g. "29.12.2026 (utorak)" */
export const formatLong = (iso: IsoDate) => {
    const d = fromIso(iso);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} (${WEEKDAYS_LONG[d.getDay()]})`;
};

/** 6×7 grid of dates (Monday first) covering the given month. */
export const monthGrid = (year: number, month0: number) => {
    const first = new Date(year, month0, 1);
    const offset = (first.getDay() + 6) % 7; // Monday = 0
    const start = addDays(first, -offset);
    return Array.from({length: 42}, (_, i) => addDays(start, i));
};

/** Whether ordering for `iso` is closed: only today and earlier days are closed. */
export const isPastDeadline = (iso: IsoDate) => fromIso(iso) <= startOfToday();
