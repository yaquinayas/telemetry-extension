import type { TelemetryEvent } from "./telemetry-event"

export interface BatchRequest {
  teacher_id: string
  events: TelemetryEvent[]
}