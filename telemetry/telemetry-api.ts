import { CONFIG } from "../config/config"

export interface StartTelemetrySessionResponse {
  session_id: string
  teacher_id: string
  telemetry_definition_id: string
  status: string
}

export async function startTelemetrySession(
  teacherId: string
): Promise<StartTelemetrySessionResponse> {

  const response = await fetch(
    `${CONFIG.telemetryApiBaseUrl}/telemetry_sessions/start`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        teacher_id: teacherId,

        telemetry_definition_id:
          CONFIG.telemetryDefinitionId,

        source: "Browser",

        context: {
          platform: CONFIG.platform,
          application: CONFIG.applicationName
        }
      })
    }
  )
  console.log(response)
  if (!response.ok) {

    throw new Error(
      `Start telemetry failed ${response.status}`
    )
  }
  
  return response.json()
}