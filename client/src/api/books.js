const apiUrl = import.meta.env.VITE_API_URL;

async function request(path, { method = "GET", body, signal } = {}) {
  const options = { method, signal };

  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${apiUrl}${path}`, options);

  if (response.status === 204) {
    return;
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error ?? `Request failed (${response.status})`);
  }

  return response.json();
}

export function getBooks(filters = {}, signal) {
  const query = new URLSearchParams();

  for (const [name, value] of Object.entries(filters)) {
    if (value !== "" && value !== undefined) {
      query.set(name, value);
    }
  }

  const queryString = query.toString();
  const path = queryString ? `/books?${queryString}` : "/books";
  return request(path, { signal });
}

export function getStats(signal) {
  return request("/stats", { signal });
}

export function createBook(book) {
  return request("/books", { method: "POST", body: book });
}

export function replaceBook(id, book) {
  return request(`/books/${id}`, { method: "PUT", body: book });
}

export function updateBook(id, changes) {
  return request(`/books/${id}`, { method: "PATCH", body: changes });
}

export function deleteBook(id) {
  return request(`/books/${id}`, { method: "DELETE" });
}