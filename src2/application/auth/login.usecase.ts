import type {
    AuthRepository,
    LoginRequest
} from "../../core/auth/repositories/auth.repository";
import { RuntimeMessageType } from "../../shared/runtime/messages";
import { ApplicationState } from "../../background/application-state";
import { TELEMETRY_DEFINITION_ID } from "../../config/config"
import type { BrowserApiImpl } from "../../infrastructure/browser/impl/browser-api-impl";

export class LoginUseCase {

    constructor(
        private readonly authRepository: AuthRepository,
        private readonly applicationState: ApplicationState,
        private readonly browserApi: BrowserApiImpl
    ) {}

    async execute(
        request: LoginRequest
    ): Promise<void> {

        const session =
            await this.authRepository.login(request);

        await this.authRepository.saveSession(session);

        this.applicationState.login(session);
        console.log("[Popup] Enviando LOGIN_SUCCESS");
        
        try{
           const response = await this.browserApi.runtime.sendMessage(
            {

                type: RuntimeMessageType.LOGIN_SUCCESS,

                token: session.accessToken,

                teacherId: session.teacherId,

                telemetryDefinitionId: TELEMETRY_DEFINITION_ID

            }
           )
        
        }catch (error) {
            console.error("[Popup] Error:", error);
        }
        
    }

}