// Text that reaches Workers Logs is persisted and grouped by Workers Issues, so strip
// anything that can identify or authenticate a person before it is logged.
//
// Drizzle's query errors end with "params: <bound values>", which for session lookups
// is the bearer token itself. Better Auth logs those errors verbatim on its own.
const boundParams = /params: [^\n]*/g;
const emailLike = /[^\s@"'<>]+@[^\s@"'<>]+/g;

export function redact(text: unknown, max = 200): string {
  return String(text ?? "").replace(boundParams, "params: [redacted]").replace(emailLike, "[email]").slice(0, max);
}

function describe(value: unknown): string {
  if (value instanceof Error) {
    const cause = value.cause instanceof Error ? ` (cause: ${value.cause.name}: ${value.cause.message})` : "";
    return `${value.name}: ${value.message}${cause}`;
  }
  if (typeof value === "string") return value;
  try { return JSON.stringify(value); } catch { return String(value); }
}

/** The underlying error text, including its cause, safe to log. */
export function errorDetail(err: unknown, max = 300): string {
  return redact(describe(err), max);
}

type Level = "debug" | "info" | "warn" | "error";

/** Better Auth logger that writes one redacted JSON line per entry. */
export function authLog(level: Level, message: string, ...args: unknown[]): void {
  const line = JSON.stringify({ event: "auth_log", level, message: redact(message, 300), detail: args.length ? redact(args.map(describe).join(" | "), 500) : undefined });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
