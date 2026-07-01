import { useState } from "react";
import "../styles/dashboard.css";
import type { AuthSession } from "../../../core/auth/models/auth-session";
import { container } from "../../../infrastructure/container/popup-container";
import { NAME_APP } from "../../../config/config";
interface DashboardPageProps {
    session: AuthSession;
}

export default function DashboardPage({
    session
}: DashboardPageProps) {

    const [loading, setLoading] = useState(false);

    async function handleLogout() {

        try {

            setLoading(true);

            await container.logoutUseCase.execute();

        } finally {

            setLoading(false);

        }

    }

    return (

        <div className="dashboard">
            <div className="header-ext">
                <h2>{NAME_APP}</h2>
                <div className="img">

                </div>
            </div>
            <h3>Bienvenido</h3>

            <div className="dashboard-card">

                

                <div className="dashboard-row">
                    <strong>Correo:</strong>
                    <span>{session.email}</span>
                </div>

                <div className="dashboard-row">
                    <strong>Estado:</strong>
                    <span>Sesión iniciada</span>
                </div>

            </div>

            <button
                onClick={handleLogout}
                disabled={loading}
            >
                {
                    loading
                        ? "Cerrando sesión..."
                        : "Cerrar sesión"
                }
            </button>

        </div>

    );

}