import { BrowserApiImpl } from "./impl/browser-api-impl";
console.log("Inicializando browser factory");

/* export class BrowserFactory {

    private static readonly browser = new BrowserApiImpl();

    static create(): BrowserApiImpl {

        return this.browser;

    }

}*/
//alternativa de exportacion unica instancia
export const browserApi = new BrowserApiImpl();