type LogLevel = "error" | "warn" | "info";

interface LogEntry {
  level: LogLevel;
  message: string;
  service?: string;
  timestamp: string;
}

function createLogEntry(level: LogLevel, message: string, service?: string): LogEntry {
  return {
    level,
    message,
    service,
    timestamp: new Date().toISOString(),
  };
}

export function logError(message: string, service?: string): void {
  const entry = createLogEntry("error", message, service);
  console.error(JSON.stringify(entry));
}

export function logWarn(message: string, service?: string): void {
  const entry = createLogEntry("warn", message, service);
  console.warn(JSON.stringify(entry));
}
