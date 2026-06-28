import type { AuthSession } from "../../core/auth/models/auth-session";
import type { AuthRepository } from "../auth/ports/auth.repository";
import { ApplicationStateManager } from "../../background/application-state";

export class GetCurrentSessionUseCase {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly applicationState: ApplicationStateManager
  ) {}

  async execute(): Promise<AuthSession | null> {
    // 1. ¿Ya existe una sesión en memoria?
    const currentSession = this.applicationState.currentSession();

    if (currentSession) {
      return currentSession;
    }

    // 2. Consultar el almacenamiento mediante el repositorio
    const storedSession = await this.authRepository.getCurrentSession();

    // 3. Si existe, restaurar el estado en memoria
    if (storedSession) {
      this.applicationState.login(storedSession);
      return storedSession;
    }

    // 4. No existe ninguna sesión
    return null;
  }
}