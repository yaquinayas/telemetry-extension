import type { AuthSession } from "../core/auth/models/auth-session";

export interface ApplicationStateSnapshot {
  authenticated: boolean;
  session: AuthSession | null;
}

type StateListener = (state: ApplicationStateSnapshot) => void;

export class ApplicationState {
  private state: ApplicationStateSnapshot = {
    authenticated: false,
    session: null,
  };

  private listeners = new Set<StateListener>();

  /**
   * Devuelve una copia del estado actual.
   */
  getState(): ApplicationStateSnapshot {
    return {
      ...this.state,
    };
  }

  /**
   * Indica si existe una sesión autenticada.
   */
  isAuthenticated(): boolean {
    return this.state.authenticated;
  }

  /**
   * Devuelve la sesión actual.
   */
  currentSession(): AuthSession | null {
    return this.state.session;
  }

  /**
   * Actualiza el estado tras un login exitoso.
   */
  login(session: AuthSession): void {
    this.state = {
      authenticated: true,
      session,
    };

    this.notify();
  }

  /**
   * Limpia completamente el estado.
   */
  logout(): void {
    this.state = {
      authenticated: false,
      session: null,
    };

    this.notify();
  }

  /**
   * Suscribe un listener a los cambios del estado.
   * Devuelve una función para cancelar la suscripción.
   */
  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);

    return () => this.unsubscribe(listener);
  }

  /**
   * Elimina un listener.
   */
  unsubscribe(listener: StateListener): void {
    this.listeners.delete(listener);
  }

  /**
   * Notifica a todos los suscriptores.
   */
  private notify(): void {
    const snapshot = this.getState();

    this.listeners.forEach(listener => listener(snapshot));
  }
}