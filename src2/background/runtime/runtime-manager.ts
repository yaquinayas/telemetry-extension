import {RuntimeMessageType} from "../../shared/runtime/messages";
import { TrackingManager } from "./tracking/tracking-manager";
export class RuntimeManager {
    
    private started = false;

    constructor(

        private readonly trackingManager: TrackingManager

    ) {}

    async start(): Promise<void> {

        if (this.started) {
            return;
        }

        this.started = true;

        this.registerListeners();

        console.info("[Runtime] Started");

    }

    async stop(): Promise<void> {

        if (!this.started) {
            return;
        }

        this.started = false;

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

                        void this.trackingManager.stop(message.token);

                        break;

                }

            }

        );
        console.log("[Background] Listener registrado");

    }

}