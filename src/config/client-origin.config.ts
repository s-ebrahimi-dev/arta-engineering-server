export const allowedClientOrigins = (
  process.env.CLIENT_ORIGIN ?? "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export function isAllowedClientOrigin(origin: string): boolean {
  return allowedClientOrigins.includes(origin);
}
