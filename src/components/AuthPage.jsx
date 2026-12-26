import { useState } from "react";
import { useAuth } from "../context/AuthContext";
export default function AuthPage() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await login(email, password);
      else await signup(name, email, password);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="min-h-screen grid place-items-center p-5">
      <div className="panel w-full max-w-md p-7">
        <div className="text-center mb-7">
          <div className="text-4xl mb-2">🏏</div>
          <h1 className="text-3xl font-black">
            Krikbuzz <span className="green">Live</span>
          </h1>
          <p className="muted mt-2">Every ball. Every fan. One live centre.</p>
        </div>
        <div className="flex gap-2 mb-5">
          <button
            className={`tab flex-1 ${mode === "login" ? "active" : ""}`}
            onClick={() => setMode("login")}
          >
            Login
          </button>
          <button
            className={`tab flex-1 ${mode === "signup" ? "active" : ""}`}
            onClick={() => setMode("signup")}
          >
            Create account
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <input
              className="field"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}
          <input
            className="field"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="field"
            type="password"
            minLength="8"
            placeholder="Password (8+ characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && (
            <p role="alert" className="text-red-300 text-sm">
              {error}
            </p>
          )}
          <button className="btn w-full" disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Login"
                : "Create account"}
          </button>
        </form>
        <p className="muted text-xs text-center mt-5">
          Admin access is assigned to the configured ADMIN_EMAIL during signup.
        </p>
      </div>
    </main>
  );
}
