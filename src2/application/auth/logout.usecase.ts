import type { AuthRepository } from "../../core/auth/repositories/auth.repository";
import {RuntimeMessageType} from  "../../shared/runtime/messages";
import { ApplicationState } from "../../background/application-state";
import type { BrowserApiImpl } from "../../infrastructure/browser/impl/browser-api-impl";

export class LogoutUseCase {

    constructor(
        private readonly authRepository: AuthRepository,
        private readonly applicationState: ApplicationState,
        private readonly browserApi: BrowserApiImpl
    ) { }

    async execute(): Promise<void> {
        
        await this.authRepository.logout();

        this.applicationState.logout();

        try{
            const response = await this.browserApi.runtime.sendMessage(
                {type: RuntimeMessageType.LOGOUT}

            )
        }catch (error) {
             console.error("[Popup] Error logout:", error);
        }
    }

}