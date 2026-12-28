import type {Metadata} from "next";
import {Archivo} from "next/font/google";
import "./globals.css";

const archivo = Archivo({subsets: ["latin", "latin-ext"], axes: ["wdth"]});

const name = "Čarobni pasulj";
const description =
    "Naručite svoj obrok za posao brzo i jednostavno — pregled dnevnog menija i narudžbi na jednom mjestu.";

export const metadata: Metadata = {
    title: name,
    description,
    applicationName: name,
    openGraph: {
        type: "website",
        siteName: name,
        title: name,
        description,
        locale: "bs_BA",
    },
    twitter: {
        card: "summary",
        title: name,
        description,
    },
};

const RootLayout = ({children}: LayoutProps<"/">) => {
    return (
        <html lang="bs" className={archivo.className}>
            <body>{children}</body>
        </html>
    );
};

export default RootLayout;
