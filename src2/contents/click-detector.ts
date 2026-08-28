import browser from "webextension-polyfill";

import { RuntimeMessageType } from "../shared/runtime/messages";

function getClickedElement(event: MouseEvent): Element | null {
    const element = event.composedPath().find(
        (item): item is Element => item instanceof Element
    );

    return element ?? null;
}

function handleClick(event: MouseEvent): void {
    const element = getClickedElement(event);

    if (!element) {
        return;
    }

    void browser.runtime.sendMessage({
        type: RuntimeMessageType.CLICK,
        occurredAt: new Date().toISOString(),
        url: window.location.href,
        tagName: element.tagName.toLowerCase(),
        classes: Array.from(element.classList)
    }).catch(() => {
        // El documento puede cerrarse antes de que el background reciba el mensaje.
    });
}

document.addEventListener("click", handleClick, {
    capture: true,
    passive: true
});
