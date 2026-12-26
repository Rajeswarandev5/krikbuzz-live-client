import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  Activity,
  LogOut,
  MessageCircle,
  Brain,
  Trophy,
  Radio,
  Send,
  RefreshCw,
} from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
export default function Dashboard() {
  const { user, logout } = useAuth();
  const [balls, setBalls] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [chats, setChats] = useState([]);
  const [tab, setTab] = useState("feed");
  const [chatText, setChatText] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [prediction, setPrediction] = useState("6-10");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const socketRef = useRef(null);
  const lastSeq = useRef(0);
  async function load() {
    try {
      const [b, l, c] = await Promise.all([
        api.get("/matches/demo/balls?since=0"),
        api.get("/matches/demo/leaderboard"),
        api.get("/matches/demo/chat"),
      ]);
      setBalls(b.data.balls);
      lastSeq.current = b.data.balls.at(-1)?.seq || 0;
      setLeaderboard(l.data.leaderboard);
      setChats(c.data.chats);
    } catch (e) {
      setMessage(e.response?.data?.message || "Could not load match data");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let socket;
    let cancelled = false;
    (async () => {
      await load();
      if (cancelled || !localStorage.getItem("krikbuzz-token")) return;
      socket = io(SOCKET_URL, {
        path: "/ws",
        transports: ["websocket"],
        auth: { token: localStorage.getItem("krikbuzz-token") },
        query: { matchId: "demo", since: String(lastSeq.current) },
      });
      socketRef.current = socket;
      socket.on("connect", () => setConnected(true));
      socket.on("disconnect", () => setConnected(false));
      socket.on("ball", (event) => {
        if (event.seq <= lastSeq.current) return;
        lastSeq.current = event.seq;
        setBalls((prev) => [...prev, event].slice(-300));
      });
      socket.on("commentary", (event) =>
        setBalls((prev) =>
          prev.map((b) =>
            b.seq === event.seq ? { ...b, commentary: event.commentary } : b,
          ),
        ),
      );
      socket.on("chat", (chat) =>
        setChats((prev) => [...prev, chat].slice(-100)),
      );
      socket.on("over-complete", () =>
        api
          .get("/matches/demo/leaderboard")
          .then(({ data }) => setLeaderboard(data.leaderboard))
          .catch(() => {}),
      );
      socket.on("connect_error", (err) => setMessage(err.message));
    })();
    return () => {
      cancelled = true;
      socket?.disconnect();
    };
  }, []);
 
const stats = useMemo(() => {
  const currentInnings = Math.max(
    1,
    ...balls.map((b) => Number(b.innings) || 1)
  );

  // Only accept deliveries belonging to a valid 20-over innings
  const inningsBalls = balls.filter(
    (b) =>
      Number(b.innings) === currentInnings &&
      Number(b.over) >= 0 &&
      Number(b.over) < 20 &&
      Number(b.ball) >= 1 &&
      Number(b.ball) <= 6
  );

  const runs = inningsBalls.reduce(
    (sum, b) =>
      sum + Number(b.runs || 0) + Number(b.extraRuns || 0),
    0
  );

  const wickets = inningsBalls.filter((b) => b.wicket).length;

  const legal = Math.min(
    120,
    inningsBalls.filter((b) => b.legal).length
  );

  return {
    innings: currentInnings,
    runs,
    wickets,
    legal,
    overs: `${Math.floor(legal / 6)}.${legal % 6}`,
    rr: legal ? (runs / (legal / 6)).toFixed(2) : "0.00",
  };
}, [balls]);

 
  const recent = balls.slice(-12).reverse();
  async function sendChat(e) {
    e.preventDefault();
    if (!chatText.trim()) return;
    setBusy(true);
    setMessage("");
    try {
      const { data } = await api.post("/matches/demo/chat", { text: chatText });
      setChats((prev) => [...prev, data.chat]);
      setChatText("");
    } catch (err) {
      setMessage(err.response?.data?.message || "Unable to send message");
    } finally {
      setBusy(false);
    }
  }
  async function ask(e) {
    e.preventDefault();
    if (!question.trim()) return;
    setBusy(true);
    setAnswer("");
    try {
      const { data } = await api.post("/matches/demo/ask", { question });
      setAnswer(data.answer);
    } catch (err) {
      setAnswer(err.response?.data?.message || "Unable to answer right now");
    } finally {
      setBusy(false);
    }
  }
  async function predict() {
    setBusy(true);
    setMessage("");
    try {
      await api.post("/matches/demo/predictions", {
        innings: stats.innings,
        over: targetOver,
        bucket: prediction,
      });
      setMessage("Prediction submitted!");
    } catch (err) {
      setMessage(err.response?.data?.message || "Prediction failed");
    } finally {
      setBusy(false);
    }
  }
  async function refreshLeaderboard() {
    try {
      const { data } = await api.get("/matches/demo/leaderboard");
      setLeaderboard(data.leaderboard);
    } catch {}
  }
  const targetOver = stats.legal === 0 ? 0 : Math.ceil(stats.legal / 6);
  return (
    <div className="min-h-screen">
      <header className="border-b border-emerald-900/70 bg-[#091910]/90 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏏</span>
            <div>
              <div className="font-black text-lg">
                Krikbuzz <span className="green">Live</span>
              </div>
              <div className="text-[10px] muted tracking-widest">
                THE FAN MATCH CENTRE
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-sm muted">
              {user?.name} · {user?.role}
            </span>
            <span className="pill flex items-center gap-1">
              {" "}
              <span
                className={`w-2 h-2 rounded-full ${connected ? "bg-green-400" : "bg-red-400"}`}
              />
              {connected ? "LIVE" : "RECONNECTING"}
            </span>
            <button
              onClick={logout}
              aria-label="Log out"
              className="text-slate-300"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-4 md:p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="muted text-xs uppercase tracking-widest">
              T20 · DEMO MATCH
            </p>
            <h1 className="text-2xl md:text-3xl font-black mt-1">
              India <span className="muted text-lg">vs</span> Australia
            </h1>
          </div>
          <span className="pill text-emerald-300">● IN PROGRESS</span>
        </div>
        <section className="panel p-5 md:p-7 mb-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="muted text-sm">
                {stats.innings === 1 ? "INDIA" : "AUSTRALIA"} ·{" "}
                {stats.innings === 1
                  ? "1ST"
                  : stats.innings === 2
                    ? "2ND"
                    : `${stats.innings}TH`}{" "}
                INNINGS
              </p>
              <div className="text-5xl md:text-6xl font-black tracking-tight mt-2">
                {stats.runs}
                <span className="text-emerald-400">/{stats.wickets}</span>
              </div>
              <p className="muted mt-2">
                Overs <b className="text-white">{stats.overs}</b> / 20{" "}
                <span className="mx-2">·</span> Run rate{" "}
                <b className="text-white">{stats.rr}</b>
              </p>
            </div>
            <div className="text-right">
              <div className="pill inline-flex items-center gap-1 text-red-300">
                <Radio size={13} /> LIVE
              </div>
              <p className="muted text-xs mt-3">Ball-by-ball updates</p>
              <p className="green font-bold text-sm">
                Sequence #{lastSeq.current}
              </p>
            </div>
          </div>
          <div className="border-t border-emerald-900/70 mt-5 pt-4">
            <p className="muted text-xs mb-3">RECENT DELIVERIES</p>
            <div className="flex flex-wrap gap-2">
              {recent.length ? (
                recent.map((b) => (
                  <div
                    key={b.seq}
                    title={b.commentary || `Ball ${b.over}.${b.ball}`}
                    className={`ball ${b.wicket ? "!bg-red-950 !border-red-500 !text-red-200" : b.runs === 4 || b.runs === 6 ? "!bg-emerald-900 !border-emerald-400" : ""}`}
                  >
                    {b.wicket ? "W" : b.extraType || b.runs}
                  </div>
                ))
              ) : (
                <span className="muted text-sm">
                  Waiting for the first delivery…
                </span>
              )}
            </div>
          </div>
        </section>
        {message && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-emerald-800 bg-emerald-950/60 p-3 text-sm"
          >
            {message}
          </div>
        )}
        <nav
          className="flex gap-1 overflow-x-auto mb-5"
          aria-label="Match sections"
        >
          {[
            ["feed", "Ball feed", Activity],
            ["predict", "Predict", Trophy],
            ["chat", "Fan chat", MessageCircle],
            ["ask", "Ask the match", Brain],
            ["leaderboard", "Leaderboard", Trophy],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`tab flex items-center gap-2 whitespace-nowrap ${tab === id ? "active" : ""}`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>
        {tab === "feed" && (
          <section className="panel p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg">Ball-by-ball commentary</h2>
              <button
                onClick={load}
                className="muted flex gap-1 items-center text-sm"
              >
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
            {loading ? (
              <p className="muted">Loading deliveries…</p>
            ) : balls.length === 0 ? (
              <p className="muted">
                No deliveries yet. The simulator will start shortly.
              </p>
            ) : (
              <div className="space-y-3">
                {[...balls]
                  .reverse()
                  .slice(0, 40)
                  .map((b) => (
                    <article
                      key={b.seq}
                      className="flex gap-3 border-b border-emerald-950 pb-3"
                    >
                      <div
                        className={`ball shrink-0 ${b.wicket ? "!bg-red-950 !border-red-500" : ""}`}
                      >
                        {b.wicket ? "W" : b.runs}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          Over {b.over + 1}.{b.ball} ·{" "}
                          {b.wicket ? "Wicket" : `${b.runs} run(s)`}
                        </p>
                        <p className="text-sm muted mt-1">
                          {b.commentary || "Generating AI commentary…"}
                        </p>
                      </div>
                      <span className="ml-auto text-xs muted">#{b.seq}</span>
                    </article>
                  ))}
              </div>
            )}
          </section>
        )}
        {tab === "predict" && (
          <section className="panel p-5">
            <h2 className="text-lg font-bold mb-2">Predict the next over</h2>
            <p className="muted text-sm mb-4">
              Choose the total runs bucket before the over begins. Exact bucket
              earns 10 points; adjacent bucket earns 3.
            </p>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {["0-5", "6-10", "11+"].map((v) => (
                <button
                  key={v}
                  onClick={() => setPrediction(v)}
                  className={`p-4 rounded-xl border font-black ${prediction === v ? "bg-emerald-900 border-emerald-400 text-emerald-200" : "bg-[#0b1b13] border-emerald-950"}`}
                >
                  {v}
                  <span className="block text-xs font-normal muted mt-1">
                    runs
                  </span>
                </button>
              ))}
            </div>
            <button className="btn" disabled={busy} onClick={predict}>
              Submit prediction for over {targetOver + 1}
            </button>
            <p className="muted text-xs mt-3">
              Predictions are one per fan per over and lock when the first ball
              is delivered.
            </p>
          </section>
        )}
        {tab === "chat" && (
          <section className="panel p-5">
            <h2 className="font-bold text-lg mb-4">Fan chat</h2>
            <div
              className="h-72 overflow-y-auto space-y-3 mb-4"
              aria-live="polite"
            >
              {chats.length ? (
                chats.map((c, i) => (
                  <div key={c._id || i} className="bg-[#0b1b13] rounded-xl p-3">
                    <p className="text-xs green font-bold">
                      {c.userName || "Fan"}
                    </p>
                    <p className="text-sm mt-1">{c.text}</p>
                  </div>
                ))
              ) : (
                <p className="muted text-sm">
                  No messages yet. Start the conversation!
                </p>
              )}
            </div>
            <form onSubmit={sendChat} className="flex gap-2">
              <input
                className="field"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                maxLength="500"
                placeholder="Cheer for your team…"
                aria-label="Chat message"
              />
              <button
                className="btn"
                disabled={busy || !chatText.trim()}
                aria-label="Send message"
              >
                <Send size={18} />
              </button>
            </form>
            <p className="muted text-xs mt-2">
              Maximum 5 messages per 10 seconds. Abusive messages are blocked.
            </p>
          </section>
        )}
        {tab === "ask" && (
          <section className="panel p-5">
            <div className="flex items-center gap-2 mb-2">
              <Brain className="green" />
              <h2 className="font-bold text-lg">Ask the match</h2>
            </div>
            <p className="muted text-sm mb-4">
              Ask a question about recorded match data. Answers are grounded in
              the scorecard.
            </p>
            <form onSubmit={ask} className="flex flex-col sm:flex-row gap-2">
              <input
                className="field"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Who is the top scorer?"
              />
              <button className="btn" disabled={busy || !question.trim()}>
                Ask AI
              </button>
            </form>
            {answer && (
              <div className="mt-4 bg-[#0b1b13] border border-emerald-900 rounded-xl p-4">
                <p className="text-xs green font-bold mb-2">MATCH ASSISTANT</p>
                {answer}
              </div>
            )}
          </section>
        )}
        {tab === "leaderboard" && (
          <section className="panel p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg">Fan leaderboard</h2>
              <button className="muted text-sm" onClick={refreshLeaderboard}>
                Refresh
              </button>
            </div>
            {leaderboard.length ? (
              leaderboard.map((r, i) => (
                <div
                  key={r.userId}
                  className="flex items-center gap-3 py-3 border-b border-emerald-950"
                >
                  <span className="w-8 text-center font-black green">
                    #{i + 1}
                  </span>
                  <span className="flex-1">{r.name}</span>
                  <b>{r.points} pts</b>
                </div>
              ))
            ) : (
              <p className="muted text-sm">
                No scored predictions yet. Be the first on the board!
              </p>
            )}
          </section>
        )}
        <footer className="text-center muted text-xs py-8">
          Krikbuzz Live · Demo match simulator · Keep the cricket spirit alive
          🏏
        </footer>
      </main>
    </div>
  );
}
