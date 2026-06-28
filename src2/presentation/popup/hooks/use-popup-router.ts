import { useEffect, useState } from "react";

import { container } from "../../../infrastructure/container/popup-container";
import type { AuthSession } from "../../../core/auth/models/auth-session";

export function usePopupRouter() {

    const [loading, setLoading] = useState(true);

    const [session, setSession] = useState<AuthSession | null>(null);

    useEffect(() => {

        let mounted = true;

        async function initialize() {

            try {

                const currentSession =
                    await container.getCurrentSessionUseCase.execute();

                if (!mounted) {
                    return;
                }

                setSession(currentSession);

            } finally {

                if (mounted) {
                    setLoading(false);
                }

            }

        }

        initialize();

        // Nos suscribimos a los cambios del estado global
        const unsubscribe = container.applicationState.subscribe((state) => {

            if (!mounted) {
                return;
            }

            setSession(state.session);

        });

        return () => {

            mounted = false;

            unsubscribe();

        };

    }, []);

    return {
        loading,
        session
    };

}