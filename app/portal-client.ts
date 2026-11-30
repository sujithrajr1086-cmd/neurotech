export async function portalFetch<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data: unknown = await response.json().catch(() => ({}));
  const failure = data && typeof data === "object" ? data as { error?: string; message?: string } : {};
  if (!response.ok) throw new Error(response.status === 429 ? "Too many attempts. Please wait a few minutes and try again." : failure.error || failure.message || "We couldn’t complete that request. Please try again.");
  return data as T;
}
