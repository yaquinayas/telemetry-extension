import { PopupState } from "../models/popup-state"
import type { DashboardViewModel } from "./dashboard.viewmodel"

export interface PopupViewModel {

    state: PopupState

    dashboard?: DashboardViewModel

}