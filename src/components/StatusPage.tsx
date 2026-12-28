import Link from "next/link";
import type {ReactNode} from "react";
import styles from "./StatusPage.module.css";

type Props = {
    icon: string;
    title: string;
    message: string;
    /** Fill the whole viewport (pages without the AppShell header). */
    fullScreen?: boolean;
    /** Extra actions shown before the "home" link. */
    children?: ReactNode;
};

/** Centered message card used by the 404 and error pages. */
const StatusPage = ({icon, title, message, fullScreen, children}: Props) => {
    return (
        <div className={fullScreen ? `${styles.wrap} ${styles.fullScreen}` : styles.wrap}>
            <section className={styles.card}>
                <div className={styles.icon} aria-hidden="true">
                    {icon}
                </div>
                <h1 className={styles.title}>{title}</h1>
                <p className={styles.message}>{message}</p>
                <div className={styles.actions}>
                    {children}
                    <Link href="/" className={styles.secondary}>
                        Na početnu
                    </Link>
                </div>
            </section>
        </div>
    );
};

export default StatusPage;
