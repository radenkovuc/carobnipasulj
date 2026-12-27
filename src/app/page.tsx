import UserHome from "./UserHome";

const Home = () => {
    return (
        <main style={{padding: "2rem", display: "grid", gap: "1rem", justifyItems: "start"}}>
            <h1>Čarobni pasulj</h1>
            <UserHome />
        </main>
    );
};

export default Home;
