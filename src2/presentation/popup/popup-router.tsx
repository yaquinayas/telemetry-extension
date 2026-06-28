import { usePopupRouter } from "./hooks/use-popup-router";
import DashboardPage from "./pages/dashboard";
import LoginPage from "./pages/login";

export default function PopupRouter() {

    const {

        loading,

        session

    } = usePopupRouter();

    if (loading) {

        return (
            <div>
                Cargando...
            </div>
        );

    }

    if (!session) {

        return (
            <LoginPage />
        );

    }

    return (
        <DashboardPage
            session={session}
        />
    );

}