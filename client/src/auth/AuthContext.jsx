import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { login as loginRequest, register as registerRequest } from "../api/auth.js";
import { setAuthToken, setUnauthorizedHandler } from "../api/request.js";

const sessionKey = "reading-list-session";
const AuthContext = createContext(null);

function readSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(sessionKey));

    if (
      typeof saved?.token === "string" &&
      saved.token &&
      typeof saved.user?.id === "string" &&
      typeof saved.user.email === "string" &&
      ["user", "admin"].includes(saved.user.role)
    ) {
      return { token: saved.token, user: saved.user };
    }
  } catch {
    // An invalid or unavailable stored session starts signed out.
  }

  return null;
}

function writeSession(session) {
  try {
    if (session) {
      localStorage.setItem(sessionKey, JSON.stringify(session));
    } else {
      localStorage.removeItem(sessionKey);
    }
  } catch {
    // The current tab can still use the session if storage is unavailable.
  }
}

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState("");

  const endSession = useCallback((message = "") => {
    setAuthToken(null);
    writeSession(null);
    setSession(null);
    setNotice(message);
  }, []);

  useEffect(() => {
    const saved = readSession();
    setAuthToken(saved?.token ?? null);
    const unregister = setUnauthorizedHandler(() => {
      endSession("Your session has expired. Please sign in again.");
    });

    setSession(saved);
    setReady(true);

    return unregister;
  }, [endSession]);

  async function login(email, password) {
    const { token, user } = await loginRequest({ email, password });
    const nextSession = { token, user };

    setAuthToken(token);
    writeSession(nextSession);
    setSession(nextSession);
    setNotice("");
  }

  function register(email, password) {
    return registerRequest({ email, password });
  }

  function logout() {
    endSession();
  }

  if (!ready) {
    return <p>Loading session…</p>;
  }

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? null,
      token: session?.token ?? null,
      notice,
      login,
      register,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const auth = useContext(AuthContext);

  if (!auth) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return auth;
}
