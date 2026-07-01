import { ApplicationState } from "../../background/application-state";

import { BrowserFactory } from "../browser/browser-factory";

import { BackendApi } from "../backend/backend-api";

import { AuthRepositoryImpl } from "../backend/repositories/auth.repository.impl";

import { LoginUseCase } from "../../application/auth/login.usecase";
import { LogoutUseCase } from "../../application/auth/logout.usecase";
import { GetCurrentSessionUseCase } from "../../application/session/get-current-session.usecase";
import { AUTH_BACKEND } from "../../config/config";

export class PopupContainer {

    public readonly browserStorage;

    public readonly backendApi: BackendApi;

    public readonly applicationState: ApplicationState;

    public readonly authRepository: AuthRepositoryImpl;

    public readonly loginUseCase: LoginUseCase;

    public readonly logoutUseCase: LogoutUseCase;

    public readonly getCurrentSessionUseCase: GetCurrentSessionUseCase;

    constructor() {

        const browser = BrowserFactory.create();

        this.browserStorage = browser.storage;

        this.backendApi = new BackendApi(
            AUTH_BACKEND
        );

        this.applicationState = new ApplicationState();

        this.authRepository = new AuthRepositoryImpl(
            this.backendApi,
            this.browserStorage
        );

        this.loginUseCase = new LoginUseCase(
            this.authRepository,
            this.applicationState
        );

        this.logoutUseCase = new LogoutUseCase(
            this.authRepository,
            this.applicationState
        );

        this.getCurrentSessionUseCase =
            new GetCurrentSessionUseCase(
                this.authRepository,
                this.applicationState
            );

    }

}

export const container = new PopupContainer();