const apiUrl = import.meta.env.VITE_API_URL;

let authToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  authToken = token;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;

  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

export async function request(path, {
  method = "GET",
  body,
  signal,
  includeHeaders = false,
  authenticated = true,
} = {}) {
  const sentToken = authenticated ? authToken : null;
  const headers = new Headers();
  const options = { method, signal, headers };

  if (sentToken) {
    headers.set("Authorization", `Bearer ${sentToken}`);
  }

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${apiUrl}${path}`, options);

  if (!response.ok) {
    if (response.status === 401 && sentToken && sentToken === authToken) {
      unauthorizedHandler?.();
    }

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
