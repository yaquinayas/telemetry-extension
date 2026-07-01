import { useState } from "react";
import PasswordInput from "./password-input";
import { container } from "../../../infrastructure/container/popup-container";
import { NAME_APP } from "../../../config/config";
export default function LoginForm() {

    const [email, setEmail] = useState("");

    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {

        event.preventDefault();

        setError("");

        if (!email.trim()) {
            setError("Debe ingresar el correo electrónico.");
            return;
        }

        if (!password.trim()) {
            setError("Debe ingresar la contraseña.");
            return;
        }

        try {

            setLoading(true);

            await container.loginUseCase.execute({
                email: email.trim(),
                password
            });

            // No hacemos navegación.
            // LoginUseCase actualiza ApplicationState y
            // PopupRouter reaccionará automáticamente.

        } catch (err: any) {

            setError(
                err?.message ??
                "No fue posible iniciar sesión."
            );

        } finally {

            setLoading(false);

        }

    }

    return (
        
        <form onSubmit={handleSubmit}>
            <div className="header-ext">
                <h2>{NAME_APP}</h2>
                <div className="img">

                </div>
            </div>
            <h3>Iniciar sesión</h3>

            <div>

                <label htmlFor="email">
                    Correo electrónico
                </label>

                <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                />

            </div>

            <div>

                <label htmlFor="password">
                    
                </label>

                <PasswordInput
                    value={password}
                    disabled={loading}
                    onChange={setPassword}
                />

            </div>

            {error && (

                <div
                    style={{
                        color: "red",
                        marginTop: "10px"
                    }}
                >
                    {error}
                </div>

            )}

            <button
                type="submit"
                disabled={loading}
            >

                {
                    loading
                        ? "Iniciando sesión..."
                        : "Iniciar sesión"
                }

            </button>

        </form>

    );

}