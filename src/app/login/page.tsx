import type {Metadata} from "next";
import LoginForm from "./LoginForm";
import styles from "./login.module.css";

export const metadata: Metadata = {
    title: "Prijava · Čarobni pasulj",
};

const LoginPage = () => {
    return (
        <main className={styles.page}>
            <section className={styles.card}>
                <div className={styles.logo} aria-hidden="true">
                    🫘
                </div>
                <h1 className={styles.title}>Čarobni pasulj</h1>
                <p className={styles.subtitle}>Prijavite se na svoj nalog</p>
                <LoginForm />
            </section>
        </main>
    );
};

export default LoginPage;
