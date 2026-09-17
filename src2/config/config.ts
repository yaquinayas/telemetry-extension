export const NAME_APP = "TeacherApp";
const browserPatterns: [string, RegExp][] = [
    ["Edge", /Edg(?:e|A|iOS)?\//],
    ["Opera", /OPR\/|Opera\/|OPiOS\//],
    ["Firefox", /Firefox\/|FxiOS\//],
    ["Chromium", /Chromium\//],
    ["Chrome", /Chrome\/|CriOS\//],
    ["Safari", /Safari\//]
];
export const BROWSER_NAME = browserPatterns.find(
    ([, pattern]) => pattern.test(navigator.userAgent)
)?.[0] ?? "Unknown";
//flush interval to send events batch to backend in ms 30_000 -> 30 seg, 15min-> 900_000
export const FLUSH_INTERVAL = 900_000;
export const MAX_BATCH_EVENTS = 200;
export const MAX_BATCH_BYTES = 512 * 1024;
//idle in seconds to detect inactivity in chrome, must be >= 15. 10 min
export const IDLE_DETECTION_INTERVAL = 600;
export const TELEMETRY_DEFINITION_ID = "2f369e6c-81e9-4135-bac3-9730d14920b5";
//constante para safari. El script envia un evento cada x segundos al background
export const TIME_DETECTION_NAV_SAFARI = 1000;

//urls backend 192.168.1.2
export const AUTH_BACKEND = "http://localhost:8080";
export const TRACK_BACKEND = "http://localhost:8083";
