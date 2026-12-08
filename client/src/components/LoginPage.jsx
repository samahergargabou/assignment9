import { useState } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "../auth/AuthContext.jsx";

export default function LoginPage() {
  const { token, login, register, notice } = useAuth();
  const location = useLocation();
  const [registering, setRegistering] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  if (token) {
    return <Navigate to={location.state?.from ?? "/books"} replace />;
  }

  async function submit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const fields = new FormData(form);

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      if (registering) {
        await register(fields.get("email"), fields.get("password"));
        form.reset();
        setRegistering(false);
        setMessage("Account created. Sign in to continue.");
      } else {
        await login(fields.get("email"), fields.get("password"));
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function toggleMode() {
    setRegistering((current) => !current);
    setError("");
    setMessage("");
  }

  return (
    <main>
      <h1>Reading List</h1>
      <section aria-labelledby="auth-heading">
        <h2 id="auth-heading">{registering ? "Create an account" : "Sign in"}</h2>

        {notice && !registering && !message && <p role="status">{notice}</p>}
        {message && <p role="status">{message}</p>}

        <form key={registering ? "register" : "login"} onSubmit={submit}>
          <fieldset disabled={submitting}>
            <p>
              <label htmlFor="auth-email">Email</label>{" "}
              <input id="auth-email" name="email" type="email" autoComplete="email" required />
            </p>
            <p>
              <label htmlFor="auth-password">Password</label>{" "}
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={registering ? "new-password" : "current-password"}
                required
              />
            </p>
            <button type="submit">
              {submitting ? "Please wait…" : registering ? "Register" : "Sign in"}
            </button>
          </fieldset>
        </form>

        {error && <p role="alert">{error}</p>}

        <button type="button" onClick={toggleMode} disabled={submitting}>
          {registering ? "Already have an account? Sign in" : "New here? Create an account"}
        </button>
      </section>
    </main>
  );
}
