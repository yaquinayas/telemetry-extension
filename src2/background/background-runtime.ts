import { container } from "../infrastructure/container/background-container";

console.info("[Background] INFO PERSONALIZADA Extension initialized");

// Inicializa el runtime de la extensión.
// El tracking comenzará cuando el usuario inicie sesión.
container.runtimeManager.start();