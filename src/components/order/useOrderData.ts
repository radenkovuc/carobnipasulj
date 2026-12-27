"use client";

import {useCallback, useEffect, useState} from "react";
import {menuApi, orderApi, workerApi, type Company, type DailyMenu, type Order} from "@/lib/api";

/** Loads orders and menus for the visible month and the one after it (same as the original app). */
export const useOrderData = (year: number, month0: number) => {
    const [orders, setOrders] = useState<Order[] | null>(null);
    const [menus, setMenus] = useState<DailyMenu[] | null>(null);
    const [company, setCompany] = useState<Company | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [version, setVersion] = useState(0);

    const reload = useCallback(() => setVersion((v) => v + 1), []);

    useEffect(() => {
        workerApi
            .getMyCompany()
            .then(setCompany)
            .catch(() => {});
    }, []);

    useEffect(() => {
        let cancelled = false;
        const months = [new Date(year, month0, 1), new Date(year, month0 + 1, 1)].map((d) => ({
            y: d.getFullYear(),
            m: d.getMonth() + 1,
        }));

        Promise.all([
            Promise.all(months.map(({y, m}) => orderApi.getByMonth(y, m))),
            Promise.all(months.map(({y, m}) => menuApi.getByMonth(y, m))),
        ])
            .then(([o, m]) => {
                if (cancelled) return;
                setOrders(o.flat());
                setMenus(m.flat());
                setError(null);
            })
            .catch(() => {
                if (!cancelled) setError("Greška pri učitavanju narudžbi i jelovnika.");
            });

        return () => {
            cancelled = true;
        };
    }, [year, month0, version]);

    return {orders, menus, company, error, reload};
};
