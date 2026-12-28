export type User = { name: string; email: string };
export class ApiUnavailable extends Error {}
export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(data),
  });
  if (response.status === 204) return undefined as T;
  if (
    !response.headers.get("content-type")?.includes("application/json") ||
    response.status >= 500
  ) {
    throw new ApiUnavailable("Service unavailable. Please try again later.");
  }
  const json = await response
    .json()
    .catch(() => ({ error: "Server unavailable. Please retry." }));
  if (!response.ok) {
    if (response.status === 401 && path !== "login")
      window.dispatchEvent(new Event("signed-out"));
    throw new Error(json.error || "Please try again.");
  }
  return json;
}
