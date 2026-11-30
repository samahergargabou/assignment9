const apiUrl = import.meta.env.VITE_API_URL;

export async function request(path, {
  method = "GET",
  body,
  signal,
  includeHeaders = false,
} = {}) {
  const options = { method, signal };

  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${apiUrl}${path}`, options);

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const message = error?.error ?? `Request failed (${response.status})`;
    const details = Array.isArray(error?.details) ? error.details : [];
    throw new Error([message, ...details].join(" — "));
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();
  return includeHeaders ? { data, headers: response.headers } : data;
}