import { useState } from "react";

interface PasswordInputProps {
    id?: string;
    name?: string;
    label?: string;
    value: string;
    disabled?: boolean;
    autoComplete?: string;
    placeholder?: string;
    onChange: (value: string) => void;
}

export default function PasswordInput({
    id = "password",
    name = "password",
    label = "Contraseña",
    value,
    disabled = false,
    autoComplete = "current-password",
    placeholder,
    onChange
}: PasswordInputProps) {

    const [visible, setVisible] = useState(false);

    function toggleVisibility() {
        setVisible(current => !current);
    }

    return (
        <div
            style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px"
            }}
        >
            <label htmlFor={id}>
                {label}
            </label>

            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                }}
            >
                <input
                    id={id}
                    name={name}
                    type={visible ? "text" : "password"}
                    value={value}
                    disabled={disabled}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    onChange={(event) => onChange(event.target.value)}
                    style={{
                        flex: 1
                    }}
                />

                <button
                    type="button"
                    onClick={toggleVisibility}
                    disabled={disabled}
                    aria-label={
                        visible
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                    }
                    title={
                        visible
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                    }
                    style={{
                        cursor: "pointer",
                        minWidth: "36px"
                    }}
                >
                    {visible ? "🙈" : "👁️"}
                </button>
            </div>
        </div>
    );

}