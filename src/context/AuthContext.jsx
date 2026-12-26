import { createContext, useContext, useMemo, useState } from "react";
import api from "../lib/api";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("krikbuzz-user"));
    } catch {
      return null;
    }
  });
  async function login(email, password) {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("krikbuzz-token", data.token);
    localStorage.setItem("krikbuzz-user", JSON.stringify(data.user));
    setUser(data.user);
  }
  async function signup(name, email, password) {
    const { data } = await api.post("/auth/signup", { name, email, password });
    localStorage.setItem("krikbuzz-token", data.token);
    localStorage.setItem("krikbuzz-user", JSON.stringify(data.user));
    setUser(data.user);
  }
  function logout() {
    localStorage.removeItem("krikbuzz-token");
    localStorage.removeItem("krikbuzz-user");
    setUser(null);
  }
  const value = useMemo(() => ({ user, login, signup, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
