import type { AuthSession } from "../../core/auth/models/auth-session";
//import type { ChromeStorage } from "../../infrastructure/browser/chrome/chrome-storage";
import { browserApi } from "../../infrastructure/browser/browser-api";
import {RuntimeMessageType} from "../../shared/runtime/messages";
import { TrackingManager } from "./tracking/tracking-manager";
import { BROWSER_NAME, TELEMETRY_DEFINITION_ID } from "../../config/config";
import { ApplicationState } from "../application-state";
import { AuthRepositoryImpl } from "../../infrastructure/backend/repositories/auth.repository.impl";

export class RuntimeManager {
    
    private started = false;

    constructor(

        private readonly trackingManager: TrackingManager,
        ) {}

    async start(): Promise<void> {

        if (this.started) {
            return;
        }

        this.started = true;

        this.registerListeners();
        //validacion de session activa
        const session = await browserApi.storage.get<AuthSession>("session");
        console.log("session guardada: ",  session);
        console.log("typeof get session", typeof session);
        if(session?.teacherId === undefined){return}

        console.log("teacher id: ", session.teacherId);
        if(session){
            
            await this.trackingManager.start(
                session.accessToken,
                session.teacherId,
                TELEMETRY_DEFINITION_ID
            )
        } ;
        console.info("[Runtime] Started");

    }

    async stop(): Promise<void> {
        const session = await browserApi.storage.get<AuthSession>("session");
        if (!this.started) {
            return;
        }

        this.started = false;
        this.trackingManager.stop(
            session.accessToken,
            session.teacherId,
            TELEMETRY_DEFINITION_ID
        );
        console.info("[Runtime] Stopped");

    }

    isRunning(): boolean {

        return this.started;

    }

    private registerListeners(): void {

    console.log("[Background] Registrando listener...");

    browserApi.runtime.addOnMessageListener((message, sender) => {
        
        console.log("[Background] Mensaje recibido", message);

        switch (message.type) {

            case RuntimeMessageType.LOGIN_SUCCESS:

                void this.trackingManager.start(
                    message.token,
                    message.teacherId,
                    message.telemetryDefinitionId
                );

                break;

            case RuntimeMessageType.LOGOUT:

                void this.trackingManager.stop(
                    message.token,
                    message.teacherId,
                    message.telemetryDefinitionId
                );

                break;
            case RuntimeMessageType.USER_ACTIVITY:
                
                void this.trackingManager.notifyUserAct();

                break;

            case RuntimeMessageType.CLICK: {
                const url = message.url || sender.tab?.url || "";
                let domain: string | undefined;

                try {
                    domain = new URL(url).hostname;
                } catch {
                    domain = undefined;
                }

                this.trackingManager.recordActivity({
                    event_type: "CLICK",
                    occurred_at: message.occurredAt,
                    tabId: sender.tab?.id,
                    url,
                    domain,
                    application_name: BROWSER_NAME,
                    metadata_json: {
                        tag_name: message.tagName,
                        classes: message.classes
                    }
                });

                break;
            }
            
        }

    });

    console.log("[Background] Listener registrado");
}

}
