//Implementación para soportar acitividadd en safari
import browser from "webextension-polyfill";
import { RuntimeMessageType } from "../shared/runtime/messages";
import { TIME_DETECTION_NAV_SAFARI } from "../config/config";

const isSafari =
    navigator.userAgent.includes("Safari") &&
    !navigator.userAgent.includes("Chrome") &&
    !navigator.userAgent.includes("Chromium");

if (!isSafari) {
    
    console.log("[Content] Activity detector disabled (not Safari)");
    
} else {

    let lastSent = 0;

    function notifyActivity(): void {
        const now = Date.now();

        // máximo un mensaje por segundo
        if (now - lastSent < TIME_DETECTION_NAV_SAFARI) {
            return;
        }

        lastSent = now;
        
        browser.runtime.sendMessage({
            type: RuntimeMessageType.USER_ACTIVITY
        }).catch(() => {
            // Ignorar si el canal ya no existe (BFCache, recarga, etc.)
        });

    }

    document.addEventListener("mousemove", notifyActivity, { passive: true });
    document.addEventListener("mousedown", notifyActivity);
    document.addEventListener("keydown", notifyActivity);
    document.addEventListener("scroll", notifyActivity, { passive: true });
    document.addEventListener("touchstart", notifyActivity, { passive: true });

}