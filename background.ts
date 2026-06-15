import { CONFIG } from "./config/config"
import { sendBatch } from "./api/telemetry-api"

import type { TelemetryEvent } from "./models/telemetry-event"

const buffer: TelemetryEvent[] = []

let lastUrl: string | null = null

function addEvent(event: TelemetryEvent) {

  buffer.push(event)

  console.log(
    "[Telemetry] Event added",
    event
  )
}

function createPageChangedEvent(
  url: string
): TelemetryEvent {

  return {
    occurred_at: new Date().toISOString(),
    event_type: "PAGE_CHANGED",
    application_name: CONFIG.applicationName,
    url,
    domain: new URL(url).hostname
  }
}

chrome.tabs.onActivated.addListener(
  async (activeInfo) => {

    const tab = await chrome.tabs.get(
      activeInfo.tabId
    )

    if (!tab.url) {
      return
    }

    if (tab.url === lastUrl) {
      return
    }

    lastUrl = tab.url

    addEvent(
      createPageChangedEvent(tab.url)
    )
  }
)

chrome.tabs.onUpdated.addListener(
  (_tabId, changeInfo, tab) => {

    if (changeInfo.status !== "complete") {
      return
    }

    if (!tab.url) {
      return
    }

    if (tab.url === lastUrl) {
      return
    }

    lastUrl = tab.url

    addEvent(
      createPageChangedEvent(tab.url)
    )
  }
)

async function flushEvents() {

  if (buffer.length === 0) {
    return
  }

  const events = [...buffer]

  try {

    await sendBatch({
      teacher_id: CONFIG.teacherId,
      events
    })

    buffer.length = 0

    console.log(
      `[Telemetry] Sent ${events.length} events`
    )

  } catch (error) {

    console.error(
      "[Telemetry] Batch failed",
      error
    )
  }
}

setInterval(
  flushEvents,
  CONFIG.flushIntervalMs
)