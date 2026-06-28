import { ApplicationState } from "../../background/application-state";

import { BrowserFactory } from "../browser/browser-factory";

import { BackendApi } from "../backend/backend-api";

import { ActivityTrackingApi } from "../backend/activity-tracking-api";

import { TrackingManager } from "../../background/runtime/tracking/tracking-manager";

import { RuntimeManager } from "../../background/runtime/runtime-manager";

export class BackgroundContainer {

    public readonly browserStorage;

    public readonly backendApi: BackendApi;

    public readonly activityTrackingApi: ActivityTrackingApi;

    public readonly applicationState: ApplicationState;

    public readonly trackingManager: TrackingManager;

    public readonly runtimeManager: RuntimeManager;

    constructor() {

        const browser = BrowserFactory.create();

        this.browserStorage = browser.storage;

        this.backendApi = new BackendApi(
            "http://localhost:8083"
        );

        this.activityTrackingApi =
            new ActivityTrackingApi(
                this.backendApi
            );

        this.applicationState =
            new ApplicationState();

        this.trackingManager =
            new TrackingManager(
                this.activityTrackingApi
            );

        this.runtimeManager =
            new RuntimeManager(
                this.trackingManager
            );

    }

}

export const container = new BackgroundContainer();