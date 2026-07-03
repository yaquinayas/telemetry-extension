import type { AuthRepository } from "../../core/auth/repositories/auth.repository";
import {RuntimeMessageType} from  "../../shared/runtime/messages";
import { ApplicationState } from "../../background/application-state";

export class LogoutUseCase {

    constructor(
        private readonly authRepository: AuthRepository,
        private readonly applicationState: ApplicationState
    ) { }

    async execute(): Promise<void> {
        
        await this.authRepository.logout();

        this.applicationState.logout();

        await chrome.runtime.sendMessage({
            type: RuntimeMessageType.LOGOUT,
        });
    }

}