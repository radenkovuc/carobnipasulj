import type {Metadata} from "next";
import StatusPage from "@/components/StatusPage";

export const metadata: Metadata = {
    title: "Stranica nije pronađena · Čarobni pasulj",
};

const NotFound = () => {
    return (
        <StatusPage
            icon="🫘"
            title="Stranica nije pronađena"
            message="Stranica koju tražite ne postoji ili je premještena."
            fullScreen
        />
    );
};

export default NotFound;
