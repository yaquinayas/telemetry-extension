import type {
    AuthRepository,
    LoginRequest
} from "../../core/auth/repositories/auth.repository";
import { RuntimeMessageType } from "../../shared/runtime/messages";
import { ApplicationState } from "../../background/application-state";
import { TELEMETRY_DEFINITION_ID } from "../../config/config"

export class LoginUseCase {

    constructor(
        private readonly authRepository: AuthRepository,
        private readonly applicationState: ApplicationState
    ) {}

    async execute(
        request: LoginRequest
    ): Promise<void> {

        const session =
            await this.authRepository.login(request);

        await this.authRepository.saveSession(session);

        this.applicationState.login(session);
        console.log("[Popup] Enviando LOGIN_SUCCESS");
        
        chrome.runtime.sendMessage(

            {

                type: RuntimeMessageType.LOGIN_SUCCESS,

                token: session.accessToken,

                teacherId: session.teacherId,

                telemetryDefinitionId: TELEMETRY_DEFINITION_ID

            },

            (response) => {

                if (chrome.runtime.lastError) {

                    console.error(

                        "[Popup] Error:",

                        chrome.runtime.lastError.message

                    );

                    return;

                }

                console.log("[Popup] Respuesta:", response);

            }

        );

        console.log("[Popup] Mensaje enviado");
    }

}