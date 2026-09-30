import { ApplicationState } from "../../background/application-state";

import { browserApi } from "../browser/browser-api";

import { BackendApi } from "../backend/backend-api";

import { ActivityTrackingApi } from "../backend/activity-tracking-api";

import { TrackingManager } from "../../background/runtime/tracking/tracking-manager";

import { RuntimeManager } from "../../background/runtime/runtime-manager";

import { TRACK_BACKEND } from "../../config/config"
import type { AuthRepositoryImpl } from "../backend/repositories/auth.repository.impl";

export class BackgroundContainer {

    public readonly browserStorage;

    public readonly backendApi: BackendApi;

    public readonly activityTrackingApi: ActivityTrackingApi;

    public readonly applicationState: ApplicationState;

    public readonly trackingManager: TrackingManager;

    public readonly runtimeManager: RuntimeManager;

    public readonly authRepo: AuthRepositoryImpl;

    constructor() {

        this.browserStorage = browserApi.storage;

        this.backendApi = new BackendApi(
            TRACK_BACKEND
        );

        this.activityTrackingApi =
            new ActivityTrackingApi(
                this.backendApi
            );

        this.applicationState =
            new ApplicationState();

        this.trackingManager =
            new TrackingManager(
                this.activityTrackingApi,
                this.browserStorage
            );

        this.runtimeManager =
            new RuntimeManager(
                this.trackingManager
    
            );

    }

}

export const container = new BackgroundContainer();
