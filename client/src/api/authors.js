import { request } from "./request.js";

export function getAuthors(signal) {
  return request("/authors", { signal });
}

export function createAuthor(author) {
  return request("/authors", { method: "POST", body: author });
}

export function deleteAuthor(id) {
  return request(`/authors/${id}`, { method: "DELETE" });
}

export function updateAuthor(id, changes) {
  return request(`/authors/${id}`, { method: "PATCH", body: changes });
}
