import AppShell from "@/components/AppShell";

/** Shared shell for logged-in pages; stays mounted while navigating between them. */
const AppLayout = ({children}: LayoutProps<"/">) => {
    return <AppShell>{children}</AppShell>;
};

export default AppLayout;
