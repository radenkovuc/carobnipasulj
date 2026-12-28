"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import type {IsoDate} from "@/lib/api";
import {MONTHS, WEEKDAYS_SHORT, isPastDeadline, monthGrid, startOfToday, toIso} from "./dates";
import OrderDialog from "./OrderDialog";
import {useOrderData} from "./useOrderData";
import styles from "./order.module.css";

const OrderPage = () => {
    const [cursor, setCursor] = useState(() => {
        const t = startOfToday();
        return {year: t.getFullYear(), month0: t.getMonth()};
    });
    const [selected, setSelected] = useState<IsoDate | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const {orders, menus, company, error, reload} = useOrderData(cursor.year, cursor.month0);

    const todayIso = toIso(startOfToday());
    const ordersByDate = useMemo(() => new Map(orders?.map((o) => [o.date, o])), [orders]);
    const menusByDate = useMemo(() => new Map(menus?.map((m) => [m.date, m])), [menus]);
    const days = useMemo(() => monthGrid(cursor.year, cursor.month0), [cursor]);

    const monthOrders = useMemo(() => {
        const prefix = `${cursor.year}-${String(cursor.month0 + 1).padStart(2, "0")}`;
        return (orders ?? []).filter((o) => o.date.startsWith(prefix));
    }, [orders, cursor]);
    const monthTotal = monthOrders.reduce((sum, o) => sum + o.price, 0);

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(t);
    }, [toast]);

    const shiftMonth = (delta: number) =>
        setCursor(({year, month0}) => {
            const d = new Date(year, month0 + delta, 1);
            return {year: d.getFullYear(), month0: d.getMonth()};
        });

    const closeDialog = useCallback(() => setSelected(null), []);
    const onDone = useCallback(
        (message: string) => {
            setSelected(null);
            setToast(message);
            reload();
        },
        [reload],
    );

    const loading = !orders || !menus;

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div>
                    <h1 className={styles.heading}>Naručivanje obroka</h1>
                    <p className={styles.muted}>
                        Kliknite na dan da izaberete obrok. Za današnji dan narudžbe nisu moguće.
                    </p>
                </div>
                <div className={styles.summary}>
                    <span>
                        <strong>{monthOrders.length}</strong> obroka
                    </span>
                    <span>
                        <strong>{monthTotal.toFixed(2)}</strong> KM
                    </span>
                </div>
            </div>

            <div className={styles.calendar}>
                <div className={styles.monthNav}>
                    <button
                        type="button"
                        className={styles.navButton}
                        onClick={() => shiftMonth(-1)}
                        aria-label="Prethodni mjesec"
                    >
                        ‹
                    </button>
                    <h2>
                        {MONTHS[cursor.month0]} {cursor.year}
                    </h2>
                    <button
                        type="button"
                        className={styles.navButton}
                        onClick={() => shiftMonth(1)}
                        aria-label="Sljedeći mjesec"
                    >
                        ›
                    </button>
                </div>

                {error && (
                    <p className={styles.error} role="alert">
                        {error}{" "}
                        <button type="button" className={styles.linkButton} onClick={reload}>
                            Pokušaj ponovo
                        </button>
                    </p>
                )}

                <div className={styles.grid} aria-busy={loading}>
                    {WEEKDAYS_SHORT.map((d) => (
                        <div key={d} className={styles.weekday}>
                            {d}
                        </div>
                    ))}

                    {days.map((day) => {
                        const iso = toIso(day);
                        const inMonth = day.getMonth() === cursor.month0;
                        const order = ordersByDate.get(iso);
                        const menu = menusByDate.get(iso);
                        const open = !loading && !isPastDeadline(iso);
                        const locked = open && !menu;
                        const available = open && !!menu;
                        const clickable = !!order || available;

                        const className = [
                            styles.day,
                            !inMonth && styles.dayOutside,
                            iso === todayIso && styles.dayToday,
                            order && styles.dayOrdered,
                            available && !order && styles.dayAvailable,
                            !clickable && styles.dayDisabled,
                        ]
                            .filter(Boolean)
                            .join(" ");

                        return (
                            <button
                                key={iso}
                                type="button"
                                className={className}
                                disabled={!clickable}
                                onClick={() => setSelected(iso)}
                                aria-label={
                                    `${day.getDate()}. ${MONTHS[day.getMonth()]}` +
                                    (order
                                        ? `, naručeno: ${order.meal.name}`
                                        : locked
                                          ? ", jelovnik nije objavljen"
                                          : "")
                                }
                            >
                                <span className={styles.dayNumber}>{day.getDate()}</span>
                                {order ? (
                                    <span className={styles.dayMeal}>
                                        <span className={styles.dot} aria-hidden="true" />
                                        <span className={styles.dayMealName}>
                                            {order.meal.name}
                                        </span>
                                    </span>
                                ) : locked ? (
                                    <span className={styles.lock} aria-hidden="true">
                                        🔒
                                    </span>
                                ) : available ? (
                                    <span className={styles.plus} aria-hidden="true">
                                        +
                                    </span>
                                ) : null}
                            </button>
                        );
                    })}
                </div>

                <div className={styles.legendRow}>
                    <span>
                        <span className={styles.dot} /> Naručeno
                    </span>
                    <span>
                        <span className={styles.legendAvailable}>+</span> Može se naručiti
                    </span>
                    <span>🔒 Jelovnik nije objavljen</span>
                </div>
            </div>

            {selected && (
                <OrderDialog
                    key={selected}
                    date={selected}
                    order={ordersByDate.get(selected)}
                    menu={menusByDate.get(selected)}
                    readOnly={isPastDeadline(selected)}
                    deliveryTimes={company?.deliveryTimes ?? []}
                    onClose={closeDialog}
                    onDone={onDone}
                />
            )}

            {toast && (
                <div className={styles.toast} role="status">
                    {toast}
                </div>
            )}
        </div>
    );
};

export default OrderPage;
