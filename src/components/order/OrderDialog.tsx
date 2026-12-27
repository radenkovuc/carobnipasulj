"use client";

import {useEffect, useMemo, useState} from "react";
import {orderApi, type DailyMenu, type IsoDate, type Meal, type Order} from "@/lib/api";
import {formatLong} from "./dates";
import styles from "./order.module.css";

type Props = {
    date: IsoDate;
    order?: Order;
    menu?: DailyMenu;
    readOnly: boolean;
    deliveryTimes: string[];
    onClose: () => void;
    onDone: (message: string) => void;
};

const OrderDialog = ({date, order, menu, readOnly, deliveryTimes, onClose, onDone}: Props) => {
    const singleShift = deliveryTimes.length === 1 ? 1 : null;
    const [mealId, setMealId] = useState<number | null>(order?.meal.id ?? null);
    const [shift, setShift] = useState<number | null>(order?.shift ?? singleShift);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Company info may arrive after the dialog opened.
    useEffect(() => {
        if (shift == null && singleShift) setShift(singleShift);
    }, [shift, singleShift]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onKey);
            document.body.style.overflow = "";
        };
    }, [onClose]);

    const {mainMeals, defaultMeals} = useMemo(() => {
        const fits = (m: Meal) => shift == null || !m.shifts || m.shifts.includes(shift);
        const defaults = (menu?.defaultMeals ?? []).filter(fits);
        const defaultIds = new Set(defaults.map((m) => m.id));
        const main = (menu?.mainMeals ?? menu?.meals ?? []).filter(
            (m) => !defaultIds.has(m.id) && fits(m),
        );
        return {mainMeals: main, defaultMeals: defaults};
    }, [menu, shift]);

    // Drop the selection if the chosen meal isn't offered in the newly selected shift.
    useEffect(() => {
        if (mealId != null && ![...mainMeals, ...defaultMeals].some((m) => m.id === mealId)) {
            setMealId(null);
        }
    }, [mainMeals, defaultMeals, mealId]);

    const unchanged = !!order && mealId === order.meal.id && shift === order.shift;

    const run = async (action: () => Promise<unknown>, message: string) => {
        setBusy(true);
        setError(null);
        try {
            await action();
            onDone(message);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Došlo je do greške.");
            setBusy(false);
        }
    };

    const submit = () => {
        if (!shift) return setError("Izaberite smjenu.");
        if (!mealId) return setError("Izaberite jelo.");
        void run(
            () =>
                order
                    ? orderApi.update(order.id, {mealId, shift})
                    : orderApi.create({date, mealId, shift}),
            order ? "Narudžba je izmijenjena." : "Narudžba je poslata.",
        );
    };

    const cancelOrder = () => {
        if (!order) return;
        if (!window.confirm(`Otkazati narudžbu za ${formatLong(date)}?\n${order.meal.name}`))
            return;
        void run(() => orderApi.delete(order.id), "Narudžba je otkazana.");
    };

    const renderMeal = (meal: Meal) => {
        const selected = meal.id === mealId;
        return (
            <li key={meal.id}>
                <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`${styles.dish} ${selected ? styles.dishSelected : ""}`}
                    onClick={() => setMealId(meal.id)}
                    disabled={busy}
                >
                    {meal.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- signed external URLs
                        <img
                            className={styles.dishImage}
                            src={meal.imageUrl}
                            alt=""
                            loading="lazy"
                        />
                    ) : (
                        <span className={styles.dishImagePlaceholder} aria-hidden="true">
                            🍽️
                        </span>
                    )}
                    <span className={styles.dishText}>
                        <span className={styles.dishName}>
                            {meal.name}
                            {meal.halal && (
                                <span className={styles.halal} title="Bez svinjskog mesa">
                                    {" "}
                                    *
                                </span>
                            )}
                        </span>
                        {meal.description && (
                            <span className={styles.dishDesc}>{meal.description}</span>
                        )}
                    </span>
                    <span className={styles.radio} aria-hidden="true" />
                </button>
            </li>
        );
    };

    const section = (title: string, meals: Meal[]) =>
        meals.length > 0 && (
            <section className={styles.dishSection}>
                <h3>{title}</h3>
                <ul role="radiogroup" aria-label={title}>
                    {meals.map(renderMeal)}
                </ul>
            </section>
        );

    return (
        <div className={styles.backdrop} onClick={onClose}>
            <div
                className={styles.dialog}
                role="dialog"
                aria-modal="true"
                aria-labelledby="order-dialog-title"
                onClick={(e) => e.stopPropagation()}
            >
                <header className={styles.dialogHeader}>
                    <h2 id="order-dialog-title">{formatLong(date)}</h2>
                    <button
                        type="button"
                        className={styles.close}
                        onClick={onClose}
                        aria-label="Zatvori"
                    >
                        ×
                    </button>
                </header>

                {readOnly ? (
                    <div className={styles.dialogBody}>
                        {order ? (
                            <div className={styles.readOnly}>
                                <span className={styles.readOnlyLabel}>
                                    {order.shift}. smjena
                                    {deliveryTimes[order.shift - 1] &&
                                        ` · ${deliveryTimes[order.shift - 1]}`}
                                </span>
                                <strong>{order.meal.name}</strong>
                                <span className={styles.muted}>Rok za izmjenu je istekao.</span>
                            </div>
                        ) : (
                            <p className={styles.muted}>Za ovaj dan nije moguće naručiti.</p>
                        )}
                    </div>
                ) : (
                    <>
                        <div className={styles.dialogBody}>
                            {deliveryTimes.length > 1 && (
                                <div className={styles.shifts}>
                                    {deliveryTimes.map((time, i) => (
                                        <button
                                            key={time}
                                            type="button"
                                            className={`${styles.pill} ${shift === i + 1 ? styles.pillSelected : ""}`}
                                            onClick={() => setShift(i + 1)}
                                            disabled={busy}
                                        >
                                            {i + 1}. smjena · {time}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {section("Glavna jela", mainMeals)}
                            {section("Stalni meni", defaultMeals)}
                            {mainMeals.length + defaultMeals.length === 0 && (
                                <p className={styles.muted}>Nema dostupnih jela.</p>
                            )}

                            <p className={styles.legend}>
                                <span className={styles.halal}>*</span> Jelo ne sadrži sastojke
                                svinjskog porijekla.
                            </p>
                        </div>

                        <footer className={styles.dialogFooter}>
                            {error && (
                                <p className={styles.error} role="alert">
                                    {error}
                                </p>
                            )}
                            {order && (
                                <button
                                    type="button"
                                    className={styles.dangerButton}
                                    onClick={cancelOrder}
                                    disabled={busy}
                                >
                                    Otkaži narudžbu
                                </button>
                            )}
                            <button
                                type="button"
                                className={styles.primaryButton}
                                onClick={submit}
                                disabled={busy || unchanged || !mealId}
                            >
                                {busy ? "Šaljem…" : order ? "Sačuvaj izmjenu" : "Naruči"}
                            </button>
                        </footer>
                    </>
                )}
            </div>
        </div>
    );
};

export default OrderDialog;
