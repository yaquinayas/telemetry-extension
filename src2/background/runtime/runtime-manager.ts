import type { AuthSession } from "../../core/auth/models/auth-session";
import type { ChromeStorage } from "../../infrastructure/browser/chrome/chrome-storage";
import {RuntimeMessageType} from "../../shared/runtime/messages";
import { TrackingManager } from "./tracking/tracking-manager";
import { TELEMETRY_DEFINITION_ID } from "../../config/config";
import { ApplicationState } from "../application-state";
import { AuthRepositoryImpl } from "../../infrastructure/backend/repositories/auth.repository.impl";

export class RuntimeManager {
    
    private started = false;

    constructor(

        private readonly trackingManager: TrackingManager,
        private readonly storage: ChromeStorage,
    ) {}

    async start(): Promise<void> {

        if (this.started) {
            return;
        }

        this.started = true;

        this.registerListeners();
        //validacion de session activa
        const session = await this.storage.get<AuthSession>("session");
        console.log("session guardada: ",  session);
        console.log("typeof get session", typeof session);
        if(session?.session?.teacherId === undefined){return}

        console.log("teacher id: ", session.session.teacherId);
        if(session){
            
            await this.trackingManager.start(
                session.session.accessToken,
                session.session.teacherId,
                TELEMETRY_DEFINITION_ID
            )
        } ;
        console.info("[Runtime] Started");

    }

    async stop(): Promise<void> {
        const session = await this.storage.get<AuthSession>("session");
        if (!this.started) {
            return;
        }

        this.started = false;
        this.trackingManager.stop(
            session.session.accessToken,
            session.session.teacherId,
            TELEMETRY_DEFINITION_ID
        );
        console.info("[Runtime] Stopped");

    }

    isRunning(): boolean {

        return this.started;

    }

    private registerListeners(): void {
        console.log("[Background] Registrando listener...");
        chrome.runtime.onMessage.addListener(
            
            (message) => {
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

                }

            }

        );
        console.log("[Background] Listener registrado");

    }   

}