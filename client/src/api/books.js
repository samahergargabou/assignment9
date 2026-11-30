import { request } from "./request.js";

export async function getBooks(filters = {}, signal) {
  const query = new URLSearchParams();

  for (const [name, value] of Object.entries(filters)) {
    if (value !== "" && value !== undefined) {
      query.set(name, value);
    }
  }

  const queryString = query.toString();
  const path = queryString ? `/books?${queryString}` : "/books";
  const { data, headers } = await request(path, { signal, includeHeaders: true });

  return {
    books: data,
    total: Number(headers.get("X-Total-Count") ?? data.length),
  };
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