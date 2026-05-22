import { useState, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://meirbbqymathpfzvrgmo.supabase.co";
const SUPABASE_KEY = "sb_publishable_5Omqnsc3GEJ_1VS2ccvMcw_tdA5v6Gt";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const SESSION_KEY = "my-planner-session";

const api = async (path, method = "GET", body = null, token = SUPABASE_KEY) => {
  console.log(`[api] ${method} ${path}`, body ? { bodyPreview: String(body).slice(0, 200) } : {});
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${token || SUPABASE_KEY}`,
      "Content-Type": "application/json",
      Prefer: method === "POST" ? "return=representation" : undefined,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) { const e = await res.text(); throw new Error(e); }
  if (res.status === 204) return null;
  const json = await res.json();
  console.log(`[api] response ${method} ${path}`, json && (Array.isArray(json) ? `array(${json.length})` : (typeof json)));
  return json;
};

const VIEWS = ["Day", "Week", "Month", "3-Month Goals", "History"];
const PURPLE = "#6c63ff";
const STATUSES = ["Not Started", "In Progress", "Done"];
const STATUS_COLORS = {
  "Not Started": { bg: "#f0f0f0", color: "#888" },
  "In Progress": { bg: "#fff3cd", color: "#b7791f" },
  Done: { bg: "#e6ffed", color: "#276749" },
};

const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => fmt(new Date());
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return fmt(d); };
const monOfWeek = (s) => { const d = parse(s); const day = d.getDay(); d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day)); return fmt(d); };
const endOfWeek = (s) => addDays(monOfWeek(s), 6);
const monthStart = (s) => { const d = parse(s); return fmt(new Date(d.getFullYear(), d.getMonth(), 1)); };
const shortDate = (s) => parse(s).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const monthLabel = (s) => parse(s).toLocaleDateString("en-US", { month: "long", year: "numeric" });
const weekLabel = (s) => `${shortDate(monOfWeek(s))} – ${shortDate(endOfWeek(s))}`;
const next3Months = () => Array.from({ length: 3 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + i); return { key: fmt(d), label: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }) }; });
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function ProgressBar({ done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div style={{ marginBottom: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", color: "#aaa", marginBottom: "5px" }}>
        <span>{done} of {total} done</span><span>{pct}%</span>
      </div>
      <div style={{ height: "7px", background: "#eee", borderRadius: "10px", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: PURPLE, borderRadius: "10px", transition: "width 0.4s" }} />
      </div>
    </div>
  );
}

function TaskItem({ task, onToggle, onDelete, onEdit }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(task.text);
  const startEdit = () => { setVal(task.text); setEditing(true); };
  const cancel = () => { setVal(task.text); setEditing(false); };
  const save = () => { const t = val.trim(); if (t && t !== task.text) { onEdit && onEdit(t); } setEditing(false); };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 12px", background: "#f9f9ff", borderRadius: "10px", marginBottom: "7px", border: "1px solid #eeecff" }}>
      <div onClick={onToggle} style={{ width: "19px", height: "19px", borderRadius: "50%", flexShrink: 0, border: task.done ? "none" : "2px solid #ccc", background: task.done ? PURPLE : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {task.done && <span style={{ color: "#fff", fontSize: "11px", fontWeight: 700 }}>✓</span>}
      </div>
      {!editing ? (
        <>
          <span style={{ flex: 1, fontSize: "0.9rem", color: "#222", textDecoration: task.done ? "line-through" : "none", opacity: task.done ? 0.5 : 1, wordBreak: "break-word" }}>{task.text}</span>
          <button onClick={startEdit} style={{ background: "none", border: "none", cursor: "pointer", color: "#888", fontSize: "0.95rem", padding: "0 6px" }} title="Edit">✎</button>
          <button onClick={onDelete} style={{ background: "none", border: "none", cursor: "pointer", color: "#ddd", fontSize: "1rem", padding: "0 2px" }}
            onMouseEnter={e => e.target.style.color = "#e53e3e"} onMouseLeave={e => e.target.style.color = "#ddd"}>✕</button>
        </>
      ) : (
        <>
          <input value={val} onChange={e => setVal(e.target.value)} onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape") cancel(); }}
            style={{ flex: 1, padding: "6px 8px", borderRadius: "8px", border: "1px solid #e0e0e0", fontSize: "0.9rem" }} />
          <button onClick={save} style={{ padding: "6px 8px", borderRadius: "8px", border: "none", background: PURPLE, color: "#fff", cursor: "pointer", fontSize: "0.9rem" }}>Save</button>
          <button onClick={cancel} style={{ padding: "6px 8px", borderRadius: "8px", border: "1px solid #e0e0e0", background: "#fff", cursor: "pointer", fontSize: "0.9rem" }}>Cancel</button>
        </>
      )}
    </div>
  );
}

function GoalItem({ g, onCycle, onDelete, onEdit }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(g.text);
  const startEdit = () => { setVal(g.text); setEditing(true); };
  const cancel = () => { setVal(g.text); setEditing(false); };
  const save = () => { const t = val.trim(); if (t && t !== g.text) { onEdit && onEdit(t); } setEditing(false); };
  const mLabel = next3Months().find(m => m.key === g.month_key)?.label || g.month_key;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px", padding: "10px 12px", borderRadius: "10px", background: "#f9f9ff", border: "1.5px solid #eeecff" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        {!editing ? (
          <>
            <div style={{ fontSize: "0.88rem", color: "#222", wordBreak: "break-word" }}>{g.text}</div>
            <div style={{ fontSize: "0.72rem", color: "#aaa", marginTop: "2px" }}>{mLabel}</div>
          </>
        ) : (
          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
            <input value={val} onChange={e => setVal(e.target.value)} onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape") cancel(); }}
              style={{ flex: 1, padding: "7px 10px", borderRadius: "8px", border: "1.5px solid #e0e0e0", fontSize: "0.85rem", outline: "none" }} />
          </div>
        )}
      </div>
      {!editing ? (
        <>
          <button onClick={() => onCycle(g.id)} style={{ padding: "3px 10px", borderRadius: "20px", border: "none", cursor: "pointer", fontSize: "0.75rem", fontWeight: 700, ...STATUS_COLORS[g.status], whiteSpace: "nowrap" }}>{g.status}</button>
          <button onClick={startEdit} style={{ background: "none", border: "none", cursor: "pointer", color: "#888", fontSize: "0.95rem", padding: "0 6px" }} title="Edit">✎</button>
          <button onClick={() => onDelete(g.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#ddd", fontSize: "0.95rem", padding: "0 6px" }}
            onMouseEnter={e => e.target.style.color = "#e53e3e"} onMouseLeave={e => e.target.style.color = "#ddd"}>✕</button>
        </>
      ) : (
        <>
          <button onClick={save} style={{ padding: "7px 12px", borderRadius: "8px", border: "none", background: PURPLE, color: "#fff", cursor: "pointer", fontSize: "0.95rem" }}>Save</button>
          <button onClick={cancel} style={{ padding: "7px 12px", borderRadius: "8px", border: "1px solid #e0e0e0", background: "#fff", cursor: "pointer", fontSize: "0.95rem" }}>Cancel</button>
        </>
      )}
    </div>
  );
}

function AddTask({ onAdd, placeholder = "Add task…" }) {
  const [v, setV] = useState("");
  const go = () => { if (v.trim()) { onAdd(v.trim()); setV(""); } };
  return (
    <div style={{ display: "flex", gap: "6px", marginTop: "8px" }}>
      <input value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === "Enter" && go()} placeholder={placeholder}
        style={{ flex: 1, padding: "8px 12px", borderRadius: "8px", border: "1.5px solid #e0e0e0", fontSize: "0.88rem", outline: "none" }}
        onFocus={e => e.target.style.borderColor = PURPLE} onBlur={e => e.target.style.borderColor = "#e0e0e0"} />
      <button onClick={go} style={{ padding: "8px 14px", borderRadius: "8px", border: "none", background: PURPLE, color: "#fff", cursor: "pointer", fontSize: "1.1rem", fontWeight: 700 }}>+</button>
    </div>
  );
}

function NavBar({ label, onPrev, onNext }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
      <button onClick={onPrev} style={{ background: "#e8e8e8", border: "none", borderRadius: "8px", padding: "6px 16px", cursor: "pointer", fontSize: "1.1rem" }}>‹</button>
      <span style={{ fontWeight: 700, fontSize: "1rem", color: "#333" }}>{label}</span>
      <button onClick={onNext} style={{ background: "#e8e8e8", border: "none", borderRadius: "8px", padding: "6px 16px", cursor: "pointer", fontSize: "1.1rem" }}>›</button>
    </div>
  );
}

function CollapsibleGroup({ label, count, children }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ background: "#fff", borderRadius: "14px", marginBottom: "12px", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
      <button onClick={() => setOpen(o => !o)} style={{ width: "100%", display: "flex", alignItems: "center", gap: "8px", padding: "14px 18px", background: "none", border: "none", cursor: "pointer", borderBottom: open ? "1.5px solid #f0f0f0" : "none" }}>
        <span style={{ fontWeight: 700, fontSize: "0.92rem", color: "#333" }}>{label}</span>
        <span style={{ fontSize: "0.75rem", background: "#eee", color: "#666", borderRadius: "20px", padding: "1px 9px" }}>{count}</span>
        <span style={{ marginLeft: "auto", fontSize: "0.85rem", color: "#bbb" }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && <div style={{ padding: "14px 18px" }}>{children}</div>}
    </div>
  );
}

function HistoryTaskRow({ task }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 10px", background: "#f4fff8", borderRadius: "10px", marginBottom: "6px", border: "1px solid #d4edda" }}>
      <span style={{ width: "16px", height: "16px", borderRadius: "50%", background: PURPLE, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <span style={{ color: "#fff", fontSize: "10px", fontWeight: 700 }}>✓</span>
      </span>
      <span style={{ flex: 1, fontSize: "0.87rem", color: "#555", textDecoration: "line-through", opacity: 0.7, wordBreak: "break-word" }}>{task.text}</span>
      {task.completed_at && <span style={{ fontSize: "0.72rem", color: "#aaa", whiteSpace: "nowrap" }}>{new Date(task.completed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
    </div>
  );
}

function HistoryTaskRowWithDelete({ task, onDelete }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 10px", background: "#f4fff8", borderRadius: "10px", marginBottom: "6px", border: "1px solid #d4edda" }}>
      <span style={{ width: "16px", height: "16px", borderRadius: "50%", background: PURPLE, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <span style={{ color: "#fff", fontSize: "10px", fontWeight: 700 }}>✓</span>
      </span>
      <span style={{ flex: 1, fontSize: "0.87rem", color: "#555", textDecoration: "line-through", opacity: 0.7, wordBreak: "break-word" }}>{task.text}</span>
      {task.completed_at && <span style={{ fontSize: "0.72rem", color: "#aaa", whiteSpace: "nowrap" }}>{new Date(task.completed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
      <button onClick={onDelete} style={{ background: "none", border: "none", cursor: "pointer", color: "#ddd", fontSize: "0.95rem", padding: "0 6px" }}
        onMouseEnter={e => e.target.style.color = "#e53e3e"} onMouseLeave={e => e.target.style.color = "#ddd"}>✕</button>
    </div>
  );
}

const HIST_TABS = ["Days", "Weeks", "Months", "3-Month Goals"];

export default function Planner() {
  const [view, setView] = useState("Day");
  const [tasks, setTasks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [curDate, setCurDate] = useState(today());
  const [goalInput, setGoalInput] = useState({});
  const [histTab, setHistTab] = useState("Days");
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) setCurrentUser(JSON.parse(saved));
    } catch {
      localStorage.removeItem(SESSION_KEY);
    } finally {
      setAuthReady(true);
    }
  }, []);

  const userId = currentUser?.id || null;
  const accessToken = null;

  const loadData = useCallback(async () => {
    if (!userId) return;
    try {
      const [t, g] = await Promise.all([
        api(`tasks?select=*&user_id=eq.${userId}&order=created_at.asc`),
        api(`goals?select=*&user_id=eq.${userId}&order=id.asc`),
      ]);
      console.log("[loadData] loaded", { tasks: t && t.length, goals: g && g.length });
      setTasks(t || []);
      setGoals(g || []);
      setError(null);
    } catch { setError("Failed to load. Check your connection."); }
    setLoaded(true);
  }, [userId]);

  useEffect(() => { if (currentUser) loadData(); }, [currentUser, loadData]);

  const submitAuth = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError("");
    setAuthMessage("");
    try {
      const email = authForm.email.trim();
      const password = authForm.password;
      const result = authMode === "signup"
        ? await supabase.rpc("register_user", { p_email: email, p_password: password })
        : await supabase.rpc("authenticate_user", { p_email: email, p_password: password });
      if (result.error) throw result.error;
      const user = Array.isArray(result.data) ? result.data[0] : result.data;
      if (!user?.id) throw new Error("Authentication failed.");
      setCurrentUser(user);
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      setAuthForm({ email: "", password: "" });
    } catch (err) {
      setAuthError(err?.message || "Authentication failed.");
    } finally {
      setAuthBusy(false);
    }
  };

  const signOut = async () => {
    localStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
    setTasks([]);
    setGoals([]);
    setLoaded(false);
    setError(null);
  };

  const addTask = async (scope, text) => {
    if (!userId) return;
    const task = { id: uid(), scope, text, done: false, created_at: Date.now(), completed_at: null };
    const payload = { ...task, user_id: userId };
    console.log("[addTask] optimistic add", task);
    setTasks(p => [...p, task]);
    try { const res = await api("tasks", "POST", payload); console.log("[addTask] api result", res); } catch (e) { console.error("[addTask] api error", e); loadData(); }
  };

  const toggleTask = async (id) => {
    const task = tasks.find(t => t.id === id);
    const updated = { ...task, done: !task.done, completed_at: !task.done ? Date.now() : null };
    setTasks(p => p.map(t => t.id === id ? updated : t));
    try { await api(`tasks?id=eq.${id}&user_id=eq.${userId}`, "PATCH", { done: updated.done, completed_at: updated.completed_at }); } catch (e) { console.error("[toggleTask] api error", e); loadData(); }
  };

  const deleteTask = async (id) => {
    setTasks(p => p.filter(t => t.id !== id));
    try { await api(`tasks?id=eq.${id}&user_id=eq.${userId}`, "DELETE"); } catch (e) { console.error("[deleteTask] api error", e); loadData(); }
  };

  const tasksFor = scope => tasks.filter(t => t.scope === scope);
  const activeFor = scope => tasksFor(scope).filter(t => !t.done);
  const doneFor = scope => tasksFor(scope).filter(t => t.done);

  const addGoal = async () => {
    if (!userId) return;
    const text = (goalInput["_text"] || "").trim();
    const month_key = goalInput["_month"] || next3Months()[0].key;
    if (!text) return;
    const goal = { id: uid(), month_key, text, status: "Not Started", user_id: userId };
    setGoals(p => [...p, goal]);
    setGoalInput(p => ({ ...p, _text: "" }));
    try { await api("goals", "POST", goal); } catch { loadData(); }
  };

  const deleteGoal = async (id) => {
    setGoals(p => p.filter(g => g.id !== id));
    try { await api(`goals?id=eq.${id}&user_id=eq.${userId}`, "DELETE"); } catch { loadData(); }
  };

  const updateTaskText = async (id, text) => {
    console.log("[updateTaskText]", id, text);
    setTasks(p => p.map(t => t.id === id ? { ...t, text } : t));
    try { await api(`tasks?id=eq.${id}&user_id=eq.${userId}`, "PATCH", { text }); } catch (e) { console.error("[updateTaskText] api error", e); loadData(); }
  };

  const updateGoalText = async (id, text) => {
    console.log("[updateGoalText]", id, text);
    setGoals(p => p.map(g => g.id === id ? { ...g, text } : g));
    try { await api(`goals?id=eq.${id}&user_id=eq.${userId}`, "PATCH", { text }); } catch (e) { console.error("[updateGoalText] api error", e); loadData(); }
  };

  const cycleStatus = async (id) => {
    const goal = goals.find(g => g.id === id);
    const status = STATUSES[(STATUSES.indexOf(goal.status) + 1) % STATUSES.length];
    setGoals(p => p.map(g => g.id === id ? { ...g, status } : g));
    try { await api(`goals?id=eq.${id}&user_id=eq.${userId}`, "PATCH", { status }); } catch { loadData(); }
  };

  const navigate = (dir) => {
    if (view === "Day") setCurDate(addDays(curDate, dir));
    else if (view === "Week") setCurDate(addDays(monOfWeek(curDate), dir * 7));
    else if (view === "Month") { const d = parse(curDate); setCurDate(fmt(new Date(d.getFullYear(), d.getMonth() + dir, 1))); }
  };

  const dayScope = curDate;
  const weekScope = `week:${monOfWeek(curDate)}`;
  const monthScope = `month:${monthStart(curDate)}`;

  const doneTasks = tasks.filter(t => t.done);
  const byDay = {}, byWeek = {}, byMonth = {};
  doneTasks.filter(t => !t.scope.startsWith("week:") && !t.scope.startsWith("month:")).forEach(t => { if (!byDay[t.scope]) byDay[t.scope] = []; byDay[t.scope].push(t); });
  doneTasks.filter(t => t.scope.startsWith("week:")).forEach(t => { const k = t.scope.replace("week:", ""); if (!byWeek[k]) byWeek[k] = []; byWeek[k].push(t); });
  doneTasks.filter(t => t.scope.startsWith("month:")).forEach(t => { const k = t.scope.replace("month:", ""); if (!byMonth[k]) byMonth[k] = []; byMonth[k].push(t); });
  const dayKeys = Object.keys(byDay).sort((a, b) => b.localeCompare(a));
  const weekKeys = Object.keys(byWeek).sort((a, b) => b.localeCompare(a));
  const monthKeys = Object.keys(byMonth).sort((a, b) => b.localeCompare(a));
  const doneGoals = goals.filter(g => g.status === "Done");
  const byGoalMonth = {};
  doneGoals.forEach(g => { if (!byGoalMonth[g.month_key]) byGoalMonth[g.month_key] = []; byGoalMonth[g.month_key].push(g); });
  const goalMonthKeys = Object.keys(byGoalMonth).sort((a, b) => b.localeCompare(a));

  if (!authReady) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", color: "#666" }}>Loading session…</div>
  );

  if (!currentUser) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", background: "linear-gradient(180deg, #f7f6ff 0%, #f5f4f0 100%)" }}>
      <form onSubmit={submitAuth} style={{ width: "100%", maxWidth: "420px", background: "#fff", borderRadius: "20px", padding: "28px", boxShadow: "0 12px 30px rgba(0,0,0,0.08)" }}>
        <h1 style={{ margin: 0, fontSize: "1.5rem", color: "#1a1a1a" }}>{authMode === "login" ? "Sign in" : "Create account"}</h1>
        <p style={{ margin: "8px 0 20px", color: "#666", fontSize: "0.9rem" }}>Your tasks and goals are shown only for your account.</p>
        <div style={{ display: "grid", gap: "12px" }}>
          <input type="email" placeholder="Email" value={authForm.email} onChange={e => setAuthForm(p => ({ ...p, email: e.target.value }))}
            style={{ padding: "12px 14px", borderRadius: "10px", border: "1.5px solid #ddd", fontSize: "0.95rem" }} />
          <input type="password" placeholder="Password" value={authForm.password} onChange={e => setAuthForm(p => ({ ...p, password: e.target.value }))}
            style={{ padding: "12px 14px", borderRadius: "10px", border: "1.5px solid #ddd", fontSize: "0.95rem" }} />
          {authError && <div style={{ color: "#b00020", fontSize: "0.88rem" }}>{authError}</div>}
          {authMessage && <div style={{ color: "#276749", fontSize: "0.88rem" }}>{authMessage}</div>}
          <button type="submit" disabled={authBusy} style={{ padding: "12px 14px", borderRadius: "10px", border: "none", background: PURPLE, color: "#fff", fontWeight: 700, cursor: "pointer" }}>
            {authBusy ? "Please wait…" : authMode === "login" ? "Sign in" : "Sign up"}
          </button>
          <button type="button" onClick={() => setAuthMode(m => m === "login" ? "signup" : "login")}
            style={{ padding: "10px 14px", borderRadius: "10px", border: "1.5px solid #ddd", background: "#fff", color: "#333", cursor: "pointer" }}>
            {authMode === "login" ? "Need an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>
      </form>
    </div>
  );

  if (!loaded) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "sans-serif", gap: "12px" }}>
      <div style={{ width: "36px", height: "36px", border: `3px solid ${PURPLE}`, borderTop: "3px solid transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <span style={{ color: "#888", fontSize: "0.9rem" }}>Connecting to Supabase…</span>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#f5f4f0", fontFamily: "'Segoe UI', sans-serif", display: "flex", flexDirection: "column" }}>
      <div style={{ background: "#fff", borderBottom: "1.5px solid #eee", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 10, flexWrap: "wrap", gap: "8px" }}>
        <span style={{ fontWeight: 800, fontSize: "1.1rem", color: PURPLE }}>📋 Planner</span>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: "0.78rem", color: "#666" }}>{currentUser?.email}</span>
          <button onClick={signOut} style={{ padding: "5px 10px", borderRadius: "20px", border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}>Sign out</button>
          <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
            {VIEWS.map(v => (
              <button key={v} onClick={() => setView(v)} style={{ padding: "5px 12px", borderRadius: "20px", border: "none", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600, background: view === v ? PURPLE : "#eee", color: view === v ? "#fff" : "#555", whiteSpace: "nowrap" }}>{v}</button>
            ))}
          </div>
        </div>
      </div>

      {error && <div style={{ background: "#fff3cd", color: "#856404", padding: "10px 20px", fontSize: "0.85rem", textAlign: "center" }}>{error}</div>}

      <div style={{ flex: 1, padding: "20px", maxWidth: "640px", width: "100%", margin: "0 auto", boxSizing: "border-box" }}>

        {view === "Day" && (() => {
          const active = activeFor(dayScope), done = doneFor(dayScope), all = tasksFor(dayScope);
          return (<>
            <NavBar label={shortDate(curDate)} onPrev={() => navigate(-1)} onNext={() => navigate(1)} />
            <div style={{ background: "#fff", borderRadius: "14px", padding: "20px", boxShadow: "0 1px 4px rgba(0,0,0,0.07)", border: curDate === today() ? `2px solid ${PURPLE}` : "1.5px solid #eee" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
                <span style={{ fontWeight: 700, fontSize: "1rem", color: PURPLE }}>{shortDate(curDate)}</span>
                {curDate === today() && <span style={{ fontSize: "0.7rem", background: PURPLE, color: "#fff", borderRadius: "20px", padding: "2px 9px" }}>Today</span>}
              </div>
              <ProgressBar done={done.length} total={all.length} />
              {active.length === 0 && <p style={{ color: "#ccc", fontSize: "0.85rem", margin: "0 0 4px" }}>No active tasks.</p>}
              {active.map(t => <TaskItem key={t.id} task={t} onToggle={() => toggleTask(t.id)} onDelete={() => deleteTask(t.id)} onEdit={(text) => updateTaskText(t.id, text)} />)}
              <AddTask onAdd={text => addTask(dayScope, text)} />
            </div>
          </>);
        })()}

        {view === "Week" && (() => {
          const active = activeFor(weekScope), done = doneFor(weekScope), all = tasksFor(weekScope);
          return (<>
            <NavBar label={`${shortDate(monOfWeek(curDate))} – ${shortDate(endOfWeek(curDate))}`} onPrev={() => navigate(-1)} onNext={() => navigate(1)} />
            <div style={{ background: "#fff", borderRadius: "14px", padding: "20px", boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
              <div style={{ fontWeight: 700, fontSize: "1rem", color: "#333", marginBottom: "14px" }}>This Week's Tasks</div>
              <ProgressBar done={done.length} total={all.length} />
              {active.length === 0 && <p style={{ color: "#ccc", fontSize: "0.85rem", margin: "0 0 4px" }}>No active tasks this week.</p>}
              {active.map(t => <TaskItem key={t.id} task={t} onToggle={() => toggleTask(t.id)} onDelete={() => deleteTask(t.id)} onEdit={(text) => updateTaskText(t.id, text)} />)}
              <AddTask onAdd={text => addTask(weekScope, text)} placeholder="Add a task for this week…" />
            </div>
          </>);
        })()}

        {view === "Month" && (() => {
          const active = activeFor(monthScope), done = doneFor(monthScope), all = tasksFor(monthScope);
          return (<>
            <NavBar label={monthLabel(curDate)} onPrev={() => navigate(-1)} onNext={() => navigate(1)} />
            <div style={{ background: "#fff", borderRadius: "14px", padding: "20px", boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
              <div style={{ fontWeight: 700, fontSize: "1rem", color: "#333", marginBottom: "14px" }}>This Month's Tasks</div>
              <ProgressBar done={done.length} total={all.length} />
              {active.length === 0 && <p style={{ color: "#ccc", fontSize: "0.85rem", margin: "0 0 4px" }}>No active tasks this month.</p>}
              {active.map(t => <TaskItem key={t.id} task={t} onToggle={() => toggleTask(t.id)} onDelete={() => deleteTask(t.id)} onEdit={(text) => updateTaskText(t.id, text)} />)}
              <AddTask onAdd={text => addTask(monthScope, text)} placeholder="Add a task for this month…" />
            </div>
          </>);
        })()}

        {view === "3-Month Goals" && (() => {
          const months = next3Months();
          return (<>
            <div style={{ marginBottom: "16px" }}>
              <h2 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 800, color: "#1a1a1a" }}>3-Month Goals</h2>
              <p style={{ margin: "4px 0 0", color: "#888", fontSize: "0.85rem" }}>{months[0].label} – {months[2].label}</p>
            </div>
            <div style={{ background: "#fff", borderRadius: "14px", padding: "20px", boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
              <ProgressBar done={goals.filter(g => g.status === "Done").length} total={goals.length} />
              {goals.length === 0 && <p style={{ color: "#ccc", fontSize: "0.85rem", margin: "0 0 10px" }}>No goals yet.</p>}
              {goals.map(g => (
                <GoalItem key={g.id} g={g} onCycle={cycleStatus} onDelete={deleteGoal} onEdit={(text) => updateGoalText(g.id, text)} />
              ))}
              <div style={{ marginTop: "12px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <select value={goalInput["_month"] || months[0].key} onChange={e => setGoalInput(p => ({ ...p, _month: e.target.value }))}
                  style={{ padding: "7px 10px", borderRadius: "8px", border: "1.5px solid #e0e0e0", fontSize: "0.85rem", outline: "none", background: "#fff", color: "#555" }}>
                  {months.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
                </select>
                <input value={goalInput["_text"] || ""} onChange={e => setGoalInput(p => ({ ...p, _text: e.target.value }))} onKeyDown={e => e.key === "Enter" && addGoal()} placeholder="Add a goal…"
                  style={{ flex: 1, minWidth: "120px", padding: "7px 10px", borderRadius: "8px", border: "1.5px solid #e0e0e0", fontSize: "0.85rem", outline: "none" }}
                  onFocus={e => e.target.style.borderColor = PURPLE} onBlur={e => e.target.style.borderColor = "#e0e0e0"} />
                <button onClick={addGoal} style={{ padding: "7px 14px", borderRadius: "8px", border: "none", background: PURPLE, color: "#fff", cursor: "pointer", fontSize: "1.1rem", fontWeight: 700 }}>+</button>
              </div>
            </div>
          </>);
        })()}

        {view === "History" && (() => {
          const total = doneTasks.length + doneGoals.length;
          return (<>
            <div style={{ marginBottom: "16px" }}>
              <h2 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 800, color: "#1a1a1a" }}>History</h2>
              <p style={{ margin: "4px 0 0", color: "#888", fontSize: "0.85rem" }}>{total} completed items total</p>
            </div>
            <div style={{ display: "flex", gap: "6px", marginBottom: "16px", flexWrap: "wrap" }}>
              {HIST_TABS.map(t => (
                <button key={t} onClick={() => setHistTab(t)} style={{ padding: "6px 14px", borderRadius: "20px", border: "none", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600, background: histTab === t ? PURPLE : "#e0e0e0", color: histTab === t ? "#fff" : "#555", whiteSpace: "nowrap" }}>{t}</button>
              ))}
            </div>
            {histTab === "Days" && (dayKeys.length === 0
              ? <div style={{ background: "#fff", borderRadius: "14px", padding: "24px", textAlign: "center", color: "#ccc" }}>No completed day tasks yet.</div>
              : dayKeys.map(k => <CollapsibleGroup key={k} label={shortDate(k)} count={byDay[k].length}>{byDay[k].map(t => <HistoryTaskRowWithDelete key={t.id} task={t} onDelete={() => deleteTask(t.id)} />)}</CollapsibleGroup>)
            )}
            {histTab === "Weeks" && (weekKeys.length === 0
              ? <div style={{ background: "#fff", borderRadius: "14px", padding: "24px", textAlign: "center", color: "#ccc" }}>No completed week tasks yet.</div>
              : weekKeys.map(k => <CollapsibleGroup key={k} label={weekLabel(k)} count={byWeek[k].length}>{byWeek[k].map(t => <HistoryTaskRowWithDelete key={t.id} task={t} onDelete={() => deleteTask(t.id)} />)}</CollapsibleGroup>)
            )}
            {histTab === "Months" && (monthKeys.length === 0
              ? <div style={{ background: "#fff", borderRadius: "14px", padding: "24px", textAlign: "center", color: "#ccc" }}>No completed month tasks yet.</div>
              : monthKeys.map(k => <CollapsibleGroup key={k} label={monthLabel(k)} count={byMonth[k].length}>{byMonth[k].map(t => <HistoryTaskRowWithDelete key={t.id} task={t} onDelete={() => deleteTask(t.id)} />)}</CollapsibleGroup>)
            )}
            {histTab === "3-Month Goals" && (goalMonthKeys.length === 0
              ? <div style={{ background: "#fff", borderRadius: "14px", padding: "24px", textAlign: "center", color: "#ccc" }}>No completed goals yet.</div>
              : goalMonthKeys.map(k => {
                const label = next3Months().find(m => m.key === k)?.label || monthLabel(k);
                return (
                  <CollapsibleGroup key={k} label={label} count={byGoalMonth[k].length}>
                    {byGoalMonth[k].map(g => (
                      <div key={g.id} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 10px", background: "#f4fff8", borderRadius: "10px", marginBottom: "6px", border: "1px solid #d4edda" }}>
                        <span style={{ width: "16px", height: "16px", borderRadius: "50%", background: PURPLE, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <span style={{ color: "#fff", fontSize: "10px", fontWeight: 700 }}>✓</span>
                        </span>
                        <span style={{ flex: 1, fontSize: "0.87rem", color: "#555", textDecoration: "line-through", opacity: 0.7, wordBreak: "break-word" }}>{g.text}</span>
                        <span style={{ fontSize: "0.72rem", ...STATUS_COLORS["Done"], borderRadius: "20px", padding: "1px 8px", fontWeight: 600 }}>Done</span>
                        <button onClick={() => deleteGoal(g.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#ddd", fontSize: "0.95rem", padding: "0 6px" }}
                          onMouseEnter={e => e.target.style.color = "#e53e3e"} onMouseLeave={e => e.target.style.color = "#ddd"}>✕</button>
                      </div>
                    ))}
                  </CollapsibleGroup>
                );
              })
            )}
          </>);
        })()}

        <p style={{ textAlign: "center", fontSize: "0.72rem", color: "#ccc", marginTop: "1.5rem" }}>☁️ Synced with Supabase</p>
      </div>
    </div>
  );
}