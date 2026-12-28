import type {Metadata} from "next";
import ProfilePage from "@/components/profile/ProfilePage";

export const metadata: Metadata = {
    title: "O meni · Čarobni pasulj",
};

const Me = () => {
    return <ProfilePage />;
};

export default Me;
