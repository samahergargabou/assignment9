import { request } from "./request.js";

export function login(credentials) {
  return request("/auth/login", {
    method: "POST",
    body: credentials,
    authenticated: false,
  });
}

export function register(credentials) {
  return request("/auth/register", {
    method: "POST",
    body: credentials,
    authenticated: false,
  });
}

export function getMe(signal) {
  return request("/me", { signal });
}
