export interface TelemetryEvent {
  occurred_at: string
  event_type: string
  application_name: string
  url?: string
  domain?: string
}