import { useState, useEffect, useContext, createContext, useCallback, useRef } from "react";
import { createPortal } from "react-dom";

// ─────────────────────────────────────────────
// DESIGN TOKENS & GLOBAL STYLES
// ─────────────────────────────────────────────
const GlobalStyles = () => (
    <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg: #0a0c0f;
      --bg-1: #111418;
      --bg-2: #181d24;
      --bg-3: #1f262f;
      --border: rgba(255,255,255,0.07);
      --border-strong: rgba(255,255,255,0.13);
      --text: #f0f2f5;
      --text-2: #8a94a2;
      --text-3: #505a66;
      --accent: #4f8ef7;
      --accent-dim: rgba(79,142,247,0.15);
      --accent-2: #34d399;
      --accent-2-dim: rgba(52,211,153,0.12);
      --warn: #f59e0b;
      --warn-dim: rgba(245,158,11,0.12);
      --danger: #f43f5e;
      --danger-dim: rgba(244,63,94,0.12);
      --purple: #a78bfa;
      --purple-dim: rgba(167,139,250,0.12);
      --radius: 12px;
      --radius-lg: 18px;
      --shadow: 0 4px 24px rgba(0,0,0,0.4);
      --shadow-lg: 0 12px 48px rgba(0,0,0,0.5);
      --font-head: 'Plus Jakarta Sans', sans-serif;
      --font-body: 'DM Sans', sans-serif;
      --sidebar-w: 240px;
      --topbar-h: 60px;
    }

    html, body, #root { height: 100%; }
    body { background: var(--bg); color: var(--text); font-family: var(--font-body); font-size: 14px; line-height: 1.6; -webkit-font-smoothing: antialiased; overflow-x: hidden; }

    /* Scrollbar */
    ::-webkit-scrollbar { width: 5px; height: 5px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: var(--bg-3); border-radius: 10px; }

    /* Animations */
    @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
    @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:.4; } }
    @keyframes slideIn { from { transform: translateX(-100%); opacity:0; } to { transform: translateX(0); opacity:1; } }
    @keyframes toastIn { from { transform: translateY(100%) scale(.95); opacity:0; } to { transform: translateY(0) scale(1); opacity:1; } }
    @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }

    .fade-up { animation: fadeUp .35s ease both; }
    .fade-up-1 { animation: fadeUp .35s .05s ease both; }
    .fade-up-2 { animation: fadeUp .35s .1s ease both; }
    .fade-up-3 { animation: fadeUp .35s .15s ease both; }
    .fade-up-4 { animation: fadeUp .35s .2s ease both; }
    .fade-up-5 { animation: fadeUp .35s .25s ease both; }

    /* Base elements */
    button { cursor: pointer; border: none; outline: none; font-family: var(--font-body); }
    input, select, textarea { font-family: var(--font-body); outline: none; }
    a { color: inherit; text-decoration: none; }

    /* Utility classes */
    .skeleton {
      background: linear-gradient(90deg, var(--bg-2) 25%, var(--bg-3) 50%, var(--bg-2) 75%);
      background-size: 200% 100%;
      animation: shimmer 1.5s infinite;
      border-radius: 6px;
    }
  `}</style>
);

// ─────────────────────────────────────────────
// API SERVICE LAYER
// ─────────────────────────────────────────────
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api/v1";
const APP_NAME = import.meta.env.VITE_APP_TITLE ?? "BetaSchool";
const _splitIdx = (() => {
    for (let i = 1; i < APP_NAME.length; i++) {
        if (APP_NAME[i] >= "A" && APP_NAME[i] <= "Z") return i;
    }
    const spaceIdx = APP_NAME.indexOf(" ");
    if (spaceIdx !== -1) return spaceIdx;
    return Math.ceil(APP_NAME.length / 2);
})();
const APP_NAME_1 = APP_NAME.slice(0, _splitIdx);
const APP_NAME_2 = APP_NAME.slice(_splitIdx);

if (typeof window !== "undefined" &&
    window.location.protocol === "http:" &&
    !["localhost", "127.0.0.1"].includes(window.location.hostname)) {
    console.error(
        `[${APP_NAME}] SECURITY WARNING: App is running over HTTP on a non-local host. ` +
        "All tokens and data are transmitted in plaintext. Switch to HTTPS in production."
    );
}

class ApiError extends Error {
    constructor(status, message, fieldErrors = null) {
        super(message);
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

let _token = null;
const setToken = (t) => { _token = t; };
const getToken = () => _token;

let _on401 = null;
const setOn401Handler = (fn) => { _on401 = fn; };

async function apiFetch(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (_token) headers["Authorization"] = `Bearer ${_token}`;
    const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
        // Replace the 401 block in apiFetch:
        if (res.status === 401) {
            const stored = sessionStorage.getItem("bs_user");
            if (stored) {
                try {
                    const parsed = JSON.parse(stored);
                    const refreshRes = await fetch(`${BASE_URL}/auth/refresh`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ refreshToken: parsed.refreshToken }),
                    });
                    if (refreshRes.ok) {
                        const refreshBody = await refreshRes.json();
                        const newToken = refreshBody.data.accessToken;
                        const newRefresh = refreshBody.data.refreshToken;
                        const updated = { ...parsed, accessToken: newToken, refreshToken: newRefresh };
                        setToken(newToken);
                        sessionStorage.setItem("bs_user", JSON.stringify(updated));
                        // Retry original request with new token
                        headers["Authorization"] = `Bearer ${newToken}`;
                        const retry = await fetch(`${BASE_URL}${path}`, { ...options, headers });
                        const retryBody = await retry.json().catch(() => ({}));
                        if (!retry.ok) throw new ApiError(retry.status, retryBody.message || "An error occurred");
                        return retryBody;
                    }
                } catch { /* fall through to logout */ }
            }
            if (_on401) _on401();
            throw new ApiError(401, "Your session has expired. Please sign in again.");
        }
        throw new ApiError(res.status, body.message || "An error occurred", body.fieldErrors || null);
    }
    return body;
}

// ─────────────────────────────────────────────
// FIX 1: sort param — omit empty sort= from pageable queries.
// Spring Boot interprets sort= (empty string) as a sort field named "",
// which can cause a 400 on some versions. Omit it entirely when not sorting.
// ─────────────────────────────────────────────
const api = {
    // Auth
    login: (data) => apiFetch("/auth/login", { method: "POST", body: JSON.stringify(data) }),
    changePassword: (data) => apiFetch("/auth/change-password", { method: "POST", body: JSON.stringify(data) }),

    forgotPassword: (data) => apiFetch("/auth/forgot-password", { method: "POST", body: JSON.stringify(data) }),
    resetPassword: (data) => apiFetch("/auth/reset-password", { method: "POST", body: JSON.stringify(data) }),

    refresh: (data) => apiFetch("/auth/refresh", { method: "POST", body: JSON.stringify(data) }),

    // System Admin — Schools
    registerSchool: (data) => apiFetch("/admin/schools", { method: "POST", body: JSON.stringify(data) }),
    getAllSchools: (page = 0, size = 20) => apiFetch(`/admin/schools?page=${page}&size=${size}`),
    getActiveSchools: () => apiFetch("/admin/schools/active"),
    getSchool: (id) => apiFetch(`/admin/schools/${id}`),
    getSchoolUsers: (id) => apiFetch(`/admin/schools/${id}/users`),
    suspendSchool: (id, reason) => apiFetch(`/admin/schools/${id}/suspend${reason ? `?reason=${encodeURIComponent(reason)}` : ""}`, { method: "PATCH" }),
    reactivateSchool: (id) => apiFetch(`/admin/schools/${id}/reactivate`, { method: "PATCH" }),
    deactivateSchool: (id, reason) => apiFetch(`/admin/schools/${id}/deactivate?reason=${encodeURIComponent(reason)}`, { method: "PATCH" }),

    // School Admin — Users
    createUser: (schoolId, data) => apiFetch(`/schools/${schoolId}/users`, { method: "POST", body: JSON.stringify(data) }),
    deactivateUser: (userId) => apiFetch(`/schools/users/${userId}/deactivate`, { method: "PATCH" }),

    // School Configuration (NEW)
    getScoreConfig: () => apiFetch("/schools/config/score"),
    setScoreRatio: (data) => apiFetch("/schools/config/score/ratio", { method: "PUT", body: JSON.stringify(data) }),
    setGradingScale: (data) => apiFetch("/schools/config/score/grading", { method: "PUT", body: JSON.stringify(data) }),
    setReportCardDisplay: (data) => apiFetch("/schools/config/score/display", { method: "PUT", body: JSON.stringify(data) }),

    // Sessions
    getSessions: () => apiFetch("/sessions"),
    getCurrentSession: () => apiFetch("/sessions/current"),
    getSession: (id) => apiFetch(`/sessions/${id}`),
    getClassSessions: (sessionId) => apiFetch(`/sessions/${sessionId}/classes`),
    createSession: (data) => apiFetch("/sessions", { method: "POST", body: JSON.stringify(data) }),
    setCurrentSession: (id) => apiFetch(`/sessions/${id}/set-current`, { method: "PATCH" }),
    openClassInSession: (sessionId, classId) => apiFetch(`/sessions/${sessionId}/classes/${classId}`, { method: "POST" }),

    // Classes
    getClasses: () => apiFetch("/classes"),
    createClass: (name) => apiFetch(`/classes?name=${encodeURIComponent(name)}`, { method: "POST" }),
    getClassSubjects: (classSessionId) => apiFetch(`/classes/class-sessions/${classSessionId}/subjects`),
    getElectiveSubjects: (classSessionId) => apiFetch(`/classes/class-sessions/${classSessionId}/subjects/elective`),
    addSubjectToClass: (classSessionId, subjectId, isElective = false) =>
        apiFetch(`/classes/class-sessions/${classSessionId}/subjects/${subjectId}?isElective=${isElective}`, { method: "POST" }),
    updateSubjectType: (classSubjectId, isElective) =>
        apiFetch(`/classes/class-sessions/subjects/${classSubjectId}/type?isElective=${isElective}`, { method: "PATCH" }),
    getTerms: (classSessionId) => apiFetch(`/classes/class-sessions/${classSessionId}/terms`),
    createTerm: (classSessionId, termNumber) =>
        apiFetch(`/classes/class-sessions/${classSessionId}/terms?termNumber=${termNumber}`, { method: "POST" }),

    // Subjects
    getSubjects: () => apiFetch("/subjects"),
    createSubject: (name) => apiFetch(`/subjects?name=${encodeURIComponent(name)}`, { method: "POST" }),

    // Teachers
    getTeachers: () => apiFetch("/teachers"),
    getTeacher: (id) => apiFetch(`/teachers/${id}`),
    createTeacher: (data) => apiFetch("/teachers", { method: "POST", body: JSON.stringify(data) }),
    assignTeacherToClass: (teacherId, classSessionId, isFormTeacher = false) =>
        apiFetch(`/teachers/${teacherId}/assign/class-session/${classSessionId}?isFormTeacher=${isFormTeacher}`, { method: "POST" }),
    assignTeacherToSubject: (teacherId, classSubjectId) =>
        apiFetch(`/teachers/${teacherId}/assign/subject/${classSubjectId}`, { method: "POST" }),
    reassignTeacherToSubject: (teacherId, classSubjectId) =>
        apiFetch(`/teachers/${teacherId}/assign/subject/${classSubjectId}`, { method: "PUT" }),
    unassignTeacherFromSubject: (teacherId, classSubjectId) =>
        apiFetch(`/teachers/${teacherId}/assign/subject/${classSubjectId}`, { method: "DELETE" }),
    getTeacherSubjects: (teacherId, sessionId) => apiFetch(`/teachers/${teacherId}/subjects?sessionId=${sessionId}`),
    getTeacherClasses: (teacherId, sessionId) => apiFetch(`/teachers/${teacherId}/classes?sessionId=${sessionId}`),
    assignFormTeacherToAllSubjects: (teacherId, classSessionId, setAsFormTeacher = true) =>
        apiFetch(`/teachers/${teacherId}/assign/class-session/${classSessionId}/all-subjects?setAsFormTeacher=${setAsFormTeacher}`, { method: "POST" }),
    bulkAssignTeacherToSubjects: (teacherId, classSubjectIds) => apiFetch(`/teachers/${teacherId}/assign/subjects/bulk`, { method: "POST", body: JSON.stringify({ classSubjectIds }), }),
    reactivateUser: (userId) => apiFetch(`/schools/users/${userId}/reactivate`, { method: "PATCH" }),

    // Students
    getStudents: (q = "", page = 0, size = 20) => apiFetch(`/students?q=${encodeURIComponent(q)}&page=${page}&size=${size}`),
    getStudent: (id) => apiFetch(`/students/${id}`),
    createStudent: (data) => apiFetch("/students", { method: "POST", body: JSON.stringify(data) }),
    enrollStudentInClass: (studentId, classSessionId) =>
        apiFetch(`/students/${studentId}/enroll/class-session/${classSessionId}`, { method: "POST" }),
    enrollStudentInSubject: (studentId, classSubjectId) =>
        apiFetch(`/students/${studentId}/enroll/subject/${classSubjectId}`, { method: "POST" }),
    unenrollStudentFromSubject: (studentId, classSubjectId) =>
        apiFetch(`/students/${studentId}/enroll/subject/${classSubjectId}`, { method: "DELETE" }),
    getStudentsByClass: (classSessionId) => apiFetch(`/students/class-session/${classSessionId}`),
    getStudentSubjects: (studentId, classSessionId) => apiFetch(`/students/${studentId}/subjects?classSessionId=${classSessionId}`),
    getReportCard: (studentId, termId) => apiFetch(`/students/${studentId}/report-card?termId=${termId}`),
    getTranscript: (studentId, sessionId) => apiFetch(`/students/${studentId}/transcript?sessionId=${sessionId}`),
    getStudentsBySubject: (classSubjectId) => apiFetch(`/students/class-subject/${classSubjectId}`),

    // Examinations
    getExaminationsByTerm: (termId) => apiFetch(`/examinations/term/${termId}`),
    createExamination: (data) => apiFetch("/examinations", { method: "POST", body: JSON.stringify(data) }),
    updateExamination: (examinationId, data) =>
        apiFetch(`/examinations/${examinationId}`, { method: "PUT", body: JSON.stringify(data) }),
    recordTestScore: (examinationId, data) =>
        apiFetch(`/examinations/${examinationId}/test-scores`, { method: "POST", body: JSON.stringify(data) }),
    bulkRecordTestScores: (examinationId, scores) =>
        apiFetch(`/examinations/${examinationId}/test-scores/bulk`, { method: "POST", body: JSON.stringify({ scores }) }),
    updateTestScore: (testScoreId, data) =>
        apiFetch(`/examinations/test-scores/${testScoreId}`, { method: "PUT", body: JSON.stringify(data) }),
    recordResult: (examinationId, data) =>
        apiFetch(`/examinations/${examinationId}/results`, { method: "POST", body: JSON.stringify(data) }),
    bulkRecordResults: (examinationId, scores) =>
        apiFetch(`/examinations/${examinationId}/results/bulk`, { method: "POST", body: JSON.stringify({ scores }) }),
    updateResult: (resultId, data) =>
        apiFetch(`/examinations/results/${resultId}`, { method: "PUT", body: JSON.stringify(data) }),
    getExistingScores: (examinationId) => apiFetch(`/examinations/${examinationId}/scores`),

    // Timetables
    publishTimetable: (classSessionId, data) =>
        apiFetch(`/timetables/class-sessions/${classSessionId}`, { method: "POST", body: JSON.stringify(data) }),
    getActiveTimetable: (classSessionId) => apiFetch(`/timetables/class-sessions/${classSessionId}/active`),
    getTimetableHistory: (classSessionId) => apiFetch(`/timetables/class-sessions/${classSessionId}/history`),
    getTimetable: (timetableId) => apiFetch(`/timetables/${timetableId}`),
    deleteTimetable: (timetableId) => apiFetch(`/timetables/${timetableId}`, { method: "DELETE" }),
};

function extractId(val) {
    if (Array.isArray(val)) return val[val.length - 1];
    return val;
}

function decodeJwt(token) {
    try {
        const payload = token.split(".")[1];
        return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    } catch { return null; }
}

// ─────────────────────────────────────────────
// AUTH CONTEXT
// ─────────────────────────────────────────────
const AuthContext = createContext(null);

function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const doLogout = useCallback(() => {
        setToken(null);
        setUser(null);
        sessionStorage.clear();
    }, []);

    useEffect(() => {
        setOn401Handler(doLogout);
        return () => setOn401Handler(null);
    }, [doLogout]);

    useEffect(() => {
        const stored = sessionStorage.getItem("bs_user");
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                const claims = decodeJwt(parsed.accessToken);
                const nowSecs = Math.floor(Date.now() / 1000);
                if (claims?.exp && claims.exp < nowSecs) {
                    sessionStorage.clear();
                } else {
                    setToken(parsed.accessToken);
                    setUser(parsed);
                }
            } catch { sessionStorage.clear(); }
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        const res = await api.login({ email, password });
        const data = res.data;
        const claims = decodeJwt(data.accessToken);
        const userObj = {
            ...data,
            userId: claims?.sub ? parseInt(claims.sub, 10) : null,
            email: claims?.email || email,
            profileId: data.profileId ?? claims?.profileId ?? null,
        };
        setToken(data.accessToken);
        setUser(userObj);
        sessionStorage.setItem("bs_user", JSON.stringify(userObj));
        return userObj;
    };

    return <AuthContext.Provider value={{ user, login, logout: doLogout, loading }}>{children}</AuthContext.Provider>;
}

const useAuth = () => useContext(AuthContext);

// ─────────────────────────────────────────────
// TOAST CONTEXT
// ─────────────────────────────────────────────
const ToastContext = createContext(null);

function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const add = useCallback((message, type = "info") => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
    }, []);
    const success = (m) => add(m, "success");
    const error = (m) => add(m, "error");
    const info = (m) => add(m, "info");
    const warn = (m) => add(m, "warn");

    return (
        <ToastContext.Provider value={{ success, error, info, warn }}>
            {children}
            <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, display: "flex", flexDirection: "column", gap: 10 }}>
                {toasts.map(t => (
                    <div key={t.id} style={{
                        background: t.type === "success" ? "#0d2a1f" : t.type === "error" ? "#2a0d16" : t.type === "warn" ? "#2a1e0d" : "#0d1a2a",
                        border: `1px solid ${t.type === "success" ? "var(--accent-2)" : t.type === "error" ? "var(--danger)" : t.type === "warn" ? "var(--warn)" : "var(--accent)"}`,
                        borderRadius: "var(--radius)",
                        padding: "12px 18px",
                        color: "var(--text)",
                        fontSize: 13,
                        fontWeight: 500,
                        maxWidth: 340,
                        boxShadow: "var(--shadow-lg)",
                        animation: "toastIn .3s ease both",
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                    }}>
                        <span style={{ fontSize: 16 }}>
                            {t.type === "success" ? "✓" : t.type === "error" ? "✕" : t.type === "warn" ? "⚠" : "ℹ"}
                        </span>
                        {t.message}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

const useToast = () => useContext(ToastContext);

// ─────────────────────────────────────────────
// REUSABLE UI COMPONENTS
// ─────────────────────────────────────────────

const Spinner = ({ size = 20, color = "var(--accent)" }) => (
    <div style={{
        width: size, height: size, borderRadius: "50%",
        border: `2px solid transparent`,
        borderTopColor: color,
        borderRightColor: color,
        animation: "spin .7s linear infinite",
        flexShrink: 0,
    }} />
);

const Card = ({ children, style = {}, className = "" }) => (
    <div className={className} style={{
        background: "var(--bg-1)", border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)", padding: 24, ...style
    }}>{children}</div>
);

const Btn = ({ children, variant = "primary", size = "md", loading = false, disabled = false, onClick, style = {}, icon }) => {
    const styles = {
        primary: { background: "var(--accent)", color: "#fff", border: "none" },
        secondary: { background: "var(--bg-3)", color: "var(--text)", border: "1px solid var(--border)" },
        ghost: { background: "transparent", color: "var(--text-2)", border: "1px solid var(--border)" },
        danger: { background: "var(--danger-dim)", color: "var(--danger)", border: "1px solid rgba(244,63,94,0.25)" },
        success: { background: "var(--accent-2-dim)", color: "var(--accent-2)", border: "1px solid rgba(52,211,153,0.25)" },
        warn: { background: "var(--warn-dim)", color: "var(--warn)", border: "1px solid rgba(245,158,11,0.25)" },
    };
    const sizes = {
        sm: { padding: "6px 14px", fontSize: 12, height: 32 },
        md: { padding: "9px 20px", fontSize: 13, height: 38 },
        lg: { padding: "12px 28px", fontSize: 14, height: 46 },
    };
    return (
        <button
            onClick={onClick}
            disabled={disabled || loading}
            style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
                borderRadius: "var(--radius)", fontWeight: 500, transition: "all .15s ease",
                cursor: disabled || loading ? "not-allowed" : "pointer",
                opacity: disabled ? 0.5 : 1,
                fontFamily: "var(--font-body)",
                ...styles[variant],
                ...sizes[size],
                ...style,
            }}
        >
            {loading ? <Spinner size={14} color="currentColor" /> : icon}
            {children}
        </button>
    );
};

const Badge = ({ children, color = "default" }) => {
    const colors = {
        default: { bg: "var(--bg-3)", color: "var(--text-2)" },
        blue: { bg: "var(--accent-dim)", color: "var(--accent)" },
        green: { bg: "var(--accent-2-dim)", color: "var(--accent-2)" },
        warn: { bg: "var(--warn-dim)", color: "var(--warn)" },
        red: { bg: "var(--danger-dim)", color: "var(--danger)" },
        purple: { bg: "var(--purple-dim)", color: "var(--purple)" },
    };
    const c = colors[color] || colors.default;
    return (
        <span style={{
            display: "inline-flex", alignItems: "center",
            padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
            background: c.bg, color: c.color, letterSpacing: "0.02em",
        }}>{children}</span>
    );
};

const Input = ({ label, error, icon, ...props }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {label && <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", letterSpacing: "0.03em" }}>{label}</label>}
        <div style={{ position: "relative" }}>
            {icon && <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)", fontSize: 16 }}>{icon}</span>}
            <input {...props} style={{
                width: "100%", height: 40, background: "var(--bg-2)", border: `1px solid ${error ? "var(--danger)" : "var(--border)"}`,
                borderRadius: "var(--radius)", color: "var(--text)", padding: icon ? "0 14px 0 38px" : "0 14px",
                fontSize: 14, transition: "border-color .15s",
                ...props.style,
            }} onFocus={e => { if (!error) e.target.style.borderColor = "var(--accent)"; }}
                onBlur={e => { if (!error) e.target.style.borderColor = "var(--border)"; }} />
        </div>
        {error && <span style={{ fontSize: 11, color: "var(--danger)" }}>{error}</span>}
    </div>
);

const Select = ({ label, children, error, ...props }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {label && <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", letterSpacing: "0.03em" }}>{label}</label>}
        <select {...props} style={{
            width: "100%", height: 40, background: "var(--bg-2)", border: `1px solid ${error ? "var(--danger)" : "var(--border)"}`,
            borderRadius: "var(--radius)", color: "var(--text)", padding: "0 14px",
            fontSize: 14, appearance: "none", cursor: "pointer",
            ...props.style,
        }}>{children}</select>
        {error && <span style={{ fontSize: 11, color: "var(--danger)" }}>{error}</span>}
    </div>
);

const Modal = ({ open, onClose, title, children, width = 480 }) => {
    if (!open) return null;
    return createPortal(
        <div style={{
            position: "fixed", inset: 0, zIndex: 1000,
            background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)",
            display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
            animation: "fadeIn .2s ease",
        }} onClick={e => e.target === e.currentTarget && onClose()}>
            <div style={{
                background: "var(--bg-1)", border: "1px solid var(--border-strong)",
                borderRadius: "var(--radius-lg)", padding: 28, width: "100%", maxWidth: width,
                maxHeight: "calc(100vh - 40px)", overflowY: "auto",
                animation: "fadeUp .25s ease",
                boxShadow: "var(--shadow-lg)",
            }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
                    <h3 style={{ fontSize: 17, fontWeight: 700, fontFamily: "var(--font-head)" }}>{title}</h3>
                    <button onClick={onClose} style={{ background: "var(--bg-3)", border: "none", color: "var(--text-2)", width: 30, height: 30, borderRadius: "50%", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
                </div>
                {children}
            </div>
        </div>,
        document.body
    );
};

const Table = ({ columns, data, loading, emptyMsg = "No data found" }) => (
    <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
                <tr>
                    {columns.map((col, i) => (
                        <th key={i} style={{
                            padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600,
                            color: "var(--text-3)", letterSpacing: "0.06em", textTransform: "uppercase",
                            borderBottom: "1px solid var(--border)", whiteSpace: "nowrap",
                        }}>{col.label}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {loading ? (
                    Array(4).fill(0).map((_, i) => (
                        <tr key={i}>
                            {columns.map((_, j) => (
                                <td key={j} style={{ padding: "12px 16px" }}>
                                    <div className="skeleton" style={{ height: 16, width: "80%" }} />
                                </td>
                            ))}
                        </tr>
                    ))
                ) : data.length === 0 ? (
                    <tr><td colSpan={columns.length} style={{ padding: "40px 16px", textAlign: "center", color: "var(--text-3)" }}>{emptyMsg}</td></tr>
                ) : (
                    data.map((row, i) => (
                        <tr key={i} style={{ borderBottom: "1px solid var(--border)", transition: "background .1s" }}
                            onMouseEnter={e => e.currentTarget.style.background = "var(--bg-2)"}
                            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                        >
                            {columns.map((col, j) => (
                                <td key={j} style={{ padding: "13px 16px", color: j === 0 ? "var(--text)" : "var(--text-2)", fontSize: 13 }}>
                                    {col.render ? col.render(row) : row[col.key]}
                                </td>
                            ))}
                        </tr>
                    ))
                )}
            </tbody>
        </table>
    </div>
);

const StatCard = ({ label, value, icon, color = "blue", trend }) => {
    const colors = { blue: "var(--accent)", green: "var(--accent-2)", warn: "var(--warn)", purple: "var(--purple)" };
    return (
        <Card style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div style={{ fontSize: 32, lineHeight: 1 }}>{icon}</div>
                {trend && <Badge color={trend > 0 ? "green" : "red"}>↑ {Math.abs(trend)}%</Badge>}
            </div>
            <div>
                <div style={{ fontSize: 30, fontWeight: 800, fontFamily: "var(--font-head)", color: colors[color] || colors.blue }}>{value}</div>
                <div style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{label}</div>
            </div>
        </Card>
    );
};

const SectionHeader = ({ title, subtitle, action }) => (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, fontFamily: "var(--font-head)" }}>{title}</h2>
            {subtitle && <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 4 }}>{subtitle}</p>}
        </div>
        {action}
    </div>
);

const EmptyState = ({ icon = "📭", title, desc }) => (
    <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--text-3)" }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>{icon}</div>
        <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-2)", marginBottom: 6 }}>{title}</div>
        {desc && <div style={{ fontSize: 13 }}>{desc}</div>}
    </div>
);

// Grade color helper
const gradeColor = (grade) => ({
    A: "green", B: "blue", C: "purple", D: "warn", F: "red"
}[grade] || "default");

const gradeScore = (score) => {
    if (score >= 70) return "A";
    if (score >= 60) return "B";
    if (score >= 50) return "C";
    if (score >= 45) return "D";
    return "F";
};

// ─────────────────────────────────────────────
// PDF EXPORT UTILITY
// ─────────────────────────────────────────────
async function loadJsPDF() {
    if (window.jspdf) return window.jspdf.jsPDF;
    await new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
        s.onload = res; s.onerror = rej;
        document.head.appendChild(s);
    });
    await new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js";
        s.onload = res; s.onerror = rej;
        document.head.appendChild(s);
    });
    return window.jspdf.jsPDF;
}

function pdfHeader(doc, { schoolName, title, subtitle, pageWidth }) {
    // Ink header bar (full width)
    doc.setFillColor(14, 14, 14);
    doc.rect(0, 0, pageWidth, 38, "F");

    // Red accent bottom border on header bar
    doc.setFillColor(200, 57, 43);
    doc.rect(0, 35, pageWidth, 3, "F");

    // School name — cream, serif bold
    doc.setFont("times", "bold");
    doc.setFontSize(15);
    doc.setTextColor(245, 240, 232);
    doc.text(schoolName || "School", 14, 14);

    // Title — gold/cream, right side
    doc.setFont("times", "bold");
    doc.setFontSize(11);
    doc.setTextColor(184, 134, 11);
    doc.text(title.toUpperCase(), pageWidth - 14, 14, { align: "right" });

    // Subtitle — muted, below in cream zone
    if (subtitle) {
        doc.setFillColor(237, 232, 219); // --cream
        doc.rect(0, 38, pageWidth, 11, "F");
        doc.setFont("times", "normal");
        doc.setFontSize(8);
        doc.setTextColor(122, 112, 96); // --muted
        doc.text(subtitle, 14, 45.5);
    }

    // Light border below cream bar
    doc.setDrawColor(200, 191, 170);
    doc.setLineWidth(0.3);
    doc.line(0, subtitle ? 49 : 38, pageWidth, subtitle ? 49 : 38);

    return subtitle ? 55 : 44;
}

const fmtTime = (t) => {
    if (!t) return "";
    return t.slice(0, 5); // always take HH:MM only, drop :SS if present
};

async function exportTimetablePDF({ timetable, schoolName }) {
    const JsPDF = await loadJsPDF();
    const doc = new JsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];

    const subtitle = `${timetable.className} — ${timetable.sessionName} | Version ${timetable.version} | Generated: ${new Date().toLocaleDateString()}`;
    const startY = pdfHeader(doc, { schoolName, title: "Weekly Timetable", subtitle, pageWidth });

    // Collect all unique time slots across all days
    const allTimes = [];
    const seen = new Set();
    DAYS.forEach(day => {
        (timetable.schedule?.[day] || []).forEach(slot => {
            const key = `${slot.startTime}–${slot.endTime}`;
            if (!seen.has(key)) { seen.add(key); allTimes.push({ startTime: slot.startTime, endTime: slot.endTime }); }
        });
    });
    allTimes.sort((a, b) => a.startTime.localeCompare(b.startTime));

    const head = [["Day", ...allTimes.map(t => `${fmtTime(t.startTime)}\n${fmtTime(t.endTime)}`)]];
    const body = DAYS.map(day => {
        const slots = timetable.schedule?.[day] || [];
        const byKey = {};
        slots.forEach(s => { byKey[`${s.startTime}–${s.endTime}`] = s; });
        return [
            day.slice(0, 3),
            ...allTimes.map(t => {
                const s = byKey[`${t.startTime}–${t.endTime}`];
                if (!s) return "";
                return s.subjectName || s.activityLabel || s.slotType || "";
            }),
        ];
    });

    doc.autoTable({
        head,
        body,
        startY,
        styles: {
            font: "times",
            fontSize: 9,
            cellPadding: 4,
            halign: "center",
            valign: "middle",
            textColor: [51, 51, 51],
            lineColor: [200, 191, 170],
            lineWidth: 0.3,
        },
        headStyles: {
            font: "times",
            fontStyle: "bold",
            fontSize: 8,
            fillColor: [14, 14, 14],
            textColor: [245, 240, 232],
            lineColor: [14, 14, 14],
            lineWidth: 0.3,
            halign: "center",
            letterSpacing: 0.12,
        },
        columnStyles: {
            0: {
                font: "times",
                fontStyle: "bold",
                halign: "left",
                fillColor: [237, 232, 219],
                textColor: [14, 14, 14],
            },
        },
        alternateRowStyles: {
            fillColor: [237, 232, 219],
            textColor: [51, 51, 51],
        },
        bodyStyles: {
            fillColor: [245, 240, 232],
            textColor: [51, 51, 51],
        },
        margin: { left: 14, right: 14 },
    });

    doc.save(`Timetable_${timetable.className}_${timetable.sessionName}.pdf`.replace(/\s+/g, "_"));
}

async function exportReportCardPDF({ reportCard, schoolName }) {
    const JsPDF = await loadJsPDF();
    const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();

    const subtitle = `Student: ${reportCard.studentName} | Class: ${reportCard.className} | ${reportCard.sessionName} — Term ${reportCard.termNumber} | Generated: ${new Date().toLocaleDateString()}`;
    const startY = pdfHeader(doc, { schoolName, title: "Student Report Card", subtitle, pageWidth });

    doc.autoTable({
        head: [["Subject", "Teacher", "CA Score", "Exam Score", "Total", "Grade"]],
        body: (reportCard.entries || []).map(e => [
            e.subjectName || "—",
            e.teacherName || "—",
            e.testScore != null ? `${e.testScore} / ${e.testMaxScore ?? 40}` : "—",
            e.examScore != null ? `${e.examScore} / ${e.examMaxScore ?? 60}` : "—",
            e.combinedScore != null ? String(e.combinedScore) : "—",
            e.grade || "—",
        ]),
        startY,
        styles: {
            font: "times",
            fontSize: 10,
            cellPadding: 4,
            textColor: [51, 51, 51],
            lineColor: [200, 191, 170],
            lineWidth: 0.3,
        },
        headStyles: {
            font: "times",
            fontStyle: "bold",
            fontSize: 9,
            fillColor: [14, 14, 14],
            textColor: [245, 240, 232],
            lineColor: [14, 14, 14],
            lineWidth: 0.3,
        },
        columnStyles: {
            0: { font: "times", fontStyle: "bold", textColor: [14, 14, 14] },
            2: { halign: "center" },
            3: { halign: "center" },
            4: { halign: "center", fontStyle: "bold", textColor: [14, 14, 14] },
            5: { halign: "center", fontStyle: "bold", textColor: [200, 57, 43] },
        },
        alternateRowStyles: {
            fillColor: [237, 232, 219],
            textColor: [51, 51, 51],
        },
        bodyStyles: {
            fillColor: [245, 240, 232],
            textColor: [51, 51, 51],
        },
        foot: [[
            {
                content: `Position in Class: #${reportCard.position ?? "—"}`,
                colSpan: 2,
                styles: {
                    font: "times",
                    fontStyle: "bold",
                    fillColor: [20, 30, 48],
                    textColor: [255, 255, 255],
                    fontSize: 10,
                },
            },
            {
                content: `Total Score: ${reportCard.totalScore?.toFixed(1) ?? "—"}`,
                colSpan: 2,
                styles: {
                    font: "times",
                    fontStyle: "bold",
                    fillColor: [20, 30, 48],
                    textColor: [255, 255, 255],
                    fontSize: 10,
                    halign: "center",
                },
            },
            {
                content: `Average: ${reportCard.averageScore?.toFixed(1) ?? "—"}%`,
                colSpan: 2,
                styles: {
                    font: "times",
                    fontStyle: "bold",
                    fillColor: [20, 30, 48],
                    textColor: [255, 255, 255],
                    fontSize: 10,
                    halign: "center",
                },
            },
        ]],
        footStyles: {
            font: "times",
            fontSize: 10,
            textColor: [245, 240, 232],
            fillColor: [14, 14, 14],
            lineColor: [200, 57, 43],
            lineWidth: 0.4,
        },
        showFoot: "lastPage",
        margin: { left: 14, right: 14 },
    });

    doc.save(`ReportCard_${reportCard.studentName}_Term${reportCard.termNumber}.pdf`.replace(/\s+/g, "_"));
}

async function exportTranscriptPDF({ transcript, schoolName }) {
    const JsPDF = await loadJsPDF();
    const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();

    const subtitle = `Student: ${transcript.studentName} | Session: ${transcript.sessionName} | Session Average: ${transcript.sessionAveragePercentage?.toFixed(1) ?? "—"}% | Generated: ${new Date().toLocaleDateString()}`;
    let currentY = pdfHeader(doc, { schoolName, title: "Full Academic Transcript", subtitle, pageWidth });

    (transcript.terms || []).forEach((term, idx) => {
        // Term heading
        doc.setFont("times", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(200, 57, 43);
        doc.text(
            `Term ${term.termNumber}`,
            14, currentY + 4
        );
        doc.setFont("times", "normal");
        doc.setFontSize(9);
        doc.setTextColor(60, 60, 60);
        doc.text(
            `Average: ${term.averageScore?.toFixed(1) ?? "—"}%`,
            14 + doc.getTextWidth(`Term ${term.termNumber}`) + 4, currentY + 4
        );
        currentY += 7;

        doc.autoTable({
            head: [["Subject", "Teacher", "CA", "Exam", "Total", "Grade"]],
            body: (term.entries || []).map(e => [
                e.subjectName || "—",
                e.teacherName || "—",
                e.testScore != null ? `${e.testScore}/${e.testMaxScore ?? 40}` : "—",
                e.examScore != null ? `${e.examScore}/${e.examMaxScore ?? 60}` : "—",
                e.combinedScore != null ? String(e.combinedScore) : "—",
                e.grade || "—",
            ]),
            startY: currentY,
            styles: {
                font: "times",
                fontSize: 9.5,
                cellPadding: 3.5,
                textColor: [51, 51, 51],
                lineColor: [200, 191, 170],
                lineWidth: 0.3,
            },
            headStyles: {
                font: "times",
                fontStyle: "bold",
                fontSize: 9,
                fillColor: [14, 14, 14],
                textColor: [245, 240, 232],
                lineColor: [14, 14, 14],
                lineWidth: 0.3,
            },
            columnStyles: {
                0: { font: "times", fontStyle: "bold", textColor: [14, 14, 14] },
                2: { halign: "center" },
                3: { halign: "center" },
                4: { halign: "center", fontStyle: "bold", textColor: [14, 14, 14] },
                5: { halign: "center", fontStyle: "bold", textColor: [200, 57, 43] },
            },
            alternateRowStyles: {
                fillColor: [237, 232, 219],
                textColor: [51, 51, 51],
            },
            bodyStyles: {
                fillColor: [245, 240, 232],
                textColor: [51, 51, 51],
            },
            foot: [[
                {
                    content: `Term ${term.termNumber} Average`,
                    colSpan: 4,
                    styles: {
                        font: "times",
                        fontStyle: "bold",
                        fillColor: [20, 30, 48],
                        textColor: [255, 255, 255],
                        fontSize: 9.5,
                    },
                },
                {
                    content: `${term.averageScore?.toFixed(1) ?? "—"}%`,
                    colSpan: 2,
                    styles: {
                        font: "times",
                        fontStyle: "bold",
                        fillColor: [20, 30, 48],
                        textColor: [255, 255, 255],
                        fontSize: 9.5,
                        halign: "center",
                    },
                },
            ]],
            footStyles: {
                font: "times",
                fontSize: 9.5,
                fillColor: [14, 14, 14],
                textColor: [245, 240, 232],
                lineColor: [200, 57, 43],
                lineWidth: 0.4,
            },
            showFoot: "lastPage",
            margin: { left: 14, right: 14 },
            didDrawPage: (data) => {
                if (data.pageNumber > 1) {
                    pdfHeader(doc, {
                        schoolName,
                        title: "Full Academic Transcript (cont.)",
                        subtitle: `${transcript.studentName} — ${transcript.sessionName}`,
                        pageWidth,
                    });
                }
            },
        });

        currentY = doc.lastAutoTable.finalY + 8;

        // Page break between terms if needed, except after last
        if (idx < (transcript.terms.length - 1) && currentY > 240) {
            doc.addPage();
            currentY = pdfHeader(doc, { schoolName, title: "Full Academic Transcript (cont.)", subtitle: `${transcript.studentName} — ${transcript.sessionName}`, pageWidth });
        }
    });

    doc.save(`Transcript_${transcript.studentName}_${transcript.sessionName}.pdf`.replace(/\s+/g, "_"));
}

// ─────────────────────────────────────────────
// SIDEBAR NAVIGATION
// ─────────────────────────────────────────────
function Sidebar({ role, currentPage, setPage, schoolName, onLogout }) {
    const [collapsed, setCollapsed] = useState(false);

    const navItems = {
        SYSTEM_ADMIN: [
            { id: "dashboard", label: "Dashboard", icon: "◈" },
            { id: "schools", label: "Schools", icon: "🏫" },
            { id: "settings", label: "Settings", icon: "⚙" },
        ],
        SCHOOL_ADMIN: [
            { id: "dashboard", label: "Dashboard", icon: "◈" },
            { id: "sessions", label: "Sessions", icon: "📅" },
            { id: "classes", label: "Classes", icon: "🏛" },
            { id: "subjects", label: "Subjects", icon: "📚" },
            { id: "teachers", label: "Teachers", icon: "👩‍🏫" },
            { id: "students", label: "Students", icon: "🎓" },
            { id: "examinations", label: "Examinations", icon: "📝" },
            { id: "timetables", label: "Timetables", icon: "🗓" },
            { id: "config", label: "Score Config", icon: "⚖" },
            { id: "settings", label: "Settings", icon: "⚙" },
        ],
        TEACHER: [
            { id: "dashboard", label: "Dashboard", icon: "◈" },
            { id: "my-classes", label: "My Classes", icon: "🏛" },
            { id: "my-subjects", label: "My Subjects", icon: "📚" },
            { id: "results", label: "Enter Results", icon: "📝" },
            { id: "settings", label: "Settings", icon: "⚙" },
        ],
        STUDENT: [
            { id: "dashboard", label: "Dashboard", icon: "◈" },
            { id: "my-subjects", label: "My Subjects", icon: "📚" },
            { id: "report-card", label: "Report Card", icon: "📊" },
            { id: "transcript", label: "Transcript", icon: "📜" },
            { id: "settings", label: "Settings", icon: "⚙" },
        ],
    };

    const items = navItems[role] || [];
    const w = collapsed ? 60 : "var(--sidebar-w)";

    return (
        <>
            <style>{`
            main { margin-left: ${collapsed ? "60px" : "var(--sidebar-w)"} !important; }
        `}</style>
            <div style={{
                width: w, minWidth: w, height: "100vh", background: "var(--bg-1)",
                borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column",
                position: "fixed", left: 0, top: 0, zIndex: 100,
                transition: "width .22s cubic-bezier(.4,0,.2,1)", overflow: "hidden",
                animation: "slideIn .3s ease",
            }}>
                {/* ── Logo / collapse button — always visible at top ── */}
                <div style={{
                    padding: collapsed ? "22px 0 18px" : "22px 20px 18px",
                    borderBottom: "1px solid var(--border)",
                    display: "flex", alignItems: "center",
                    justifyContent: collapsed ? "center" : "space-between",
                    gap: 8, transition: "padding .22s",
                    flexShrink: 0,
                }}>
                    {!collapsed && (
                        <div style={{ minWidth: 0 }}>
                            <div style={{ fontFamily: "var(--font-head)", fontWeight: 800, fontSize: 20, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
                                <span style={{ color: "var(--accent)" }}>{APP_NAME_1}</span>{APP_NAME_2}
                            </div>
                            {schoolName && <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{schoolName}</div>}
                        </div>
                    )}
                    <button onClick={() => setCollapsed(c => !c)} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        style={{ flexShrink: 0, width: 26, height: 26, borderRadius: "var(--radius)", border: "1px solid var(--border)", background: "var(--bg-3)", color: "var(--text-2)", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .15s" }}
                        onMouseEnter={e => { e.currentTarget.style.background = "var(--accent-dim)"; e.currentTarget.style.color = "var(--accent)"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "var(--bg-3)"; e.currentTarget.style.color = "var(--text-2)"; }}
                    >{collapsed ? "›" : "‹"}</button>
                </div>

                {/* ── Role badge — always visible, flexShrink: 0 ── */}
                {!collapsed && (
                    <div style={{ padding: "12px 20px", flexShrink: 0 }}>
                        <Badge color={role === "SYSTEM_ADMIN" ? "purple" : role === "SCHOOL_ADMIN" ? "blue" : role === "TEACHER" ? "green" : "warn"}>
                            {role?.replace("_", " ")}
                        </Badge>
                    </div>
                )}

                {/* ── Nav items — scrollable ── */}
                <nav style={{
                    flex: 1,
                    padding: collapsed ? "8px 6px" : "8px 12px",
                    display: "flex", flexDirection: "column", gap: 2,
                    transition: "padding .22s",
                    overflowY: "auto",
                    overflowX: "hidden",
                }}>
                    {items.map(item => {
                        const active = currentPage === item.id;
                        return (
                            <button key={item.id} onClick={() => setPage(item.id)} title={collapsed ? item.label : undefined}
                                style={{
                                    display: "flex", alignItems: "center",
                                    justifyContent: collapsed ? "center" : "flex-start",
                                    gap: collapsed ? 0 : 12,
                                    padding: collapsed ? "10px 0" : "10px 12px",
                                    borderRadius: "var(--radius)", border: "none", width: "100%", textAlign: "left",
                                    background: active ? "var(--accent-dim)" : "transparent",
                                    color: active ? "var(--accent)" : "var(--text-2)",
                                    fontSize: 13, fontWeight: active ? 600 : 400, cursor: "pointer",
                                    transition: "all .15s", whiteSpace: "nowrap", overflow: "hidden",
                                    fontFamily: "var(--font-body)",
                                    flexShrink: 0,
                                }}
                                onMouseEnter={e => { if (!active) e.currentTarget.style.background = "var(--bg-2)"; }}
                                onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
                            >
                                <span style={{ fontSize: 17, width: 22, textAlign: "center", flexShrink: 0 }}>{item.icon}</span>
                                {!collapsed && (
                                    <>
                                        <span style={{ flex: 1 }}>{item.label}</span>
                                        {active && <div style={{ width: 4, height: 4, borderRadius: "50%", background: "var(--accent)", flexShrink: 0 }} />}
                                    </>
                                )}
                            </button>
                        );
                    })}
                </nav>

                {/* ── Sign out — always pinned at bottom ── */}
                <div style={{
                    padding: collapsed ? "12px 6px" : "16px",
                    borderTop: "1px solid var(--border)",
                    transition: "padding .22s",
                    flexShrink: 0,
                }}>
                    <button onClick={onLogout} title={collapsed ? "Sign out" : undefined}
                        style={{
                            display: "flex", alignItems: "center",
                            justifyContent: collapsed ? "center" : "flex-start",
                            gap: collapsed ? 0 : 10, width: "100%",
                            padding: collapsed ? "10px 0" : "10px 12px",
                            borderRadius: "var(--radius)", border: "none", background: "transparent",
                            color: "var(--text-3)", fontSize: 13, cursor: "pointer", transition: "all .15s",
                            whiteSpace: "nowrap", overflow: "hidden", fontFamily: "var(--font-body)",
                        }}
                        onMouseEnter={e => { e.currentTarget.style.color = "var(--danger)"; e.currentTarget.style.background = "var(--danger-dim)"; }}
                        onMouseLeave={e => { e.currentTarget.style.color = "var(--text-3)"; e.currentTarget.style.background = "transparent"; }}
                    >
                        <span style={{ fontSize: 17, width: 22, textAlign: "center", flexShrink: 0 }}>⎋</span>
                        {!collapsed && <span>Sign out</span>}
                    </button>
                </div>
            </div>
        </>
    );
}

// ─────────────────────────────────────────────
// LOGIN PAGE
// ─────────────────────────────────────────────
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

function LoginPage() {
    const { login } = useAuth();
    const toast = useToast();
    const [form, setForm] = useState({ email: "", password: "" });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [failCount, setFailCount] = useState(0);
    const [lockedUntil, setLockedUntil] = useState(null);
    const [lockCountdown, setLockCountdown] = useState(0);
    const [showForgot, setShowForgot] = useState(false);
    const [showReset, setShowReset] = useState(false);
    const [forgotEmail, setForgotEmail] = useState("");
    const [forgotLoading, setForgotLoading] = useState(false);
    const [resetForm, setResetForm] = useState({ token: "", newPassword: "" });
    const [resetLoading, setResetLoading] = useState(false);

    useEffect(() => {
        if (!lockedUntil) return;
        const tick = setInterval(() => {
            const remaining = Math.ceil((lockedUntil - Date.now()) / 1000);
            if (remaining <= 0) {
                setLockedUntil(null);
                setLockCountdown(0);
                setFailCount(0);
                clearInterval(tick);
            } else {
                setLockCountdown(remaining);
            }
        }, 500);
        return () => clearInterval(tick);
    }, [lockedUntil]);

    const isLocked = lockedUntil && Date.now() < lockedUntil;

    const handleLogin = async () => {
        if (isLocked) return;
        const errs = {};
        if (!form.email) errs.email = "Email is required";
        if (!form.password) errs.password = "Password is required";
        if (Object.keys(errs).length) { setErrors(errs); return; }
        setLoading(true);
        try {
            await login(form.email, form.password);
            toast.success("Welcome back!");
            setFailCount(0);
        } catch (e) {
            const newCount = failCount + 1;
            setFailCount(newCount);
            if (newCount >= MAX_LOGIN_ATTEMPTS) {
                const until = Date.now() + LOCKOUT_SECONDS * 1000;
                setLockedUntil(until);
                setErrors({ password: `Too many failed attempts. Try again in ${LOCKOUT_SECONDS}s.` });
                toast.error("Account temporarily locked due to too many failed attempts.");
            } else {
                toast.error(e.message || "Login failed");
                setErrors({ password: `Invalid credentials (${newCount}/${MAX_LOGIN_ATTEMPTS} attempts)` });
            }
        } finally { setLoading(false); }
    };

    const handleForgotPassword = async () => {
        if (!forgotEmail) return;
        setForgotLoading(true);
        try {
            await api.forgotPassword({ email: forgotEmail });
            // Always 200 per spec — don't reveal whether account exists
            toast.info("If an account exists for that email, a reset link has been sent.");
            setShowForgot(false);
            setForgotEmail("");
            setShowReset(true); // let them enter the token they receive
        } catch (e) {
            toast.error(e.message);
        }
        setForgotLoading(false);
    };

    const handleResetPassword = async () => {
        if (!resetForm.token || resetForm.newPassword.length < 8) return;
        setResetLoading(true);
        try {
            await api.resetPassword(resetForm);
            toast.success("Password reset successfully. Please sign in.");
            setShowReset(false);
            setResetForm({ token: "", newPassword: "" });
        } catch (e) {
            toast.error(e.message);
        }
        setResetLoading(false);
    };

    return (
        <div style={{
            minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
            background: "var(--bg)",
            backgroundImage: "radial-gradient(ellipse at 20% 50%, rgba(79,142,247,0.06) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(167,139,250,0.05) 0%, transparent 50%)",
        }}>
            <div style={{
                position: "fixed", inset: 0, opacity: 0.03, pointerEvents: "none",
                backgroundImage: "linear-gradient(var(--text) 1px, transparent 1px), linear-gradient(90deg, var(--text) 1px, transparent 1px)",
                backgroundSize: "48px 48px",
            }} />

            <div className="fade-up" style={{ width: "100%", maxWidth: 400, padding: 20 }}>
                <div style={{ textAlign: "center", marginBottom: 40 }}>
                    <div style={{ fontFamily: "var(--font-head)", fontWeight: 800, fontSize: 36, letterSpacing: "-0.03em", marginBottom: 8 }}>
                        <span style={{ color: "var(--accent)" }}>{APP_NAME_1}</span>{APP_NAME_2}
                    </div>
                    <p style={{ color: "var(--text-3)", fontSize: 14 }}>School management platform</p>
                </div>

                <Card style={{ padding: 32 }}>
                    <h2 style={{ fontSize: 20, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 24 }}>Sign in to your account</h2>

                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <Input label="Email address" type="email" placeholder="you@school.edu"
                            value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                            error={errors.email} icon="✉" />
                        <Input label="Password" type="password" placeholder="••••••••"
                            value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                            onKeyDown={e => e.key === "Enter" && handleLogin()}
                            error={errors.password} icon="🔒" />
                    </div>

                    <Btn onClick={handleLogin} loading={loading} disabled={!!isLocked} style={{ width: "100%", marginTop: 24, height: 44 }} size="lg">
                        {isLocked ? `Locked — wait ${lockCountdown}s` : "Sign In"}
                    </Btn>

                    <button
                        onClick={() => setShowForgot(true)}
                        style={{
                            background: "none", border: "none", color: "var(--accent)",
                            fontSize: 13, cursor: "pointer", marginTop: 14,
                            width: "100%", textAlign: "center", fontFamily: "var(--font-body)",
                        }}
                    >
                        Forgot your password?
                    </button>

                    <div style={{ marginTop: 20, padding: "14px", background: "var(--bg-2)", borderRadius: "var(--radius)", fontSize: 12, color: "var(--text-3)" }}>
                        <strong style={{ color: "var(--text-2)" }}>Dev credentials:</strong><br />
                        admin@betaschool.io / changeme
                    </div>
                </Card>
            </div>

            <Modal open={showForgot} onClose={() => setShowForgot(false)} title="Reset Password">
                <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 16 }}>
                    Enter your account email. If it exists, you'll receive a reset link.
                </p>
                <Input
                    label="Email address"
                    type="email"
                    icon="✉"
                    placeholder="you@school.edu"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleForgotPassword()}
                />
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowForgot(false)}>Cancel</Btn>
                    <Btn loading={forgotLoading} disabled={!forgotEmail} onClick={handleForgotPassword}>
                        Send Reset Link
                    </Btn>
                </div>
            </Modal>

            <Modal open={showReset} onClose={() => setShowReset(false)} title="Enter New Password">
                <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 16 }}>
                    Paste the token from your reset email and choose a new password.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Input
                        label="Reset token"
                        placeholder="Paste token from email"
                        value={resetForm.token}
                        onChange={e => setResetForm(f => ({ ...f, token: e.target.value }))}
                    />
                    <Input
                        label="New password"
                        type="password"
                        placeholder="Min. 8 characters"
                        value={resetForm.newPassword}
                        onChange={e => setResetForm(f => ({ ...f, newPassword: e.target.value }))}
                        onKeyDown={e => e.key === "Enter" && handleResetPassword()}
                    />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowReset(false)}>Cancel</Btn>
                    <Btn
                        loading={resetLoading}
                        disabled={!resetForm.token || resetForm.newPassword.length < 8}
                        onClick={handleResetPassword}
                    >
                        Reset Password
                    </Btn>
                </div>
            </Modal>
        </div>
    );
}

// ─────────────────────────────────────────────
// SYSTEM ADMIN PAGES
// ─────────────────────────────────────────────
function SystemAdminDashboard() {
    const [schools, setSchools] = useState([]);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    useEffect(() => {
        api.getAllSchools(0, 100).then(r => setSchools(r.data?.content || [])).catch(() => toast.error("Failed to load schools")).finally(() => setLoading(false));
    }, []);

    const active = schools.filter(s => s.status === "ACTIVE").length;
    const suspended = schools.filter(s => s.status === "SUSPENDED").length;

    return (
        <div className="fade-up">
            <SectionHeader title="Platform Overview" subtitle="Manage all registered schools" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 32 }}>
                <StatCard label="Total Schools" value={loading ? "—" : schools.length} icon="🏫" color="blue" />
                <StatCard label="Active Schools" value={loading ? "—" : active} icon="✅" color="green" />
                <StatCard label="Suspended" value={loading ? "—" : suspended} icon="⏸" color="warn" />
                <StatCard label="Deactivated" value={loading ? "—" : schools.filter(s => s.status === "DEACTIVATED").length} icon="🚫" color="purple" />
            </div>

            <Card>
                <h3 style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>Recent Schools</h3>
                <Table
                    loading={loading}
                    columns={[
                        { label: "School Name", key: "name" },
                        { label: "Slug", key: "slug" },
                        { label: "Email", key: "email" },
                        { label: "Status", render: r => <Badge color={r.status === "ACTIVE" ? "green" : r.status === "SUSPENDED" ? "warn" : "red"}>{r.status}</Badge> },
                        { label: "Created", render: r => r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—" },
                    ]}
                    data={schools.slice(0, 10)}
                />
            </Card>
        </div>
    );
}

function SchoolsPage() {
    const [schools, setSchools] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [createForm, setCreateForm] = useState({ name: "", slug: "", email: "", phone: "", address: "", adminEmail: "", adminPassword: "", adminSurname: "", adminOtherNames: "" });
    const [creating, setCreating] = useState(false);
    const [page, setPage] = useState(0);
    const [total, setTotal] = useState(0);
    const [suspendTarget, setSuspendTarget] = useState(null);
    const [suspendReason, setSuspendReason] = useState("");
    const [suspending, setSuspending] = useState(false);
    const [deactivateTarget, setDeactivateTarget] = useState(null);
    const [deactivateReason, setDeactivateReason] = useState("");
    const [deactivating, setDeactivating] = useState(false);
    const [viewSchool, setViewSchool] = useState(null);
    const [viewLoading, setViewLoading] = useState(false);
    const toast = useToast();

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const r = await api.getAllSchools(page, 20);
            setSchools(r.data?.content || []);
            setTotal(r.data?.totalElements || 0);
        } catch { toast.error("Failed to load schools"); }
        setLoading(false);
    }, [page]);

    useEffect(() => { load(); }, [load]);

    const handleCreate = async () => {
        setCreating(true);
        try {
            await api.registerSchool(createForm);
            toast.success("School registered successfully");
            setShowCreate(false);
            setCreateForm({ name: "", slug: "", email: "", phone: "", address: "", adminEmail: "", adminPassword: "", adminSurname: "", adminOtherNames: "" });
            await load();
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const handleSuspendConfirm = async () => {
        if (!suspendReason.trim()) return;
        setSuspending(true);
        try {
            await api.suspendSchool(suspendTarget.id, suspendReason.trim());
            toast.success("School suspended");
            setSuspendTarget(null);
            load();
        } catch (e) { toast.error(e.message); }
        setSuspending(false);
    };

    const handleReactivate = async (school) => {
        try {
            await api.reactivateSchool(school.id);
            toast.success("School reactivated");
            load();
        } catch (e) { toast.error(e.message); }
    };

    const handleDeactivateConfirm = async () => {
        if (!deactivateReason.trim()) return;
        setDeactivating(true);
        try {
            await api.deactivateSchool(deactivateTarget.id, deactivateReason.trim());
            toast.success("School permanently deactivated");
            setDeactivateTarget(null);
            load();
        } catch (e) { toast.error(e.message); }
        setDeactivating(false);
    };

    const handleViewSchool = async (id) => {
        setViewLoading(true);
        setViewSchool({ id }); // open modal immediately with loading state
        try {
            const r = await api.getSchool(id);
            setViewSchool(r.data);
        } catch (e) {
            toast.error(e.message);
            setViewSchool(null);
        }
        setViewLoading(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Schools" subtitle={`${total} schools registered on the platform`}
                action={<Btn onClick={() => setShowCreate(true)} icon="+" size="sm">Register School</Btn>} />
            <Card>
                <Table
                    loading={loading}
                    columns={[
                        { label: "Name", render: r => <span style={{ fontWeight: 600 }}>{r.name}</span> },
                        { label: "Slug", key: "slug" },
                        { label: "Email", key: "email" },
                        { label: "Status", render: r => <Badge color={r.status === "ACTIVE" ? "green" : r.status === "SUSPENDED" ? "warn" : "red"}>{r.status}</Badge> },
                        { label: "Created", render: r => r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—" },
                        {
                            label: "Actions", render: r => (
                                <div style={{ display: "flex", gap: 8 }}>
                                    <Btn size="sm" variant="ghost" onClick={() => handleViewSchool(r.id)}>View</Btn>
                                    {r.status === "ACTIVE" && <Btn size="sm" variant="warn" onClick={() => { setSuspendTarget(r); setSuspendReason(""); }}>Suspend</Btn>}
                                    {r.status === "SUSPENDED" && <Btn size="sm" variant="success" onClick={() => handleReactivate(r)}>Reactivate</Btn>}
                                    {r.status !== "DEACTIVATED" && <Btn size="sm" variant="danger" onClick={() => { setDeactivateTarget(r); setDeactivateReason(""); }}>Deactivate</Btn>}
                                </div>
                            )
                        },
                    ]}
                    data={schools}
                    emptyMsg="No schools registered yet"
                />
                {total > 20 && (
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
                        <Btn variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</Btn>
                        <Btn variant="ghost" size="sm" disabled={(page + 1) * 20 >= total} onClick={() => setPage(p => p + 1)}>Next →</Btn>
                    </div>
                )}
            </Card>

            {/* Register school modal */}
            <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Register New School" width={560}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                    <Input label="School Name" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} placeholder="Greenfield Academy" />
                    <Input label="Slug (URL identifier)" value={createForm.slug} onChange={e => setCreateForm(f => ({ ...f, slug: e.target.value }))} placeholder="greenfield" />
                    <Input label="School Email" type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} placeholder="contact@school.edu" />
                    <Input label="Phone" value={createForm.phone} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} placeholder="+234 800 000 0000" />
                    <div style={{ gridColumn: "1/-1" }}>
                        <Input label="Address" value={createForm.address} onChange={e => setCreateForm(f => ({ ...f, address: e.target.value }))} placeholder="12 School Road, Lagos" />
                    </div>
                    <div style={{ gridColumn: "1/-1", paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                        <div style={{ fontSize: 12, color: "var(--text-2)", fontWeight: 600, marginBottom: 12, letterSpacing: "0.03em" }}>ADMIN ACCOUNT</div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                            <Input label="Admin Surname" value={createForm.adminSurname} onChange={e => setCreateForm(f => ({ ...f, adminSurname: e.target.value }))} />
                            <Input label="Admin Other Names" value={createForm.adminOtherNames} onChange={e => setCreateForm(f => ({ ...f, adminOtherNames: e.target.value }))} />
                            <Input label="Admin Email" type="email" value={createForm.adminEmail} onChange={e => setCreateForm(f => ({ ...f, adminEmail: e.target.value }))} />
                            <Input label="Admin Password" type="password" value={createForm.adminPassword} onChange={e => setCreateForm(f => ({ ...f, adminPassword: e.target.value }))} />
                        </div>
                    </div>
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Btn>
                    <Btn loading={creating} onClick={handleCreate}>Register School</Btn>
                </div>
            </Modal>

            {/* Suspend modal */}
            <Modal open={!!suspendTarget} onClose={() => setSuspendTarget(null)} title={`Suspend: ${suspendTarget?.name || ""}`}>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ padding: "12px 14px", background: "var(--warn-dim)", border: "1px solid rgba(245,158,11,.3)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--warn)" }}>
                        ⚠ This will immediately prevent all users of <strong>{suspendTarget?.name}</strong> from logging in.
                    </div>
                    <Input label="Reason for suspension" placeholder="e.g. Unpaid subscription, policy violation…"
                        value={suspendReason} onChange={e => setSuspendReason(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && handleSuspendConfirm()} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setSuspendTarget(null)}>Cancel</Btn>
                    <Btn variant="warn" loading={suspending} disabled={!suspendReason.trim()} onClick={handleSuspendConfirm}>Suspend School</Btn>
                </div>
            </Modal>

            {/* Deactivate modal — permanently irreversible */}
            <Modal open={!!deactivateTarget} onClose={() => setDeactivateTarget(null)} title={`Deactivate: ${deactivateTarget?.name || ""}`}>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ padding: "12px 14px", background: "var(--danger-dim)", border: "1px solid rgba(244,63,94,.3)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--danger)" }}>
                        🚫 <strong>This action is irreversible.</strong> Permanently deactivating <strong>{deactivateTarget?.name}</strong> cannot be undone.
                    </div>
                    <Input label="Reason for permanent deactivation" placeholder="e.g. School closed down, fraud detected…"
                        value={deactivateReason} onChange={e => setDeactivateReason(e.target.value)} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setDeactivateTarget(null)}>Cancel</Btn>
                    <Btn variant="danger" loading={deactivating} disabled={!deactivateReason.trim()} onClick={handleDeactivateConfirm}>Permanently Deactivate</Btn>
                </div>
            </Modal>

            {/* School detail modal */}
            <Modal open={!!viewSchool} onClose={() => setViewSchool(null)} title={viewSchool?.name || "School Details"} width={500}>
                {viewLoading ? (
                    <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
                        <Spinner size={28} />
                    </div>
                ) : viewSchool && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                        {[
                            ["Status", <Badge color={viewSchool.status === "ACTIVE" ? "green" : viewSchool.status === "SUSPENDED" ? "warn" : "red"}>{viewSchool.status}</Badge>],
                            ["Slug", viewSchool.slug || "—"],
                            ["Email", viewSchool.email || "—"],
                            ["Phone", viewSchool.phone || "—"],
                            ["Address", viewSchool.address || "—"],
                            ["Total Users", viewSchool.totalUsers ?? "—"],
                            ["Created", viewSchool.createdAt ? new Date(viewSchool.createdAt).toLocaleDateString() : "—"],
                            ["Activated", viewSchool.activatedAt ? new Date(viewSchool.activatedAt).toLocaleString() : "—"],
                            ["Deactivated", viewSchool.deactivatedAt ? new Date(viewSchool.deactivatedAt).toLocaleString() : "—"],
                            ["Deactivation Reason", viewSchool.deactivationReason || "—"],
                        ].map(([label, value], i) => (
                            <div key={i} style={{
                                display: "flex", justifyContent: "space-between", alignItems: "center",
                                padding: "12px 0", borderBottom: "1px solid var(--border)",
                            }}>
                                <span style={{ fontSize: 13, color: "var(--text-2)", flexShrink: 0 }}>{label}</span>
                                <span style={{ fontSize: 13, fontWeight: 500, textAlign: "right", marginLeft: 16 }}>{value}</span>
                            </div>
                        ))}
                    </div>
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setViewSchool(null)}>Close</Btn>
                </div>
            </Modal>
        </div>
    );
}

function SchoolConfigPage() {
    const [config, setConfig] = useState(null);
    const [loading, setLoading] = useState(true);
    const [ratioForm, setRatioForm] = useState({ caWeight: 40, examWeight: 60 });
    const [savingRatio, setSavingRatio] = useState(false);
    const [bands, setBands] = useState([]);
    const [savingGrading, setSavingGrading] = useState(false);
    const [savingDisplay, setSavingDisplay] = useState(false);
    const toast = useToast();

    const load = async () => {
        setLoading(true);
        try {
            const r = await api.getScoreConfig();
            const cfg = r.data;
            setConfig(cfg);
            setRatioForm({ caWeight: cfg.caWeight ?? 40, examWeight: cfg.examWeight ?? 60 });
            setBands(cfg.gradingBands?.length
                ? cfg.gradingBands.map(b => ({ grade: b.grade, minScore: b.minScore, maxScore: b.maxScore }))
                : [
                    { grade: "A", minScore: 75, maxScore: 100 },
                    { grade: "B", minScore: 65, maxScore: 74 },
                    { grade: "C", minScore: 55, maxScore: 64 },
                    { grade: "D", minScore: 45, maxScore: 54 },
                    { grade: "F", minScore: 0, maxScore: 44 },
                ]);
        } catch { toast.error("Failed to load score config"); }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const handleCaWeightChange = (val) => {
        const ca = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
        setRatioForm({ caWeight: ca, examWeight: 100 - ca });
    };

    const handleSaveRatio = async () => {
        if (ratioForm.caWeight + ratioForm.examWeight !== 100) { toast.warn("CA weight + Exam weight must equal 100"); return; }
        setSavingRatio(true);
        try {
            await api.setScoreRatio(ratioForm);
            toast.success("Score ratio updated");
            load();
        } catch (e) { toast.error(e.message); }
        setSavingRatio(false);
    };

    const handleTogglePosition = async (val) => {
        setSavingDisplay(true);
        try {
            await api.setReportCardDisplay({ showStudentPosition: val });
            toast.success(`Report card will now show ${val ? "position" : "term grade"}`);
            load();
        } catch (e) { toast.error(e.message); }
        setSavingDisplay(false);
    };

    const updateBand = (i, field, value) =>
        setBands(prev => prev.map((b, idx) => idx === i ? { ...b, [field]: field === "grade" ? value : parseInt(value, 10) || 0 } : b));
    const addBand = () => setBands(prev => [...prev, { grade: "", minScore: 0, maxScore: 0 }]);
    const removeBand = (i) => setBands(prev => prev.filter((_, idx) => idx !== i));

    const gradingErrors = (() => {
        const errs = [];
        const sorted = [...bands].sort((a, b) => a.minScore - b.minScore);
        const grades = bands.map(b => b.grade.toUpperCase());
        if (new Set(grades).size !== grades.length) errs.push("Grade labels must be unique.");
        for (let i = 0; i < bands.length; i++) {
            if (!bands[i].grade.trim()) errs.push(`Band ${i + 1}: grade label is required.`);
            if (bands[i].minScore > bands[i].maxScore) errs.push(`Band ${i + 1} (${bands[i].grade}): minScore must be ≤ maxScore.`);
        }
        if (sorted.length > 0) {
            if (sorted[0].minScore !== 0) errs.push("Bands must start from 0.");
            if (sorted[sorted.length - 1].maxScore !== 100) errs.push("Bands must reach 100.");
            for (let i = 1; i < sorted.length; i++) {
                if (sorted[i].minScore !== sorted[i - 1].maxScore + 1) {
                    errs.push(`Gap or overlap between bands: ${sorted[i - 1].maxScore} and ${sorted[i].minScore}.`);
                }
            }
        }
        return errs;
    })();

    const handleSaveGrading = async () => {
        if (gradingErrors.length > 0) { toast.warn("Fix grading scale errors before saving"); return; }
        setSavingGrading(true);
        try {
            await api.setGradingScale({ bands });
            toast.success("Grading scale updated");
            load();
        } catch (e) { toast.error(e.message); }
        setSavingGrading(false);
    };

    if (loading) return <div style={{ display: "flex", justifyContent: "center", padding: 60 }}><Spinner size={32} /></div>;

    const showPosition = config?.showStudentPosition ?? true;

    return (
        <div className="fade-up">
            <SectionHeader title="Score Configuration" subtitle="Set your school's CA/exam ratio and grading scale" />

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
                {/* Current config summary */}
                <Card style={{ background: "var(--accent-dim)", border: "1px solid rgba(79,142,247,.25)" }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent)", letterSpacing: "0.05em", marginBottom: 12 }}>CURRENT RATIO</div>
                    <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                        <div style={{ textAlign: "center" }}>
                            <div style={{ fontSize: 36, fontWeight: 800, fontFamily: "var(--font-head)", color: "var(--accent)" }}>{config?.caWeight ?? 40}</div>
                            <div style={{ fontSize: 11, color: "var(--text-2)" }}>CA / Test</div>
                        </div>
                        <div style={{ fontSize: 24, color: "var(--text-3)" }}>:</div>
                        <div style={{ textAlign: "center" }}>
                            <div style={{ fontSize: 36, fontWeight: 800, fontFamily: "var(--font-head)", color: "var(--accent)" }}>{config?.examWeight ?? 60}</div>
                            <div style={{ fontSize: 11, color: "var(--text-2)" }}>Exam</div>
                        </div>
                        <div style={{ marginLeft: "auto" }}>
                            <Badge color="blue">{config?.ratioLabel || `${config?.caWeight}:${config?.examWeight}`}</Badge>
                        </div>
                    </div>
                </Card>

                {/* Ratio editor */}
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>Update Score Ratio</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 16 }}>
                        <div>
                            <Input label="CA / Test Weight" type="number" min="0" max="100"
                                value={ratioForm.caWeight} onChange={e => handleCaWeightChange(e.target.value)} />
                            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>Continuous assessment score max</div>
                        </div>
                        <div>
                            <Input label="Exam Weight" type="number" min="0" max="100"
                                value={ratioForm.examWeight} disabled style={{ opacity: 0.6 }} />
                            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>Auto-calculated (100 − CA)</div>
                        </div>
                    </div>
                    {ratioForm.caWeight + ratioForm.examWeight !== 100 && (
                        <div style={{ fontSize: 11, color: "var(--danger)", marginBottom: 12 }}>⚠ Weights must sum to 100</div>
                    )}
                    <Btn loading={savingRatio} onClick={handleSaveRatio} disabled={ratioForm.caWeight + ratioForm.examWeight !== 100}>
                        Save Ratio
                    </Btn>
                </Card>
            </div>

            {/* Report card display mode */}
            <Card style={{ marginBottom: 24 }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 20 }}>
                    <div style={{ flex: 1 }}>
                        <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 6 }}>
                            Report Card Display Mode
                        </h3>
                        <p style={{ fontSize: 12, color: "var(--text-2)", lineHeight: 1.6 }}>
                            Controls what students see on their report card summary line.
                        </p>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
                            {/* Option A — Show Position */}
                            <button
                                onClick={() => !savingDisplay && !showPosition && handleTogglePosition(true)}
                                style={{
                                    padding: "14px 16px", borderRadius: "var(--radius)", cursor: savingDisplay ? "not-allowed" : "pointer",
                                    border: `2px solid ${showPosition ? "var(--accent)" : "var(--border)"}`,
                                    background: showPosition ? "var(--accent-dim)" : "var(--bg-2)",
                                    textAlign: "left", transition: "all .15s", fontFamily: "var(--font-body)",
                                }}
                            >
                                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                    <div style={{
                                        width: 14, height: 14, borderRadius: "50%", flexShrink: 0,
                                        border: `2px solid ${showPosition ? "var(--accent)" : "var(--text-3)"}`,
                                        background: showPosition ? "var(--accent)" : "transparent",
                                    }} />
                                    <span style={{ fontSize: 13, fontWeight: 600, color: showPosition ? "var(--accent)" : "var(--text)" }}>
                                        Show Class Position
                                    </span>
                                </div>
                                <div style={{ fontSize: 11, color: "var(--text-2)", lineHeight: 1.5, paddingLeft: 22 }}>
                                    Displays the student's rank within the class.
                                </div>
                                <div style={{
                                    marginTop: 10, padding: "8px 10px", borderRadius: 8,
                                    background: showPosition ? "rgba(79,142,247,0.1)" : "var(--bg-3)",
                                    fontSize: 11, color: "var(--text-2)", fontFamily: "monospace",
                                }}>
                                    Position: #3 &nbsp;|&nbsp; Average: 74.2%
                                </div>
                            </button>

                            {/* Option B — Show Term Grade */}
                            <button
                                onClick={() => !savingDisplay && showPosition && handleTogglePosition(false)}
                                style={{
                                    padding: "14px 16px", borderRadius: "var(--radius)", cursor: savingDisplay ? "not-allowed" : "pointer",
                                    border: `2px solid ${!showPosition ? "var(--accent)" : "var(--border)"}`,
                                    background: !showPosition ? "var(--accent-dim)" : "var(--bg-2)",
                                    textAlign: "left", transition: "all .15s", fontFamily: "var(--font-body)",
                                }}
                            >
                                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                    <div style={{
                                        width: 14, height: 14, borderRadius: "50%", flexShrink: 0,
                                        border: `2px solid ${!showPosition ? "var(--accent)" : "var(--text-3)"}`,
                                        background: !showPosition ? "var(--accent)" : "transparent",
                                    }} />
                                    <span style={{ fontSize: 13, fontWeight: 600, color: !showPosition ? "var(--accent)" : "var(--text)" }}>
                                        Show Term Grade
                                    </span>
                                </div>
                                <div style={{ fontSize: 11, color: "var(--text-2)", lineHeight: 1.5, paddingLeft: 22 }}>
                                    Hides rank — shows overall term grade instead.
                                </div>
                                <div style={{
                                    marginTop: 10, padding: "8px 10px", borderRadius: 8,
                                    background: !showPosition ? "rgba(79,142,247,0.1)" : "var(--bg-3)",
                                    fontSize: 11, color: "var(--text-2)", fontFamily: "monospace",
                                }}>
                                    Average: 74.2% &nbsp;|&nbsp; Term Grade: B
                                </div>
                            </button>
                        </div>

                        {savingDisplay && (
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, fontSize: 12, color: "var(--text-2)" }}>
                                <Spinner size={14} /> Saving…
                            </div>
                        )}
                    </div>
                </div>
            </Card>

            {/* Grading scale editor */}
            <Card>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <div>
                        <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)" }}>Grading Scale</h3>
                        <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 3 }}>
                            Bands must cover 0–100 with no gaps or overlaps. Scores are based on the combined total (CA + Exam).
                        </p>
                    </div>
                    <Btn size="sm" variant="ghost" onClick={addBand}>+ Add Band</Btn>
                </div>

                {gradingErrors.length > 0 && (
                    <div style={{ padding: "10px 14px", background: "var(--danger-dim)", border: "1px solid rgba(244,63,94,.3)", borderRadius: "var(--radius)", marginBottom: 16 }}>
                        {gradingErrors.map((e, i) => <div key={i} style={{ fontSize: 12, color: "var(--danger)" }}>⚠ {e}</div>)}
                    </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "80px 1fr 1fr auto", gap: 10, padding: "0 4px" }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.05em" }}>GRADE</div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.05em" }}>MIN SCORE</div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.05em" }}>MAX SCORE</div>
                        <div />
                    </div>
                    {bands.map((band, i) => (
                        <div key={i} style={{ display: "grid", gridTemplateColumns: "80px 1fr 1fr auto", gap: 10, alignItems: "center", padding: "10px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                            <Input value={band.grade} onChange={e => updateBand(i, "grade", e.target.value)} placeholder="A" style={{ height: 34, textAlign: "center", fontWeight: 700 }} />
                            <Input type="number" min="0" max="100" value={band.minScore} onChange={e => updateBand(i, "minScore", e.target.value)} style={{ height: 34 }} />
                            <Input type="number" min="0" max="100" value={band.maxScore} onChange={e => updateBand(i, "maxScore", e.target.value)} style={{ height: 34 }} />
                            <Btn size="sm" variant="danger" onClick={() => removeBand(i)} disabled={bands.length <= 1}>✕</Btn>
                        </div>
                    ))}
                </div>

                {gradingErrors.length === 0 && bands.length > 0 && (
                    <div style={{ marginBottom: 16, padding: "12px 14px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", letterSpacing: "0.05em", marginBottom: 8 }}>PREVIEW</div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                            {[...bands].sort((a, b) => b.minScore - a.minScore).map((b, i) => (
                                <div key={i} style={{
                                    padding: "4px 12px", borderRadius: 99, fontSize: 12, fontWeight: 600,
                                    background: ["var(--accent-2-dim)", "var(--accent-dim)", "var(--purple-dim)", "var(--warn-dim)", "var(--danger-dim)"][i % 5],
                                    color: ["var(--accent-2)", "var(--accent)", "var(--purple)", "var(--warn)", "var(--danger)"][i % 5],
                                    border: `1px solid ${["rgba(52,211,153,.3)", "rgba(79,142,247,.3)", "rgba(167,139,250,.3)", "rgba(245,158,11,.3)", "rgba(244,63,94,.3)"][i % 5]}`,
                                }}>
                                    {b.grade}: {b.minScore}–{b.maxScore}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <Btn loading={savingGrading} onClick={handleSaveGrading} disabled={gradingErrors.length > 0}>
                    Save Grading Scale
                </Btn>
            </Card>
        </div>
    );
}

// ─────────────────────────────────────────────
// SCHOOL ADMIN PAGES
// ─────────────────────────────────────────────
function SchoolAdminDashboard({ user }) {
    const [currentSession, setCurrentSession] = useState(null);
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [studentCount, setStudentCount] = useState("—");
    const toast = useToast();

    useEffect(() => {
        Promise.all([
            api.getCurrentSession().catch(() => null),
            api.getTeachers().catch(() => ({ data: [] })),
            api.getStudents("", 0, 1).catch(() => null),
        ]).then(([sess, teachers, students]) => {
            setCurrentSession(sess?.data || null);
            setTeachers(teachers?.data || []);
            if (students?.data?.totalElements !== undefined) setStudentCount(students.data.totalElements);
        }).finally(() => setLoading(false));
    }, []);

    return (
        <div className="fade-up">
            <SectionHeader
                title={`Welcome back`}
                subtitle={currentSession ? `Active session: ${currentSession.sessionName}` : "No active session — set one to get started"}
            />

            {!currentSession && !loading && (
                <div style={{ background: "var(--warn-dim)", border: "1px solid rgba(245,158,11,.3)", borderRadius: "var(--radius)", padding: "14px 18px", marginBottom: 24, fontSize: 13, color: "var(--warn)" }}>
                    ⚠ No current session is set. Go to <strong>Sessions</strong> to create and activate one.
                </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 32 }}>
                <StatCard label="Total Teachers" value={loading ? "—" : teachers.length} icon="👩‍🏫" color="blue" />
                <StatCard label="Total Students" value={studentCount} icon="🎓" color="green" />
                <StatCard label="Current Session" value={loading ? "—" : currentSession?.sessionName || "None"} icon="📅" color="purple" />
                <StatCard label="Session Status" value={loading ? "—" : currentSession ? "Active" : "Not Set"} icon="🟢" color={currentSession ? "green" : "warn"} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>Recent Teachers</h3>
                    {loading ? <div className="skeleton" style={{ height: 120 }} /> : teachers.length === 0 ? (
                        <EmptyState icon="👩‍🏫" title="No teachers yet" desc="Add your first teacher to get started" />
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {teachers.slice(0, 5).map(t => (
                                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>
                                        {t.surname[0]}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 13, fontWeight: 500 }}>{t.surname}, {t.otherNames}</div>
                                        <div style={{ fontSize: 11, color: "var(--text-3)" }}>{t.email || "No email"}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>Quick Actions</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {[
                            { label: "Create New Session", desc: "Set up a new academic year", icon: "📅" },
                            { label: "Register Teacher", desc: "Add a new teacher to your school", icon: "👩‍🏫" },
                            { label: "Enroll Student", desc: "Register and enroll a new student", icon: "🎓" },
                            { label: "Create Examination", desc: "Set up an exam for a class subject", icon: "📝" },
                        ].map((action, i) => (
                            <div key={i} style={{
                                display: "flex", alignItems: "center", gap: 14, padding: "12px 14px",
                                background: "var(--bg-2)", borderRadius: "var(--radius)", cursor: "pointer",
                                transition: "all .15s", border: "1px solid transparent",
                            }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--border-strong)"; e.currentTarget.style.background = "var(--bg-3)"; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.background = "var(--bg-2)"; }}
                            >
                                <span style={{ fontSize: 20 }}>{action.icon}</span>
                                <div>
                                    <div style={{ fontSize: 13, fontWeight: 500 }}>{action.label}</div>
                                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>{action.desc}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
}

function SessionsPage({ user }) {
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({ sessionName: "", startDate: "", closingDate: "" });
    const [expanded, setExpanded] = useState(null);
    const [classSessions, setClassSessions] = useState({});
    const [classes, setClasses] = useState([]);
    const toast = useToast();

    const load = async () => {
        setLoading(true);
        try {
            const [s, c] = await Promise.all([api.getSessions(), api.getClasses()]);
            setSessions(s.data || []);
            setClasses(c.data || []);
        } catch { toast.error("Failed to load"); }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const handleCreate = async () => {
        setCreating(true);
        try {
            await api.createSession(form);
            toast.success("Session created");
            setShowCreate(false);
            setForm({ sessionName: "", startDate: "", closingDate: "" });
            load();
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const handleSetCurrent = async (id) => {
        try {
            await api.setCurrentSession(id);
            toast.success("Session set as current");
            load();
        } catch (e) { toast.error(e.message); }
    };

    const loadClassSessions = async (sessionId) => {
        if (classSessions[sessionId]) return;
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(prev => ({ ...prev, [sessionId]: r.data || [] }));
    };

    const handleOpenClass = async (sessionId, classId) => {
        try {
            await api.openClassInSession(sessionId, classId);
            toast.success("Class opened in session");
            setClassSessions(prev => { const next = { ...prev }; delete next[sessionId]; return next; });
            setTimeout(() => loadClassSessions(sessionId), 300);
        } catch (e) { toast.error(e.message); }
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Academic Sessions" subtitle="Manage academic years and class-session mappings"
                action={<Btn onClick={() => setShowCreate(true)} icon="+" size="sm">New Session</Btn>} />

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {loading ? Array(3).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 72, borderRadius: "var(--radius-lg)" }} />) :
                    sessions.length === 0 ? <EmptyState icon="📅" title="No sessions yet" desc="Create your first academic session to get started" /> :
                        sessions.map(s => (
                            <Card key={s.id} style={{ padding: 0, overflow: "hidden" }}>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", cursor: "pointer" }}
                                    onClick={() => { setExpanded(expanded === s.id ? null : s.id); if (expanded !== s.id) loadClassSessions(s.id); }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                                        <div style={{ width: 42, height: 42, borderRadius: "var(--radius)", background: s.isCurrent ? "var(--accent-dim)" : "var(--bg-3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>📅</div>
                                        <div>
                                            <div style={{ fontWeight: 700, fontSize: 15, fontFamily: "var(--font-head)", display: "flex", alignItems: "center", gap: 8 }}>
                                                {s.sessionName}
                                                {s.isCurrent && <Badge color="green">Current</Badge>}
                                            </div>
                                            <div style={{ fontSize: 12, color: "var(--text-3)" }}>{s.startDate} → {s.closingDate}</div>
                                        </div>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                        {!s.isCurrent && <Btn size="sm" variant="ghost" onClick={e => { e.stopPropagation(); handleSetCurrent(s.id); }}>Set Current</Btn>}
                                        <span style={{ color: "var(--text-3)", fontSize: 18 }}>{expanded === s.id ? "▾" : "▸"}</span>
                                    </div>
                                </div>
                                {expanded === s.id && (
                                    <div style={{ borderTop: "1px solid var(--border)", padding: "16px 24px", background: "var(--bg-2)" }}>
                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                                            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", letterSpacing: "0.05em" }}>CLASSES IN THIS SESSION</div>
                                            <Select style={{ width: 180, height: 32, fontSize: 12 }} onChange={e => { if (e.target.value) handleOpenClass(s.id, e.target.value); }}>
                                                <option value="">+ Add class to session</option>
                                                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                            </Select>
                                        </div>
                                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                            {(classSessions[s.id] || []).length === 0 ? (
                                                <span style={{ fontSize: 13, color: "var(--text-3)" }}>No classes assigned yet</span>
                                            ) : (
                                                (classSessions[s.id] || []).map(cs => (
                                                    <div key={cs.id} style={{ padding: "6px 10px", background: "var(--bg-3)", border: "1px solid var(--border)", borderRadius: 99, fontSize: 12, fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}><span>{cs.className}</span><span style={{ color: "var(--text-3)", fontSize: 10 }}>#{cs.id}</span></div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </Card>
                        ))}
            </div>

            <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Academic Session">
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Input label="Session Name" value={form.sessionName} onChange={e => setForm(f => ({ ...f, sessionName: e.target.value }))} placeholder="e.g. 2024/2025" />
                    <Input label="Start Date" type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
                    <Input label="Closing Date" type="date" value={form.closingDate} onChange={e => setForm(f => ({ ...f, closingDate: e.target.value }))} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Btn>
                    <Btn loading={creating} onClick={handleCreate}>Create Session</Btn>
                </div>
            </Modal>
        </div>
    );
}

function ClassesPage() {
    const [classes, setClasses] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [newName, setNewName] = useState("");
    const [creating, setCreating] = useState(false);
    const [selectedClass, setSelectedClass] = useState(null);
    const [classSubjects, setClassSubjects] = useState([]);
    const [terms, setTerms] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [students, setStudents] = useState([]);
    const [activeTab, setActiveTab] = useState("subjects");
    const toast = useToast();

    const load = async () => {
        setLoading(true);
        try {
            const [c, s, subj] = await Promise.all([api.getClasses(), api.getSessions(), api.getSubjects()]);
            setClasses(c.data || []);
            setSessions(s.data || []);
            setSubjects(subj.data || []);
        } catch { toast.error("Failed to load"); }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const handleCreate = async () => {
        if (!newName.trim()) return;
        setCreating(true);
        try {
            await api.createClass(newName);
            toast.success("Class created");
            setShowCreate(false);
            setNewName("");
            load();
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const loadClassDetails = async (cls, session) => {
        if (!session || !session.id) return;
        const r = await api.getClassSessions(session.id).catch(() => ({ data: [] }));
        const cs = (r.data || []).find(x => Number(x.classId) === Number(cls.id));
        if (!cs) { toast.warn("This class hasn't been opened in the current session yet."); return; }
        const [subj, tm, stu] = await Promise.all([
            api.getClassSubjects(cs.id),
            api.getTerms(cs.id),
            api.getStudentsByClass(cs.id),
        ]);
        setClassSubjects(subj.data || []);
        setTerms(tm.data || []);
        setStudents(stu.data || []);
        setSelectedClass({ ...cls, classSessionId: cs.id });
    };

    const handleAddSubject = async (subjectId, isElective) => {
        if (!selectedClass?.classSessionId) return;
        try {
            await api.addSubjectToClass(selectedClass.classSessionId, subjectId, isElective);
            toast.success("Subject added");
            const r = await api.getClassSubjects(selectedClass.classSessionId);
            setClassSubjects(r.data || []);
        } catch (e) { toast.error(e.message); }
    };

    // FIX: wire subject type toggle to the PATCH endpoint
    const handleToggleSubjectType = async (classSubjectId, currentlyElective) => {
        try {
            await api.updateSubjectType(classSubjectId, !currentlyElective);
            toast.success(`Subject changed to ${!currentlyElective ? "elective" : "compulsory"}${!currentlyElective ? "" : " — all class students auto-enrolled"}`);
            const r = await api.getClassSubjects(selectedClass.classSessionId);
            setClassSubjects(r.data || []);
        } catch (e) { toast.error(e.message); }
    };

    const handleCreateTerm = async (termNumber) => {
        if (!selectedClass?.classSessionId) return;
        try {
            await api.createTerm(selectedClass.classSessionId, termNumber);
            toast.success(`Term ${termNumber} created`);
            const r = await api.getTerms(selectedClass.classSessionId);
            setTerms(r.data || []);
        } catch (e) { toast.error(e.message); }
    };

    const currentSession = sessions.find(s => s.isCurrent) || sessions[0];

    return (
        <div className="fade-up" style={{ display: "grid", gridTemplateColumns: selectedClass ? "280px 1fr" : "1fr", gap: 20 }}>
            <div>
                <SectionHeader title="Classes" subtitle={`${classes.length} classes`}
                    action={<Btn onClick={() => setShowCreate(true)} icon="+" size="sm">New</Btn>} />
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {loading ? Array(4).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 56, borderRadius: "var(--radius)" }} />) :
                        classes.map(cls => (
                            <button key={cls.id} onClick={() => { setSelectedClass(cls); if (currentSession) loadClassDetails(cls, currentSession); else toast.warn("No active session set"); }}
                                style={{
                                    display: "flex", alignItems: "center", justifyContent: "space-between",
                                    padding: "14px 16px", background: selectedClass?.id === cls.id ? "var(--accent-dim)" : "var(--bg-1)",
                                    border: `1px solid ${selectedClass?.id === cls.id ? "var(--accent)" : "var(--border)"}`,
                                    borderRadius: "var(--radius)", cursor: "pointer", width: "100%",
                                    color: selectedClass?.id === cls.id ? "var(--accent)" : "var(--text)",
                                    fontFamily: "var(--font-body)", fontSize: 14, fontWeight: 500,
                                    transition: "all .15s",
                                }}>
                                <span>🏛 {cls.name}</span>
                                <span style={{ fontSize: 12, color: "var(--text-3)" }}>→</span>
                            </button>
                        ))}
                </div>
            </div>

            {selectedClass && (
                <div className="fade-up">
                    <SectionHeader title={selectedClass.name} subtitle={currentSession ? `Session: ${currentSession.sessionName}` : "No active session"} />

                    <div style={{ display: "flex", gap: 4, marginBottom: 20, background: "var(--bg-2)", padding: 4, borderRadius: "var(--radius)", width: "fit-content" }}>
                        {["subjects", "terms", "students"].map(tab => (
                            <button key={tab} onClick={() => setActiveTab(tab)} style={{
                                padding: "7px 18px", borderRadius: 8, border: "none", cursor: "pointer",
                                background: activeTab === tab ? "var(--bg-1)" : "transparent",
                                color: activeTab === tab ? "var(--text)" : "var(--text-2)",
                                fontSize: 13, fontWeight: activeTab === tab ? 600 : 400,
                                textTransform: "capitalize", fontFamily: "var(--font-body)",
                                boxShadow: activeTab === tab ? "var(--shadow)" : "none",
                                transition: "all .15s",
                            }}>{tab}</button>
                        ))}
                    </div>

                    {activeTab === "subjects" && (
                        <Card>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                                <h3 style={{ fontSize: 15, fontWeight: 700 }}>Subjects</h3>
                                <div style={{ display: "flex", gap: 8 }}>
                                    <Select style={{ width: 180, height: 34, fontSize: 12 }} onChange={e => { if (e.target.value) handleAddSubject(e.target.value, false); }}>
                                        <option value="">+ Compulsory subject</option>
                                        {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                    </Select>
                                    <Select style={{ width: 180, height: 34, fontSize: 12 }} onChange={e => { if (e.target.value) handleAddSubject(e.target.value, true); }}>
                                        <option value="">+ Elective subject</option>
                                        {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                    </Select>
                                </div>
                            </div>
                            {/* FIX: Added type toggle column — calls PATCH /classes/class-sessions/subjects/{id}/type */}
                            <Table
                                columns={[
                                    { label: "Subject", render: r => <span style={{ fontWeight: 500 }}>{r.subjectName}</span> },
                                    { label: "Type", render: r => <Badge color={r.isElective ? "warn" : "blue"}>{r.isElective ? "Elective" : "Compulsory"}</Badge> },
                                    { label: "Teacher", render: r => r.teacherName || <span style={{ color: "var(--text-3)" }}>Unassigned</span> },
                                    {
                                        label: "Toggle Type", render: r => (
                                            <Btn size="sm" variant="ghost" onClick={() => handleToggleSubjectType(r.id, r.isElective)}>
                                                → {r.isElective ? "Compulsory" : "Elective"}
                                            </Btn>
                                        )
                                    },
                                ]}
                                data={classSubjects}
                                emptyMsg="No subjects added yet"
                            />
                        </Card>
                    )}

                    {activeTab === "terms" && (
                        <Card>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                                <h3 style={{ fontSize: 15, fontWeight: 700 }}>Terms</h3>
                                <div style={{ display: "flex", gap: 8 }}>
                                    {[1, 2, 3].filter(n => !terms.find(t => t.termNumber === n)).map(n => (
                                        <Btn key={n} size="sm" variant="ghost" onClick={() => handleCreateTerm(n)}>+ Term {n}</Btn>
                                    ))}
                                </div>
                            </div>
                            {terms.length === 0 ? <EmptyState icon="📅" title="No terms created" desc="Create up to 3 terms for this class-session" /> :
                                <div style={{ display: "flex", gap: 12 }}>
                                    {terms.map(t => (
                                        <Card key={t.id} style={{ flex: 1, textAlign: "center", padding: 20 }}>
                                            <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "var(--font-head)", color: "var(--accent)" }}>T{t.termNumber}</div>
                                            <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>Term {t.termNumber}</div>
                                            <div style={{ fontSize: 11, color: "var(--text-2)", marginTop: 3 }}>{t.className}</div>
                                            <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>{t.sessionName}</div>
                                        </Card>
                                    ))}
                                </div>}
                        </Card>
                    )}

                    {activeTab === "students" && (
                        <Card>
                            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Students ({students.length})</h3>
                            <Table
                                columns={[
                                    { label: "Name", render: r => <span style={{ fontWeight: 500 }}>{r.fullName || `${r.surname}, ${r.otherNames}`}</span> },
                                    { label: "Email", render: r => r.email || <span style={{ color: "var(--text-3)" }}>—</span> },
                                ]}
                                data={students}
                                emptyMsg="No students enrolled in this class"
                            />
                        </Card>
                    )}
                </div>
            )}

            <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create New Class">
                <Input label="Class Name" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. JSS 1, SS 3A" />
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Btn>
                    <Btn loading={creating} onClick={handleCreate}>Create Class</Btn>
                </div>
            </Modal>
        </div>
    );
}

function SubjectsPage() {
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newName, setNewName] = useState("");
    const [creating, setCreating] = useState(false);
    const toast = useToast();

    const load = async () => {
        setLoading(true);
        const r = await api.getSubjects().catch(() => ({ data: [] }));
        setSubjects(r.data || []);
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const handleCreate = async () => {
        if (!newName.trim()) return;
        setCreating(true);
        try {
            await api.createSubject(newName);
            toast.success("Subject created");
            setNewName("");
            load();
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Subjects" subtitle="Manage school-level subjects" />
            <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 20 }}>
                <Card style={{ height: "fit-content" }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Add Subject</h3>
                    <Input label="Subject Name" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Mathematics"
                        onKeyDown={e => e.key === "Enter" && handleCreate()} />
                    <Btn loading={creating} onClick={handleCreate} style={{ width: "100%", marginTop: 12 }}>Add Subject</Btn>
                </Card>
                <Card>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {loading ? Array(8).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 36, width: 120, borderRadius: 99 }} />) :
                            subjects.length === 0 ? <EmptyState icon="📚" title="No subjects yet" desc="Add your first subject" /> :
                                subjects.map(s => (
                                    <div key={s.id} style={{
                                        padding: "8px 18px", background: "var(--bg-2)", border: "1px solid var(--border)",
                                        borderRadius: 99, fontSize: 13, fontWeight: 500,
                                        display: "flex", alignItems: "center", gap: 8,
                                    }}>
                                        📚 {s.name}
                                        <span style={{ fontSize: 11, color: "var(--text-3)", background: "var(--bg-3)", padding: "2px 6px", borderRadius: 99 }}>#{s.id}</span>
                                    </div>
                                ))}
                    </div>
                </Card>
            </div>
        </div>
    );
}

function TeachersPage({ user }) {
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [showAssign, setShowAssign] = useState(null);
    const [form, setForm] = useState({ surname: "", otherNames: "", email: "" });
    const [creating, setCreating] = useState(false);
    const [sessions, setSessions] = useState([]);
    const [classSessions, setClassSessions] = useState([]);
    const [classSubjects, setClassSubjects] = useState([]);
    const [assignForm, setAssignForm] = useState({
        classSessionId: "", selectedSubjectIds: [], isFormTeacher: false,
        reassign: false, setAsFormTeacher: true,
    });
    const [assigning, setAssigning] = useState(false);
    const [createUserForm, setCreateUserForm] = useState({ password: "" });
    const [showCreateUser, setShowCreateUser] = useState(null);
    const [viewTeacher, setViewTeacher] = useState(null);
    const [viewTeacherLoading, setViewTeacherLoading] = useState(false);
    const toast = useToast();

    const load = async () => {
        setLoading(true);
        try {
            const [t, s] = await Promise.all([api.getTeachers(), api.getSessions()]);
            setTeachers(t.data || []);
            setSessions(s.data || []);
        } catch { toast.error("Failed to load"); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const handleCreate = async () => {
        setCreating(true);
        try {
            const r = await api.createTeacher(form);
            toast.success("Teacher registered");
            setShowCreate(false);
            setForm({ surname: "", otherNames: "", email: "" });
            setShowCreateUser({ teacherId: extractId(r.data), email: form.email });
            load();
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const handleCreateUser = async () => {
        if (!showCreateUser) return;
        setCreating(true);
        try {
            await api.createUser(user.schoolId, {
                email: showCreateUser.email,
                password: createUserForm.password,
                role: "TEACHER",
                profileId: showCreateUser.teacherId,
            });
            toast.success("Teacher login account created");
            setShowCreateUser(null);
            setCreateUserForm({ password: "" });
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    // FIX 2: always clear classSessions + classSubjects when closing the modal
    const closeAssignModal = () => {
        setShowAssign(null);
        setClassSessions([]);
        setClassSubjects([]);
        setAssignForm({
            classSessionId: "", selectedSubjectIds: [], isFormTeacher: false,
            reassign: false, setAsFormTeacher: true,
        });
    };

    const loadClassSessions = async (sessionId) => {
        if (!sessionId) { setClassSessions([]); return; }
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(r.data || []);
    };

    const loadClassSubjects = async (classSessionId) => {
        if (!classSessionId) { setClassSubjects([]); return; }
        const r = await api.getClassSubjects(classSessionId).catch(() => ({ data: [] }));
        setClassSubjects(r.data || []);
    };

    // Assign specific subjects (bulk or reassign)
    const handleAssign = async () => {
        setAssigning(true);
        try {
            if (assignForm.classSessionId) {
                await api.assignTeacherToClass(
                    showAssign.id, assignForm.classSessionId, assignForm.isFormTeacher
                );
            }
            if (assignForm.selectedSubjectIds.length > 0) {
                if (assignForm.reassign) {
                    for (const id of assignForm.selectedSubjectIds) {
                        await api.reassignTeacherToSubject(showAssign.id, id);
                    }
                } else {
                    const r = await api.bulkAssignTeacherToSubjects(
                        showAssign.id, assignForm.selectedSubjectIds
                    );
                    if (r.data?.skippedOtherTeacher > 0) {
                        toast.warn(
                            `${r.data.skippedOtherTeacher} subject(s) skipped — already have teachers: ` +
                            `${r.data.skippedSubjectNames.join(", ")}. Tick "force reassign" to override.`
                        );
                    }
                }
            }
            toast.success("Teacher assigned");
            closeAssignModal();
        } catch (e) { toast.error(e.message); }
        setAssigning(false);
    };

    // Assign all subjects (primary school form teacher)
    const handleAssignAll = async () => {
        if (!assignForm.classSessionId) return;
        setAssigning(true);
        try {
            const r = await api.assignFormTeacherToAllSubjects(
                showAssign.id, assignForm.classSessionId, assignForm.setAsFormTeacher ?? true,
            );
            const { assigned, alreadyOwned, skippedOtherTeacher, skippedSubjectNames } = r.data;
            if (skippedOtherTeacher > 0) {
                toast.warn(
                    `Assigned ${assigned} subject${assigned !== 1 ? "s" : ""}. ` +
                    `${skippedOtherTeacher} skipped (specialist already assigned): ${skippedSubjectNames?.join(", ") || "—"}`
                );
            } else {
                toast.success(
                    `Assigned to all ${assigned} subject${assigned !== 1 ? "s" : ""}` +
                    (alreadyOwned > 0 ? ` (${alreadyOwned} already owned)` : "") + "."
                );
            }
            closeAssignModal();
        } catch (e) { toast.error(e.message); }
        setAssigning(false);
    };

    // FIX 1: Unassign teacher from a specific subject, then refresh the subject list
    const handleUnassignSubject = async (classSubjectId, subjectName) => {
        try {
            await api.unassignTeacherFromSubject(showAssign.id, classSubjectId);
            toast.success(`Unassigned from ${subjectName}`);
            // Refresh the subject list so the unassigned subject shows no teacher
            if (assignForm.classSessionId) {
                const r = await api.getClassSubjects(assignForm.classSessionId).catch(() => ({ data: [] }));
                setClassSubjects(r.data || []);
            }
            // Remove from selected set if it was ticked
            setAssignForm(f => ({
                ...f,
                selectedSubjectIds: f.selectedSubjectIds.filter(id => id !== classSubjectId),
            }));
        } catch (e) { toast.error(e.message); }
    };

    // FIX 3: Deactivate/reactivate using the userId from TeacherSummary
    const handleToggleUserStatus = async (teacher) => {
        if (!teacher.userId) { toast.warn("No login account linked to this teacher."); return; }
        try {
            if (teacher.accountStatus === "ACTIVE") {
                await api.deactivateUser(teacher.userId);
                toast.success(`${teacher.surname}'s account deactivated`);
            } else {
                await api.reactivateUser(teacher.userId);
                toast.success(`${teacher.surname}'s account reactivated`);
            }
            load();
        } catch (e) { toast.error(e.message); }
    };

    const handleViewTeacher = async (id) => {
        setViewTeacherLoading(true);
        setViewTeacher({ id });
        try {
            const r = await api.getTeacher(id);
            setViewTeacher(r.data);
        } catch (e) {
            toast.error(e.message);
            setViewTeacher(null);
        }
        setViewTeacherLoading(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Teachers" subtitle={`${teachers.length} registered teachers`}
                action={<Btn onClick={() => setShowCreate(true)} icon="+" size="sm">Add Teacher</Btn>} />
            <Card>
                <Table
                    loading={loading}
                    columns={[
                        { label: "Name", render: r => <span style={{ fontWeight: 600 }}>{r.surname}, {r.otherNames}</span> },
                        { label: "Email", render: r => r.email || <span style={{ color: "var(--text-3)" }}>—</span> },
                        {
                            // FIX 3: status badge
                            label: "Status", render: r => {
                                if (!r.userId) return <Badge color="default">No account</Badge>;
                                const color = r.accountStatus === "ACTIVE" ? "green"
                                    : r.accountStatus === "INACTIVE" ? "red" : "warn";
                                return <Badge color={color}>{r.accountStatus}</Badge>;
                            }
                        },
                        {
                            label: "Actions", render: r => (
                                <div style={{ display: "flex", gap: 8 }}>
                                    <Btn size="sm" variant="ghost" onClick={() => handleViewTeacher(r.id)}>View</Btn>
                                    <Btn size="sm" variant="ghost" onClick={() => {
                                        setShowAssign(r);
                                        setClassSessions([]);
                                        setClassSubjects([]);
                                        setAssignForm({
                                            classSessionId: "", selectedSubjectIds: [], isFormTeacher: false,
                                            reassign: false, setAsFormTeacher: true,
                                        });
                                    }}>Assign</Btn>
                                    {/* FIX 3: toggle button text based on current status */}
                                    {r.userId && (
                                        <Btn
                                            size="sm"
                                            variant={r.accountStatus === "ACTIVE" ? "danger" : "success"}
                                            onClick={() => handleToggleUserStatus(r)}
                                        >
                                            {r.accountStatus === "ACTIVE" ? "Deactivate" : "Activate"}
                                        </Btn>
                                    )}
                                </div>
                            )
                        },
                    ]}
                    data={teachers}
                    emptyMsg="No teachers registered yet"
                />
            </Card>

            {/* Register Teacher modal */}
            <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Register Teacher">
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Input label="Surname" value={form.surname} onChange={e => setForm(f => ({ ...f, surname: e.target.value }))} />
                    <Input label="Other Names" value={form.otherNames} onChange={e => setForm(f => ({ ...f, otherNames: e.target.value }))} />
                    <Input label="Email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Btn>
                    <Btn loading={creating} onClick={handleCreate}>Register & Next</Btn>
                </div>
            </Modal>

            {/* Create Login Account modal */}
            <Modal open={!!showCreateUser} onClose={() => setShowCreateUser(null)} title="Create Login Account">
                <div style={{ padding: "12px 14px", background: "var(--accent-2-dim)", borderRadius: "var(--radius)", marginBottom: 16, fontSize: 13, color: "var(--accent-2)" }}>
                    ✓ Teacher profile created (ID: {showCreateUser?.teacherId}). Now create their login account.
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Input label="Email" value={showCreateUser?.email || ""} disabled />
                    <Input label="Temporary Password" type="password" value={createUserForm.password}
                        onChange={e => setCreateUserForm(f => ({ ...f, password: e.target.value }))}
                        placeholder="Min. 8 characters" />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreateUser(null)}>Skip</Btn>
                    <Btn loading={creating} onClick={handleCreateUser}>Create Account</Btn>
                </div>
            </Modal>

            {/* Assign modal — FIX 2: uses closeAssignModal to clear state on close */}
            <Modal open={!!showAssign} onClose={closeAssignModal} title={`Assign: ${showAssign?.surname || ""}`} width={540}>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

                    <Select label="Session" onChange={e => { loadClassSessions(e.target.value); }}>
                        <option value="">Select session</option>
                        {sessions.map(s => <option key={s.id} value={s.id}>{s.sessionName}</option>)}
                    </Select>

                    <div style={{ display: "flex", gap: 10 }}>
                        <Select label="Class" style={{ flex: 1 }} value={assignForm.classSessionId}
                            onChange={e => {
                                setAssignForm(f => ({ ...f, classSessionId: e.target.value, selectedSubjectIds: [] }));
                                loadClassSubjects(e.target.value);
                            }}>
                            <option value="">Select class</option>
                            {classSessions.map(cs => (
                                <option key={cs.id} value={cs.id}>
                                    {cs.className}{cs.sessionName ? ` — ${cs.sessionName}` : ""}
                                </option>
                            ))}
                        </Select>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6, justifyContent: "flex-end" }}>
                            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-2)", cursor: "pointer" }}>
                                <input type="checkbox" checked={assignForm.isFormTeacher}
                                    onChange={e => setAssignForm(f => ({ ...f, isFormTeacher: e.target.checked }))} />
                                Form Teacher
                            </label>
                        </div>
                    </div>

                    {/* Primary school shortcut */}
                    {assignForm.classSessionId && (
                        <div style={{
                            padding: "14px 16px", background: "var(--accent-dim)",
                            border: "1px solid rgba(79,142,247,0.3)", borderRadius: "var(--radius)",
                            display: "flex", flexDirection: "column", gap: 10,
                        }}>
                            <div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--accent)", marginBottom: 3 }}>
                                    Assign All Subjects at Once
                                </div>
                                <div style={{ fontSize: 12, color: "var(--text-2)", lineHeight: 1.5 }}>
                                    Assigns this teacher to every unowned subject in the class.
                                    Subjects already assigned to a specialist teacher are preserved.
                                </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-2)", cursor: "pointer" }}>
                                    <input type="checkbox" checked={assignForm.setAsFormTeacher ?? true}
                                        onChange={e => setAssignForm(f => ({ ...f, setAsFormTeacher: e.target.checked }))} />
                                    Set as form teacher
                                </label>
                                <Btn size="sm" variant="primary" loading={assigning}
                                    onClick={handleAssignAll} style={{ marginLeft: "auto" }}>
                                    Assign All Subjects
                                </Btn>
                            </div>
                        </div>
                    )}

                    {/* Divider */}
                    {assignForm.classSessionId && classSubjects.length > 0 && (
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
                            <span style={{ fontSize: 11, color: "var(--text-3)", whiteSpace: "nowrap" }}>
                                or assign / unassign specific subjects
                            </span>
                            <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
                        </div>
                    )}

                    {/* FIX 1 + 4: multi-select list with per-subject unassign button */}
                    {classSubjects.length > 0 && (
                        <div>
                            <label style={{
                                fontSize: 12, fontWeight: 500, color: "var(--text-2)",
                                letterSpacing: "0.03em", display: "block", marginBottom: 6,
                            }}>
                                Subjects
                            </label>
                            <div style={{
                                maxHeight: 220, overflowY: "auto",
                                display: "flex", flexDirection: "column", gap: 2,
                                background: "var(--bg-2)", borderRadius: "var(--radius)", padding: "6px 10px",
                            }}>
                                {classSubjects.map(cs => {
                                    const checked = assignForm.selectedSubjectIds.includes(cs.id);
                                    const ownedByThisTeacher = cs.teacherName &&
                                        // best-effort match — works when teacher name is populated
                                        showAssign && cs.teacherId === showAssign.id;
                                    const hasOtherTeacher = cs.teacherName && !ownedByThisTeacher;
                                    return (
                                        <div key={cs.id} style={{
                                            display: "flex", alignItems: "center", gap: 10,
                                            padding: "7px 4px", borderBottom: "1px solid var(--border)",
                                        }}>
                                            {/* Checkbox to select for (re)assignment */}
                                            <input type="checkbox" checked={checked}
                                                onChange={() => setAssignForm(f => ({
                                                    ...f,
                                                    selectedSubjectIds: checked
                                                        ? f.selectedSubjectIds.filter(id => id !== cs.id)
                                                        : [...f.selectedSubjectIds, cs.id],
                                                }))} />
                                            <span style={{ flex: 1, fontSize: 13 }}>{cs.subjectName}</span>
                                            {/* Current teacher name badge */}
                                            {cs.teacherName ? (
                                                <span style={{ fontSize: 11, color: "var(--text-3)" }}>
                                                    {cs.teacherName}
                                                </span>
                                            ) : (
                                                <span style={{ fontSize: 11, color: "var(--accent-2)", opacity: 0.7 }}>
                                                    unassigned
                                                </span>
                                            )}
                                            {/* FIX 1: Unassign button — only shown when subject has a teacher */}
                                            {cs.teacherName && (
                                                <Btn size="sm" variant="danger"
                                                    onClick={() => handleUnassignSubject(cs.id, cs.subjectName)}>
                                                    Unassign
                                                </Btn>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {assignForm.selectedSubjectIds.length > 0 && (
                                <label style={{
                                    display: "flex", alignItems: "center", gap: 8, fontSize: 12,
                                    color: "var(--text-2)", cursor: "pointer", marginTop: 8,
                                    padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)",
                                }}>
                                    <input type="checkbox" checked={assignForm.reassign}
                                        onChange={e => setAssignForm(f => ({ ...f, reassign: e.target.checked }))} />
                                    Selected subjects already have teachers — force reassign (PUT)
                                </label>
                            )}
                        </div>
                    )}
                </div>

                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={closeAssignModal}>Cancel</Btn>
                    <Btn loading={assigning} onClick={handleAssign}
                        disabled={!assignForm.classSessionId && assignForm.selectedSubjectIds.length === 0}>
                        Assign Selected
                    </Btn>
                </div>
            </Modal>

            {/* View Teacher modal */}
            <Modal open={!!viewTeacher} onClose={() => setViewTeacher(null)}
                title={viewTeacher?.surname ? `${viewTeacher.surname}, ${viewTeacher.otherNames}` : "Teacher Details"}
                width={460}>
                {viewTeacherLoading ? (
                    <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
                        <Spinner size={28} />
                    </div>
                ) : viewTeacher && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                        {[
                            ["Surname", viewTeacher.surname || "—"],
                            ["Other Names", viewTeacher.otherNames || "—"],
                            ["Email", viewTeacher.email || "—"],
                        ].map(([label, value], i) => (
                            <div key={i} style={{
                                display: "flex", justifyContent: "space-between", alignItems: "center",
                                padding: "12px 0", borderBottom: "1px solid var(--border)",
                            }}>
                                <span style={{ fontSize: 13, color: "var(--text-2)" }}>{label}</span>
                                <span style={{ fontSize: 13, fontWeight: 500 }}>{value}</span>
                            </div>
                        ))}
                    </div>
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setViewTeacher(null)}>Close</Btn>
                </div>
            </Modal>
        </div>
    );
}

function StudentsPage({ user }) {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(0);
    const [total, setTotal] = useState(0);
    const [showCreate, setShowCreate] = useState(false);
    const [form, setForm] = useState({ surname: "", otherNames: "", email: "" });
    const [creating, setCreating] = useState(false);
    const [sessions, setSessions] = useState([]);
    const [classSessions, setClassSessions] = useState([]);
    const [showEnroll, setShowEnroll] = useState(null);
    const [enrollForm, setEnrollForm] = useState({ classSessionId: "" });
    const [enrolling, setEnrolling] = useState(false);
    const [showCreateUser, setShowCreateUser] = useState(null);
    const [createUserPw, setCreateUserPw] = useState("");
    // FIX: elective enrollment state
    const [showElectives, setShowElectives] = useState(null); // { student, classSessionId }
    const [electiveSubjects, setElectiveSubjects] = useState([]);
    const [enrolledSubjectIds, setEnrolledSubjectIds] = useState(new Set());
    const [viewStudent, setViewStudent] = useState(null);
    const [viewStudentLoading, setViewStudentLoading] = useState(false);
    const toast = useToast();

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [r, s] = await Promise.all([api.getStudents(search, page, 20), api.getSessions()]);
            setStudents(r.data?.content || []);
            setTotal(r.data?.totalElements || 0);
            setSessions(s.data || []);
        } catch { toast.error("Failed to load students"); }
        setLoading(false);
    }, [search, page]);
    useEffect(() => { load(); }, [load]);

    const handleCreate = async () => {
        setCreating(true);
        try {
            const r = await api.createStudent(form);
            toast.success("Student registered");
            setShowCreate(false);
            setForm({ surname: "", otherNames: "", email: "" });
            setShowCreateUser({ studentId: extractId(r.data), email: form.email });
            load();
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const handleEnroll = async () => {
        if (!enrollForm.classSessionId) return;
        setEnrolling(true);
        try {
            await api.enrollStudentInClass(showEnroll.id, enrollForm.classSessionId);
            toast.success("Student enrolled (compulsory subjects auto-enrolled)");
            setShowEnroll(null);
        } catch (e) { toast.error(e.message); }
        setEnrolling(false);
    };

    const loadCSForSession = async (sessionId) => {
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(r.data || []);
    };

    const handleCreateUser = async () => {
        setCreating(true);
        try {
            await api.createUser(user.schoolId, { email: showCreateUser.email, password: createUserPw, role: "STUDENT", profileId: showCreateUser.studentId });
            toast.success("Student login created");
            setShowCreateUser(null);
            setCreateUserPw("");
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    // FIX: load elective subjects + student's current enrolled subjects
    const handleOpenElectives = async (student, classSessionId) => {
        try {
            const [electives, enrolled] = await Promise.all([
                api.getElectiveSubjects(classSessionId),
                api.getStudentSubjects(student.id, classSessionId),
            ]);
            setElectiveSubjects(electives.data || []);
            const enrolledIds = new Set((enrolled.data || []).filter(s => s.isElective).map(s => s.classSubjectId));
            setEnrolledSubjectIds(enrolledIds);
            setShowElectives({ student, classSessionId });
        } catch (e) { toast.error(e.message); }
    };

    const handleToggleElective = async (classSubjectId) => {
        if (!showElectives) return;
        const { student, classSessionId } = showElectives;
        const enrolled = enrolledSubjectIds.has(classSubjectId);
        try {
            if (enrolled) {
                await api.unenrollStudentFromSubject(student.id, classSubjectId);
                toast.success("Unenrolled from elective");
            } else {
                await api.enrollStudentInSubject(student.id, classSubjectId);
                toast.success("Enrolled in elective");
            }
            // Refresh enrolled set
            const r = await api.getStudentSubjects(student.id, classSessionId);
            setEnrolledSubjectIds(new Set((r.data || []).filter(s => s.isElective).map(s => s.classSubjectId)));
        } catch (e) { toast.error(e.message); }
    };

    const handleViewStudent = async (id) => {
        setViewStudentLoading(true);
        setViewStudent({ id });
        try {
            const r = await api.getStudent(id);
            setViewStudent(r.data);
        } catch (e) {
            toast.error(e.message);
            setViewStudent(null);
        }
        setViewStudentLoading(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Students" subtitle={`${total} students enrolled`}
                action={<Btn onClick={() => setShowCreate(true)} icon="+" size="sm">Add Student</Btn>} />
            <Card>
                <div style={{ marginBottom: 16 }}>
                    <Input icon="🔍" placeholder="Search students by name…" value={search}
                        onChange={e => { setSearch(e.target.value); setPage(0); }} />
                </div>
                <Table
                    loading={loading}
                    columns={[
                        { label: "Name", render: r => <span style={{ fontWeight: 600 }}>{r.fullName || `${r.surname}, ${r.otherNames}`}</span> },
                        { label: "Email", render: r => r.email || <span style={{ color: "var(--text-3)" }}>—</span> },
                        {
                            label: "Actions", render: r => (
                                <div style={{ display: "flex", gap: 8 }}>
                                    <Btn size="sm" variant="ghost" onClick={() => handleViewStudent(r.id)}>View</Btn>
                                    <Btn size="sm" variant="ghost" onClick={() => { setShowEnroll(r); setEnrollForm({ classSessionId: "" }); }}>Enroll</Btn>
                                </div>
                            )
                        },
                    ]}
                    data={students}
                    emptyMsg="No students found"
                />
                {total > 20 && (
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
                        <Btn variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</Btn>
                        <span style={{ fontSize: 12, color: "var(--text-2)", alignSelf: "center" }}>Page {page + 1} of {Math.ceil(total / 20)}</span>
                        <Btn variant="ghost" size="sm" disabled={(page + 1) * 20 >= total} onClick={() => setPage(p => p + 1)}>Next →</Btn>
                    </div>
                )}
            </Card>

            <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Register Student">
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Input label="Surname" value={form.surname} onChange={e => setForm(f => ({ ...f, surname: e.target.value }))} />
                    <Input label="Other Names" value={form.otherNames} onChange={e => setForm(f => ({ ...f, otherNames: e.target.value }))} />
                    <Input label="Email (optional)" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Btn>
                    <Btn loading={creating} onClick={handleCreate}>Register & Next</Btn>
                </div>
            </Modal>

            <Modal open={!!showCreateUser} onClose={() => setShowCreateUser(null)} title="Create Student Login">
                <div style={{ padding: "12px 14px", background: "var(--accent-2-dim)", borderRadius: "var(--radius)", marginBottom: 16, fontSize: 13, color: "var(--accent-2)" }}>
                    ✓ Student profile created (ID: {showCreateUser?.studentId})
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Input label="Email" value={showCreateUser?.email || ""} disabled />
                    <Input label="Temporary Password" type="password" value={createUserPw} onChange={e => setCreateUserPw(e.target.value)} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreateUser(null)}>Skip</Btn>
                    <Btn loading={creating} onClick={handleCreateUser}>Create Account</Btn>
                </div>
            </Modal>

            <Modal open={!!showEnroll} onClose={() => setShowEnroll(null)} title={`Enroll: ${showEnroll?.surname || ""}`}>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Select label="Session" onChange={e => loadCSForSession(e.target.value)}>
                        <option value="">Select session</option>
                        {sessions.map(s => <option key={s.id} value={s.id}>{s.sessionName}</option>)}
                    </Select>
                    <Select label="Class-Session" value={enrollForm.classSessionId} onChange={e => setEnrollForm(f => ({ ...f, classSessionId: e.target.value }))}>
                        <option value="">Select class</option>
                        {classSessions.map(cs => <option key={cs.id} value={cs.id}>{cs.className}{cs.sessionName ? ` — ${cs.sessionName}` : ""}</option>)}
                    </Select>
                    <div style={{ fontSize: 12, color: "var(--text-2)", background: "var(--bg-2)", padding: "10px 12px", borderRadius: "var(--radius)" }}>
                        ℹ Compulsory subjects will be auto-enrolled. Electives must be added separately.
                    </div>
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowEnroll(null)}>Cancel</Btn>
                    <Btn loading={enrolling} onClick={handleEnroll}>Enroll Student</Btn>
                    {enrollForm.classSessionId && (
                        <Btn variant="ghost" onClick={() => { handleOpenElectives(showEnroll, enrollForm.classSessionId); setShowEnroll(null); }}>
                            + Add Electives
                        </Btn>
                    )}
                </div>
            </Modal>

            {/* FIX: Elective subject enrollment modal */}
            <Modal open={!!showElectives} onClose={() => setShowElectives(null)} title={`Electives: ${showElectives?.student?.surname || ""}`} width={480}>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 360, overflowY: "auto" }}>
                    {electiveSubjects.length === 0 ? (
                        <EmptyState icon="📚" title="No elective subjects" desc="No elective subjects defined for this class-session" />
                    ) : electiveSubjects.map(s => {
                        const isEnrolled = enrolledSubjectIds.has(s.id);
                        return (
                            <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: "var(--bg-2)", borderRadius: "var(--radius)", border: `1px solid ${isEnrolled ? "rgba(52,211,153,.3)" : "var(--border)"}` }}>
                                <div>
                                    <div style={{ fontSize: 13, fontWeight: 500 }}>{s.subjectName}</div>
                                    {s.teacherName && <div style={{ fontSize: 11, color: "var(--text-3)" }}>{s.teacherName}</div>}
                                </div>
                                <Btn size="sm" variant={isEnrolled ? "danger" : "success"} onClick={() => handleToggleElective(s.id)}>
                                    {isEnrolled ? "Unenroll" : "Enroll"}
                                </Btn>
                            </div>
                        );
                    })}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setShowElectives(null)}>Done</Btn>
                </div>
            </Modal>

            <Modal open={!!viewStudent} onClose={() => setViewStudent(null)} title={viewStudent?.surname ? `${viewStudent.surname}, ${viewStudent.otherNames}` : "Student Details"} width={460}>
                {viewStudentLoading ? (
                    <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
                        <Spinner size={28} />
                    </div>
                ) : viewStudent && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                        {[
                            ["Surname", viewStudent.surname || "—"],
                            ["Other Names", viewStudent.otherNames || "—"],
                            ["Email", viewStudent.email || "—"],
                        ].map(([label, value], i) => (
                            <div key={i} style={{
                                display: "flex", justifyContent: "space-between", alignItems: "center",
                                padding: "12px 0", borderBottom: "1px solid var(--border)",
                            }}>
                                <span style={{ fontSize: 13, color: "var(--text-2)" }}>{label}</span>
                                <span style={{ fontSize: 13, fontWeight: 500 }}>{value}</span>
                            </div>
                        ))}
                    </div>
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setViewStudent(null)}>Close</Btn>
                </div>
            </Modal>
        </div>
    );
}

function ExaminationsPage() {
    const [sessions, setSessions] = useState([]);
    const [classSessions, setClassSessions] = useState([]);
    const [terms, setTerms] = useState([]);
    const [exams, setExams] = useState([]);
    const [classSubjects, setClassSubjects] = useState([]);
    const [selectedSession, setSelectedSession] = useState("");
    const [selectedCS, setSelectedCS] = useState("");
    const [selectedTerm, setSelectedTerm] = useState("");
    const [loading, setLoading] = useState(false);

    // School config for dynamic score limits
    const [scoreConfig, setScoreConfig] = useState({ caWeight: 40, examWeight: 60 });
    const [showCreate, setShowCreate] = useState(false);
    const [creating, setCreating] = useState(false);
    const [examForm, setExamForm] = useState({ termId: "", classSubjectId: "", examDate: "", examStartTime: "", durationMinutes: "", testMaxScore: "", examMaxScore: "" });
    const [showBulkResults, setShowBulkResults] = useState(null);
    const [showBulkTestScores, setShowBulkTestScores] = useState(null);
    const [students, setStudents] = useState([]);
    const [scores, setScores] = useState({});
    const [testScores, setTestScores] = useState({});
    const [existingResultIds, setExistingResultIds] = useState({});
    const [existingTestScoreIds, setExistingTestScoreIds] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [showEdit, setShowEdit] = useState(null);
    const [editForm, setEditForm] = useState({ examDate: "", examStartTime: "", durationMinutes: "", testMaxScore: "", examMaxScore: "" });
    const [editing, setEditing] = useState(false);
    const toast = useToast();

    useEffect(() => {
        Promise.all([
            api.getSessions(),
            api.getScoreConfig().catch(() => ({ data: { caWeight: 40, examWeight: 60 } })),
        ]).then(([sessRes, cfgRes]) => {
            setSessions(sessRes.data || []);
            if (cfgRes.data) setScoreConfig(cfgRes.data);
        }).catch(() => { });
    }, []);

    // Effective max scores: use exam's own values if set, else fall back to school config
    const effectiveTestMax = (exam) => exam?.testMaxScore ?? scoreConfig.caWeight ?? 40;
    const effectiveExamMax = (exam) => exam?.examMaxScore ?? scoreConfig.examWeight ?? 60;

    const handleSelectSession = async (sessionId) => {
        setSelectedSession(sessionId); setSelectedCS(""); setSelectedTerm(""); setExams([]);
        if (!sessionId) return;
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(r.data || []);
    };

    const handleSelectCS = async (csId) => {
        setSelectedCS(csId); setSelectedTerm(""); setExams([]);
        setStudents([]);
        if (!csId) return;
        const [t, subj] = await Promise.all([
            api.getTerms(csId).catch(() => ({ data: [] })),
            api.getClassSubjects(csId).catch(() => ({ data: [] })),
        ]);
        setTerms(t.data || []);
        setClassSubjects(subj.data || []);
    };

    const handleSelectTerm = async (termId) => {
        setSelectedTerm(termId);
        if (!termId) return;
        setLoading(true);
        const r = await api.getExaminationsByTerm(termId).catch(() => ({ data: [] }));
        setExams(r.data || []);
        setLoading(false);
    };

    const handleCreateExam = async () => {
        setCreating(true);
        try {
            const payload = {
                termId: parseInt(examForm.termId, 10),
                classSubjectId: parseInt(examForm.classSubjectId, 10),
            };
            if (examForm.examDate) payload.examDate = examForm.examDate;
            if (examForm.examStartTime) payload.examStartTime = examForm.examStartTime;
            if (examForm.durationMinutes) payload.durationMinutes = parseInt(examForm.durationMinutes, 10);
            if (examForm.testMaxScore) payload.testMaxScore = parseFloat(examForm.testMaxScore);
            if (examForm.examMaxScore) payload.examMaxScore = parseFloat(examForm.examMaxScore);
            await api.createExamination(payload);
            toast.success("Examination created");
            setShowCreate(false);
            if (selectedTerm) handleSelectTerm(selectedTerm);
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const handleUpdateExam = async () => {
        setEditing(true);
        try {
            const payload = {};
            if (editForm.examDate) payload.examDate = editForm.examDate;
            if (editForm.examStartTime) payload.examStartTime = editForm.examStartTime;
            if (editForm.durationMinutes) payload.durationMinutes = parseInt(editForm.durationMinutes, 10);
            if (editForm.testMaxScore) payload.testMaxScore = parseFloat(editForm.testMaxScore);
            if (editForm.examMaxScore) payload.examMaxScore = parseFloat(editForm.examMaxScore);
            await api.updateExamination(showEdit.id, payload);
            toast.success("Examination updated");
            setShowEdit(null);
            if (selectedTerm) handleSelectTerm(selectedTerm);
        } catch (e) { toast.error(e.message); }
        setEditing(false);
    };

    const handleOpenBulk = async (exam) => {
        setShowBulkResults(exam);
        setScores({});
        setExistingResultIds({});
        try {
            const [studentsRes, existingRes] = await Promise.all([
                api.getStudentsBySubject(exam.classSubjectId),
                api.getExistingScores(exam.id),
            ]);
            const enrolled = studentsRes.data || [];
            const examScores = existingRes.data?.examScores || {};
            const resultIds = existingRes.data?.resultIds || {};
            setStudents(enrolled);
            setExistingResultIds(resultIds);
            const initial = {};
            enrolled.forEach(s => {
                initial[s.id] = examScores[s.id] != null ? String(examScores[s.id]) : "";
            });
            setScores(initial);
        } catch { toast.error("Failed to load enrolled students"); }
    };

    const handleOpenBulkTestScores = async (exam) => {
        setShowBulkTestScores(exam);
        setTestScores({});
        setExistingTestScoreIds({});
        try {
            const [studentsRes, existingRes] = await Promise.all([
                api.getStudentsBySubject(exam.classSubjectId),
                api.getExistingScores(exam.id),
            ]);
            const enrolled = studentsRes.data || [];
            const caScores = existingRes.data?.testScores || {};
            const testScoreIds = existingRes.data?.testScoreIds || {};
            setStudents(enrolled);
            setExistingTestScoreIds(testScoreIds);
            const initial = {};
            enrolled.forEach(s => {
                initial[s.id] = caScores[s.id] != null ? String(caScores[s.id]) : "";
            });
            setTestScores(initial);
        } catch { toast.error("Failed to load enrolled students"); }
    };

    const handleBulkSubmit = async () => {
        const payload = Object.entries(scores)
            .filter(([, v]) => v !== "" && !isNaN(parseFloat(v)))
            .map(([studentId, score]) => ({
                studentId: parseInt(studentId),
                score: parseFloat(score),
                resultId: existingResultIds[studentId] ?? null,
            }));
        if (payload.length === 0) { toast.warn("Enter at least one score"); return; }
        setSubmitting(true);
        try {
            await api.bulkRecordResults(showBulkResults.id, payload);
            toast.success(`${payload.length} exam results saved`);
            setShowBulkResults(null);
        } catch (e) { toast.error(e.message); }
        setSubmitting(false);
    };

    const handleBulkTestScoreSubmit = async () => {
        const payload = Object.entries(testScores)
            .filter(([, v]) => v !== "" && !isNaN(parseFloat(v)))
            .map(([studentId, score]) => ({
                studentId: parseInt(studentId),
                score: parseFloat(score),
                testScoreId: existingTestScoreIds[studentId] ?? null,
            }));
        if (payload.length === 0) { toast.warn("Enter at least one score"); return; }
        setSubmitting(true);
        try {
            await api.bulkRecordTestScores(showBulkTestScores.id, payload);
            toast.success(`${payload.length} CA scores saved`);
            setShowBulkTestScores(null);
        } catch (e) { toast.error(e.message); }
        setSubmitting(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Examinations" subtitle="Create exams and record student results" />

            <Card style={{ marginBottom: 20 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                    <Select label="Session" value={selectedSession} onChange={e => handleSelectSession(e.target.value)}>
                        <option value="">Select session</option>
                        {sessions.map(s => <option key={s.id} value={s.id}>{s.sessionName}</option>)}
                    </Select>
                    <Select label="Class" value={selectedCS} onChange={e => handleSelectCS(e.target.value)} disabled={!selectedSession}>
                        <option value="">Select class</option>
                        {classSessions.map(cs => <option key={cs.id} value={cs.id}>{cs.className}{cs.sessionName ? ` — ${cs.sessionName}` : ""}</option>)}
                    </Select>
                    <Select label="Term" value={selectedTerm} onChange={e => handleSelectTerm(e.target.value)} disabled={!selectedCS}>
                        <option value="">Select term</option>
                        {terms.map(t => <option key={t.id} value={t.id}>Term {t.termNumber}</option>)}
                    </Select>
                </div>
            </Card>

            {/* Score config badge */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Badge color="blue">CA: {scoreConfig.caWeight} pts</Badge>
                <Badge color="purple">Exam: {scoreConfig.examWeight} pts</Badge>
                <span style={{ fontSize: 11, color: "var(--text-3)" }}>School default ratio — override per examination if needed</span>
            </div>

            {selectedTerm && (
                <div className="fade-up-1">
                    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
                        <Btn onClick={() => { setShowCreate(true); setExamForm({ termId: selectedTerm, classSubjectId: "", examDate: "", examStartTime: "", durationMinutes: "", testMaxScore: "", examMaxScore: "" }); }} size="sm" icon="+">
                            Create Examination
                        </Btn>
                    </div>
                    <Card>
                        <Table
                            loading={loading}
                            columns={[
                                { label: "Subject", render: r => <span style={{ fontWeight: 600 }}>{r.subjectName}</span> },
                                { label: "Term", render: r => r.termNumber ? <Badge color="blue">Term {r.termNumber}</Badge> : "—" },
                                { label: "Teacher", render: r => r.teacherName || <span style={{ color: "var(--text-3)" }}>Unassigned</span> },
                                { label: "Exam Date", render: r => r.examDate ? new Date(r.examDate).toLocaleDateString() : <span style={{ color: "var(--text-3)" }}>TBD</span> },
                                { label: "CA/Exam", render: r => <span style={{ fontSize: 11, color: "var(--text-2)" }}>{effectiveTestMax(r)}/{effectiveExamMax(r)}</span> },
                                {
                                    label: "Actions", render: r => (
                                        <div style={{ display: "flex", gap: 6 }}>
                                            <Btn size="sm" variant="warn" onClick={() => handleOpenBulkTestScores(r)}>CA Scores</Btn>
                                            <Btn size="sm" variant="success" onClick={() => handleOpenBulk(r)}>Exam Results</Btn>
                                            <Btn size="sm" variant="ghost" onClick={() => { setShowEdit(r); setEditForm({ examDate: r.examDate || "", examStartTime: "", durationMinutes: "", testMaxScore: effectiveTestMax(r), examMaxScore: effectiveExamMax(r) }); }}>Edit</Btn>
                                        </div>
                                    )
                                },
                            ]}
                            data={exams}
                            emptyMsg="No examinations created for this term"
                        />
                    </Card>
                </div>
            )}

            {/* Create examination modal */}
            <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Examination" width={520}>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Select label="Subject" value={examForm.classSubjectId} onChange={e => setExamForm(f => ({ ...f, classSubjectId: e.target.value }))}>
                        <option value="">Select subject</option>
                        {classSubjects.map(cs => <option key={cs.id} value={cs.id}>{cs.subjectName}</option>)}
                    </Select>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                        <Input label="Exam Date (optional)" type="date" value={examForm.examDate} onChange={e => setExamForm(f => ({ ...f, examDate: e.target.value }))} />
                        <Input label="Start Time (optional)" type="time" value={examForm.examStartTime} onChange={e => setExamForm(f => ({ ...f, examStartTime: e.target.value }))} />
                    </div>
                    <Input label="Duration (minutes, optional)" type="number" placeholder="e.g. 90" value={examForm.durationMinutes} onChange={e => setExamForm(f => ({ ...f, durationMinutes: e.target.value }))} />
                    <div style={{ paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                        <div style={{ fontSize: 12, color: "var(--text-2)", marginBottom: 10 }}>
                            Override score weights (leave blank to use school defaults: CA={scoreConfig.caWeight}, Exam={scoreConfig.examWeight})
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                            <Input label={`CA Max Score (default: ${scoreConfig.caWeight})`} type="number" placeholder={String(scoreConfig.caWeight)} value={examForm.testMaxScore} onChange={e => setExamForm(f => ({ ...f, testMaxScore: e.target.value }))} />
                            <Input label={`Exam Max Score (default: ${scoreConfig.examWeight})`} type="number" placeholder={String(scoreConfig.examWeight)} value={examForm.examMaxScore} onChange={e => setExamForm(f => ({ ...f, examMaxScore: e.target.value }))} />
                        </div>
                    </div>
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Btn>
                    <Btn loading={creating} onClick={handleCreateExam}>Create</Btn>
                </div>
            </Modal>

            {/* Edit examination modal */}
            <Modal open={!!showEdit} onClose={() => setShowEdit(null)} title={`Edit: ${showEdit?.subjectName || ""}`} width={480}>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                        <Input label="Exam Date" type="date" value={editForm.examDate} onChange={e => setEditForm(f => ({ ...f, examDate: e.target.value }))} />
                        <Input label="Start Time" type="time" value={editForm.examStartTime} onChange={e => setEditForm(f => ({ ...f, examStartTime: e.target.value }))} />
                    </div>
                    <Input label="Duration (minutes)" type="number" placeholder="e.g. 90" value={editForm.durationMinutes} onChange={e => setEditForm(f => ({ ...f, durationMinutes: e.target.value }))} />
                    <div style={{ paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                        <div style={{ fontSize: 12, color: "var(--text-2)", marginBottom: 10 }}>Score weight overrides</div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                            <Input label="CA Max Score" type="number" value={editForm.testMaxScore} onChange={e => setEditForm(f => ({ ...f, testMaxScore: e.target.value }))} />
                            <Input label="Exam Max Score" type="number" value={editForm.examMaxScore} onChange={e => setEditForm(f => ({ ...f, examMaxScore: e.target.value }))} />
                        </div>
                    </div>
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowEdit(null)}>Cancel</Btn>
                    <Btn loading={editing} onClick={handleUpdateExam}>Save Changes</Btn>
                </div>
            </Modal>

            {/* Exam results modal — dynamic max from exam record */}
            <Modal open={!!showBulkResults} onClose={() => setShowBulkResults(null)} title={`Exam Results: ${showBulkResults?.subjectName || ""}`} width={520}>
                <div style={{ fontSize: 12, color: "var(--text-2)", marginBottom: 12, padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                    Exam component score only — max {effectiveExamMax(showBulkResults)} pts
                </div>
                <div style={{ maxHeight: 360, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                    {students.map(s => {
                        const max = effectiveExamMax(showBulkResults);
                        const raw = parseFloat(scores[s.id]);
                        return (
                            <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                                <div style={{ fontSize: 13, fontWeight: 500 }}>{s.surname}, {s.otherNames}</div>
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <Input type="number" placeholder={`0–${max}`} value={scores[s.id] || ""}
                                        onChange={e => setScores(prev => ({ ...prev, [s.id]: e.target.value }))}
                                        style={{ width: 90, height: 34, textAlign: "center" }} />
                                    {scores[s.id] !== "" && !isNaN(raw) && (
                                        <Badge color={gradeColor(gradeScore(raw / max * 100))}>{gradeScore(raw / max * 100)}</Badge>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setShowBulkResults(null)}>Cancel</Btn>
                    <Btn loading={submitting} onClick={handleBulkSubmit} variant="success">Submit Results</Btn>
                </div>
            </Modal>

            {/* CA/Test score modal — dynamic max */}
            <Modal open={!!showBulkTestScores} onClose={() => setShowBulkTestScores(null)} title={`CA Scores: ${showBulkTestScores?.subjectName || ""}`} width={520}>
                <div style={{ fontSize: 12, color: "var(--warn)", marginBottom: 12, padding: "8px 12px", background: "var(--warn-dim)", borderRadius: "var(--radius)" }}>
                    Continuous assessment / test score — max {effectiveTestMax(showBulkTestScores)} pts
                </div>
                <div style={{ maxHeight: 360, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                    {students.map(s => (
                        <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                            <div style={{ fontSize: 13, fontWeight: 500 }}>{s.surname}, {s.otherNames}</div>
                            <Input type="number" placeholder={`0–${effectiveTestMax(showBulkTestScores)}`}
                                value={testScores[s.id] || ""}
                                onChange={e => setTestScores(prev => ({ ...prev, [s.id]: e.target.value }))}
                                style={{ width: 90, height: 34, textAlign: "center" }} />
                        </div>
                    ))}
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setShowBulkTestScores(null)}>Cancel</Btn>
                    <Btn loading={submitting} onClick={handleBulkTestScoreSubmit} variant="warn">Submit CA Scores</Btn>
                </div>
            </Modal>
        </div>
    );
}


// ─────────────────────────────────────────────
// TIMETABLES PAGE
// ─────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// TimetableGrid — renders a per-day table where consecutive same-subject slots
// merge into a single colspan cell. Each day is its own table with one data row.
// ─────────────────────────────────────────────────────────────────────────────
const TimetableGrid = ({ timetable }) => {
    const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];

    // Colour palette for subjects — cycles through distinct accent colours so
    // each subject consistently gets the same hue across all days.
    const SUBJECT_COLORS = [
        { bg: "rgba(79,142,247,0.13)", border: "rgba(79,142,247,0.35)", text: "var(--accent)" },
        { bg: "rgba(52,211,153,0.13)", border: "rgba(52,211,153,0.35)", text: "var(--accent-2)" },
        { bg: "rgba(167,139,250,0.13)", border: "rgba(167,139,250,0.35)", text: "var(--purple)" },
        { bg: "rgba(245,158,11,0.13)", border: "rgba(245,158,11,0.35)", text: "var(--warn)" },
        { bg: "rgba(244,63,94,0.13)", border: "rgba(244,63,94,0.35)", text: "var(--danger)" },
        { bg: "rgba(20,184,166,0.13)", border: "rgba(20,184,166,0.35)", text: "#14b8a6" },
        { bg: "rgba(251,146,60,0.13)", border: "rgba(251,146,60,0.35)", text: "#fb923c" },
        { bg: "rgba(34,211,238,0.13)", border: "rgba(34,211,238,0.35)", text: "#22d3ee" },
    ];

    // Build a stable subject→colour index map from the full schedule
    const subjectColorMap = (() => {
        const map = {};
        let idx = 0;
        DAYS.forEach(day => {
            (timetable.schedule?.[day] || []).forEach(slot => {
                const key = slot.subjectName || slot.activityLabel || slot.slotType;
                if (key && !(key in map)) map[key] = idx++ % SUBJECT_COLORS.length;
            });
        });
        return map;
    })();

    // Merge consecutive slots on a single day that share the same subject/label.
    // Returns an array of "merged cells": { slot, colspan, label, colorIdx }
    const buildMergedCells = (daySlots) => {
        if (!daySlots || daySlots.length === 0) return [];
        const cells = [];
        let i = 0;
        while (i < daySlots.length) {
            const current = daySlots[i];
            const label = current.subjectName || current.activityLabel || current.slotType;
            let colspan = 1;
            // Look ahead: merge as long as the next slot has the same label
            while (
                i + colspan < daySlots.length &&
                (daySlots[i + colspan].subjectName || daySlots[i + colspan].activityLabel || daySlots[i + colspan].slotType) === label
            ) {
                colspan++;
            }
            cells.push({
                slot: current,
                colspan,
                label,
                colorIdx: subjectColorMap[label] ?? 0,
                startTime: current.startTime,
                endTime: daySlots[i + colspan - 1].endTime, // span end = last merged slot's end
            });
            i += colspan;
        }
        return cells;
    };

    // Collect all unique time-slot boundaries across all days for the header row.
    // Each entry is { startTime, endTime } representing one column.
    const allSlotTimes = (() => {
        const seen = new Set();
        const list = [];
        DAYS.forEach(day => {
            (timetable.schedule?.[day] || []).forEach(slot => {
                const key = `${slot.startTime}–${slot.endTime}`;
                if (!seen.has(key)) { seen.add(key); list.push({ startTime: slot.startTime, endTime: slot.endTime }); }
            });
        });
        // Sort by startTime so columns are in chronological order
        list.sort((a, b) => a.startTime.localeCompare(b.startTime));
        return list;
    })();

    if (allSlotTimes.length === 0) return null;

    const dayLabelStyle = {
        width: 96,
        minWidth: 96,
        padding: "10px 14px",
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.07em",
        color: "var(--text-2)",
        background: "var(--bg-2)",
        borderRight: "1px solid var(--border)",
        verticalAlign: "middle",
        whiteSpace: "nowrap",
    };

    const headerCellStyle = {
        padding: "7px 10px",
        fontSize: 11,
        fontWeight: 600,
        color: "var(--text-3)",
        background: "var(--bg-2)",
        borderBottom: "1px solid var(--border)",
        borderRight: "1px solid var(--border)",
        textAlign: "center",
        whiteSpace: "nowrap",
        letterSpacing: "0.03em",
    };

    const tableStyle = {
        width: "100%",
        borderCollapse: "collapse",
        tableLayout: "fixed",
        marginBottom: 10,
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        overflow: "hidden",
    };

    const wrapperStyle = {
        overflowX: "auto",
        borderRadius: "var(--radius)",
        border: "1px solid var(--border)",
        marginBottom: 10,
    };

    // Each day gets its own table
    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {/* ── Header table: day label column + one column per time slot ── */}
            <div style={{ overflowX: "auto", borderRadius: "var(--radius)", border: "1px solid var(--border-strong)", background: "var(--bg-2)" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
                    <colgroup>
                        <col style={{ width: 96 }} />
                        {allSlotTimes.map((_, i) => <col key={i} />)}
                    </colgroup>
                    <thead>
                        <tr>
                            <th style={{ ...headerCellStyle, textAlign: "left", borderLeft: "none" }}>DAY</th>
                            {allSlotTimes.map((t, i) => (
                                // Replace this block inside the allSlotTimes map in the <thead>:
                                <th key={i} style={headerCellStyle}>
                                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-2)" }}>{fmtTime(t.startTime)}</div>
                                    <div style={{ fontSize: 10, color: "var(--text-3)", marginTop: 1 }}>→ {fmtTime(t.endTime)}</div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {DAYS.map(day => {
                            const daySlots = timetable.schedule?.[day] || [];

                            // Build a lookup: slotKey → slot (for filling columns that exist on this day)
                            const slotByKey = {};
                            daySlots.forEach(s => { slotByKey[`${s.startTime}–${s.endTime}`] = s; });

                            const mergedCells = buildMergedCells(daySlots);

                            // If no slots for this day, show an empty placeholder row
                            if (daySlots.length === 0) {
                                return (
                                    <tr key={day} style={{ borderTop: "1px solid var(--border)" }}>
                                        <td style={dayLabelStyle}>{day.slice(0, 3)}</td>
                                        <td colSpan={allSlotTimes.length} style={{ padding: "12px 16px", fontSize: 12, color: "var(--text-3)", fontStyle: "italic", textAlign: "center" }}>
                                            No slots
                                        </td>
                                    </tr>
                                );
                            }

                            // We need to map merged cells back to the global column grid.
                            // Strategy: walk allSlotTimes left to right; when we hit a slot
                            // that starts a merged group, output that merged cell spanning the
                            // right number of columns. Track which columns have been consumed.
                            const consumed = new Set();
                            const renderedCells = [];
                            let mergedIdx = 0;

                            for (let ci = 0; ci < allSlotTimes.length; ci++) {
                                if (consumed.has(ci)) continue;
                                const colTime = allSlotTimes[ci];
                                const colKey = `${colTime.startTime}–${colTime.endTime}`;

                                // Does this day have a slot starting at this column?
                                const slot = slotByKey[colKey];
                                if (!slot) {
                                    // Gap — empty cell
                                    renderedCells.push(
                                        <td key={ci} style={{ padding: "10px 8px", borderRight: "1px solid var(--border)", background: "var(--bg-1)", borderTop: "1px solid var(--border)" }} />
                                    );
                                    continue;
                                }

                                // Find the corresponding merged cell
                                const mc = mergedCells.find(
                                    m => m.startTime === slot.startTime && !consumed.has(ci)
                                );
                                if (!mc) {
                                    renderedCells.push(<td key={ci} style={{ padding: "10px 8px", borderRight: "1px solid var(--border)" }} />);
                                    continue;
                                }

                                // How many global columns does this merged cell span?
                                // Count consecutive allSlotTimes entries that fall within this merge.
                                let globalSpan = 0;
                                for (let k = ci; k < allSlotTimes.length; k++) {
                                    const kt = allSlotTimes[k];
                                    const inMerge = daySlots.some(
                                        s => s.startTime === kt.startTime &&
                                            (s.subjectName || s.activityLabel || s.slotType) === mc.label &&
                                            s.startTime >= mc.startTime && s.endTime <= mc.endTime
                                    );
                                    if (!inMerge) break;
                                    consumed.add(k);
                                    globalSpan++;
                                }
                                if (globalSpan === 0) globalSpan = 1;

                                const color = SUBJECT_COLORS[mc.colorIdx];
                                const isActivity = mc.slot.slotType === "ACTIVITY";
                                const isElective = mc.slot.isElective;

                                renderedCells.push(
                                    <td
                                        key={ci}
                                        colSpan={globalSpan}
                                        style={{
                                            padding: "0",
                                            borderRight: "1px solid var(--border)",
                                            borderTop: "1px solid var(--border)",
                                            background: isActivity ? "var(--bg-2)" : color.bg,
                                        }}
                                    >
                                        <div style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            padding: "10px 8px",
                                            minHeight: 56,
                                            borderLeft: `3px solid ${isActivity ? "var(--border-strong)" : color.border}`,
                                            height: "100%",
                                            gap: 3,
                                        }}>
                                            <div style={{
                                                fontSize: globalSpan > 1 ? 13 : 11,
                                                fontWeight: 700,
                                                color: isActivity ? "var(--text-2)" : color.text,
                                                textAlign: "center",
                                                lineHeight: 1.3,
                                                fontFamily: "var(--font-head)",
                                                letterSpacing: globalSpan > 1 ? "0.02em" : "normal",
                                            }}>
                                                {mc.label}
                                            </div>
                                            {globalSpan > 1 && (
                                                <div style={{ fontSize: 10, color: "var(--text-3)", marginTop: 1 }}>
                                                    {fmtTime(mc.startTime)} – {fmtTime(mc.endTime)}
                                                </div>
                                            )}
                                            {isElective && (
                                                <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.05em", color: "var(--warn)", marginTop: 2, background: "var(--warn-dim)", padding: "1px 5px", borderRadius: 99 }}>
                                                    ELECTIVE
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                );
                            }

                            return (
                                <tr key={day} style={{ borderTop: "1px solid var(--border)" }}>
                                    <td style={dayLabelStyle}>{day.slice(0, 3)}</td>
                                    {renderedCells}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Legend */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                {Object.entries(subjectColorMap).map(([label, colorIdx]) => {
                    const color = SUBJECT_COLORS[colorIdx];
                    return (
                        <div key={label} style={{
                            display: "flex", alignItems: "center", gap: 6,
                            padding: "4px 10px",
                            background: color.bg,
                            border: `1px solid ${color.border}`,
                            borderRadius: 99,
                            fontSize: 11,
                            fontWeight: 600,
                            color: color.text,
                        }}>
                            <div style={{ width: 6, height: 6, borderRadius: "50%", background: color.text, flexShrink: 0 }} />
                            {label}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// ─────────────────────────────────────────────
// TIMETABLES PAGE
// ─────────────────────────────────────────────
function TimetablesPage() {
    const [sessions, setSessions] = useState([]);
    const [classSessions, setClassSessions] = useState([]);
    const [selectedSession, setSelectedSession] = useState("");
    const [selectedCS, setSelectedCS] = useState("");
    const [activeTimetable, setActiveTimetable] = useState(null);
    const [history, setHistory] = useState([]);
    const [classSubjects, setClassSubjects] = useState([]);
    const [loadingActive, setLoadingActive] = useState(false);
    const [showPublish, setShowPublish] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [publishNotes, setPublishNotes] = useState("");
    const [isUpdating, setIsUpdating] = useState(false);
    const [slots, setSlots] = useState([{ dayOfWeek: "MONDAY", startTime: "", endTime: "", slotType: "SUBJECT", classSubjectId: "", activityLabel: "", sortOrder: 1 }]);
    const toast = useToast();
    const { user } = useAuth();

    const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
    const SLOT_TYPES = ["SUBJECT", "ACTIVITY"];

    // ── Time validation helpers ──────────────────────────────────────────────
    const toMinutes = (t) => {
        if (!t) return null;
        const [h, m] = t.split(":").map(Number);
        return h * 60 + m;
    };

    const getSlotError = (slot, index, currentSlots) => {
        const start = toMinutes(slot.startTime);
        const end = toMinutes(slot.endTime);

        if (start !== null && end !== null && end <= start) {
            return "End time must be after start time.";
        }

        if (start !== null && index > 0) {
            for (let j = index - 1; j >= 0; j--) {
                if (currentSlots[j].dayOfWeek === slot.dayOfWeek) {
                    const prevEnd = toMinutes(currentSlots[j].endTime);
                    if (prevEnd !== null && start < prevEnd) {
                        return `Must start at or after the previous ${slot.dayOfWeek} slot ends (${currentSlots[j].endTime}).`;
                    }
                    break;
                }
            }
        }

        return null;
    };

    const hasSlotErrors = slots.some((slot, i) => getSlotError(slot, i, slots) !== null);

    // ── Timetable schedule → flat slots array ────────────────────────────────
    const slotsFromTimetable = (timetable) => {
        if (!timetable?.schedule) return [];
        const flat = [];
        DAYS.forEach(day => {
            (timetable.schedule[day] || []).forEach((slot) => {
                flat.push({
                    dayOfWeek: day,
                    startTime: slot.startTime || "",
                    endTime: slot.endTime || "",
                    slotType: slot.slotType || "SUBJECT",
                    classSubjectId: slot.classSubjectId ? String(slot.classSubjectId) : "",
                    activityLabel: slot.activityLabel || "",
                    sortOrder: slot.sortOrder ?? flat.length + 1,
                });
            });
        });
        return flat.length > 0
            ? flat
            : [{ dayOfWeek: "MONDAY", startTime: "", endTime: "", slotType: "SUBJECT", classSubjectId: "", activityLabel: "", sortOrder: 1 }];
    };

    // ── Session / class selectors ────────────────────────────────────────────
    useEffect(() => {
        api.getSessions().then(r => setSessions(r.data || [])).catch(() => { });
    }, []);

    const handleSelectSession = async (sessionId) => {
        setSelectedSession(sessionId);
        setSelectedCS("");
        setActiveTimetable(null);
        setHistory([]);
        if (!sessionId) return;
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(r.data || []);
    };

    const handleSelectCS = async (csId) => {
        setSelectedCS(csId);
        setActiveTimetable(null);
        setHistory([]);
        if (!csId) return;
        setLoadingActive(true);
        try {
            const [active, hist, subj] = await Promise.all([
                api.getActiveTimetable(csId).catch(() => null),
                api.getTimetableHistory(csId).catch(() => ({ data: [] })),
                api.getClassSubjects(csId).catch(() => ({ data: [] })),
            ]);
            setActiveTimetable(active?.data || null);
            setHistory(hist.data || []);
            setClassSubjects(subj.data || []);
        } catch (e) { toast.error(e.message); }
        setLoadingActive(false);
    };

    // ── Open modal ───────────────────────────────────────────────────────────
    const handleOpenModal = () => {
        if (activeTimetable) {
            setIsUpdating(true);
            setPublishNotes(activeTimetable.notes || "");
            setSlots(slotsFromTimetable(activeTimetable));
        } else {
            setIsUpdating(false);
            setPublishNotes("");
            setSlots([{ dayOfWeek: "MONDAY", startTime: "", endTime: "", slotType: "SUBJECT", classSubjectId: "", activityLabel: "", sortOrder: 1 }]);
        }
        setShowPublish(true);
    };

    // ── Publish / update ─────────────────────────────────────────────────────
    const handlePublish = async () => {
        const validSlots = slots.filter(s => s.dayOfWeek && s.startTime && s.endTime && s.slotType);
        if (validSlots.length === 0) { toast.warn("Add at least one complete slot"); return; }
        if (hasSlotErrors) { toast.warn("Fix all time conflicts before saving."); return; }
        setPublishing(true);
        try {
            const payload = {
                notes: publishNotes || undefined,
                slots: validSlots.map((s, i) => ({
                    dayOfWeek: s.dayOfWeek,
                    startTime: s.startTime,
                    endTime: s.endTime,
                    slotType: s.slotType,
                    classSubjectId: s.classSubjectId ? parseInt(s.classSubjectId, 10) : undefined,
                    activityLabel: s.activityLabel || undefined,
                    sortOrder: i + 1,
                })),
            };
            await api.publishTimetable(selectedCS, payload);
            toast.success(isUpdating ? "Timetable updated successfully" : "Timetable published");
            setShowPublish(false);
            setPublishNotes("");
            setSlots([{ dayOfWeek: "MONDAY", startTime: "", endTime: "", slotType: "SUBJECT", classSubjectId: "", activityLabel: "", sortOrder: 1 }]);
            handleSelectCS(selectedCS);
        } catch (e) { toast.error(e.message); }
        setPublishing(false);
    };

    // ── Delete timetable version ─────────────────────────────────────────────
    const handleDeleteVersion = async (timetableId) => {
        try {
            await api.deleteTimetable(timetableId);
            toast.success("Timetable version deleted");
            handleSelectCS(selectedCS);
        } catch (e) { toast.error(e.message); }
    };

    // ── Slot CRUD ────────────────────────────────────────────────────────────
    const addSlot = () => {
        setSlots(prev => {
            const lastSameDay = [...prev].reverse().find(s => s.dayOfWeek === "MONDAY");
            const suggestedStart = lastSameDay?.endTime || "";
            return [...prev, {
                dayOfWeek: "MONDAY",
                startTime: suggestedStart,
                endTime: "",
                slotType: "SUBJECT",
                classSubjectId: "",
                activityLabel: "",
                sortOrder: prev.length + 1,
            }];
        });
    };

    const removeSlot = (i) => setSlots(prev => prev.filter((_, idx) => idx !== i));
    const updateSlot = (i, field, value) => setSlots(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));

    // ── Render ───────────────────────────────────────────────────────────────
    return (
        <div className="fade-up">
            <SectionHeader title="Timetables" subtitle="Publish and manage weekly class timetables" />

            <Card style={{ marginBottom: 20 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                    <Select label="Session" value={selectedSession} onChange={e => handleSelectSession(e.target.value)}>
                        <option value="">Select session</option>
                        {sessions.map(s => <option key={s.id} value={s.id}>{s.sessionName}</option>)}
                    </Select>
                    <Select label="Class" value={selectedCS} onChange={e => handleSelectCS(e.target.value)} disabled={!selectedSession}>
                        <option value="">Select class</option>
                        {classSessions.map(cs => <option key={cs.id} value={cs.id}>{cs.className}</option>)}
                    </Select>
                </div>
            </Card>

            {selectedCS && (
                <div className="fade-up-1">
                    {loadingActive ? <div className="skeleton" style={{ height: 100, borderRadius: "var(--radius-lg)" }} /> : (
                        <>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginBottom: 16 }}>
                                {activeTimetable && (
                                    <Btn size="sm" variant="ghost" icon="⬇"
                                        onClick={() => exportTimetablePDF({ timetable: activeTimetable, schoolName: user?.schoolName })}>
                                        Download PDF
                                    </Btn>
                                )}
                                <Btn size="sm" onClick={handleOpenModal} icon={activeTimetable ? "✏" : "+"}>
                                    {activeTimetable ? "Update Timetable" : "Publish New Timetable"}
                                </Btn>
                            </div>

                            {activeTimetable ? (
                                <Card style={{ padding: 20 }}>
                                    {/* Timetable header */}
                                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
                                        <div>
                                            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                                                <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)" }}>
                                                    {activeTimetable.className}
                                                </h3>
                                                <Badge color="green">v{activeTimetable.version} · Active</Badge>
                                            </div>
                                            <div style={{ fontSize: 12, color: "var(--text-3)" }}>
                                                {activeTimetable.sessionName} · Published {new Date(activeTimetable.createdAt).toLocaleDateString()}
                                                {activeTimetable.notes && <span> · {activeTimetable.notes}</span>}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Dynamic merged-cell timetable grid */}
                                    <TimetableGrid timetable={activeTimetable} />
                                </Card>
                            ) : (
                                <EmptyState icon="🗓" title="No active timetable" desc="Publish a timetable for this class-session" />
                            )}

                            {history.length > 0 && (
                                <Card style={{ marginTop: 16 }}>
                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Version History</h3>
                                    <Table
                                        columns={[
                                            { label: "Version", render: r => <Badge color={r.isActive ? "green" : "default"}>v{r.version}</Badge> },
                                            { label: "Notes", render: r => r.notes || <span style={{ color: "var(--text-3)" }}>—</span> },
                                            { label: "Published", render: r => new Date(r.createdAt).toLocaleDateString() },
                                            {
                                                label: "Actions", render: r => !r.isActive ? (
                                                    <Btn size="sm" variant="danger" onClick={() => handleDeleteVersion(r.id)}>Delete</Btn>
                                                ) : <Badge color="green">Active</Badge>
                                            },
                                        ]}
                                        data={history}
                                    />
                                </Card>
                            )}
                        </>
                    )}
                </div>
            )}

            {/* ── Publish / Update modal ── */}
            <Modal open={showPublish} onClose={() => setShowPublish(false)} title={isUpdating ? "Update Timetable" : "Publish Timetable"} width={700}>
                <div style={{ marginBottom: 14 }}>
                    <Input label="Notes (optional)" value={publishNotes} onChange={e => setPublishNotes(e.target.value)} placeholder="e.g. Updated for third term" />
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", marginBottom: 10 }}>SLOTS</div>

                <div style={{ maxHeight: 420, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                    {slots.map((slot, i) => {
                        const slotError = getSlotError(slot, i, slots);
                        return (
                            <div key={i} style={{
                                padding: "12px",
                                background: "var(--bg-2)",
                                borderRadius: "var(--radius)",
                                border: `1px solid ${slotError ? "rgba(244,63,94,0.45)" : "transparent"}`,
                                display: "flex",
                                flexDirection: "column",
                                gap: 8,
                                transition: "border-color .15s",
                            }}>
                                {/* Row 1: Day, Start, End, Type, Delete */}
                                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr 1fr auto", gap: 8, alignItems: "end" }}>

                                    <Select label="Day" value={slot.dayOfWeek} onChange={e => updateSlot(i, "dayOfWeek", e.target.value)} style={{ height: 34, fontSize: 12 }}>
                                        {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                                    </Select>

                                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                        <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", letterSpacing: "0.03em" }}>Start</label>
                                        <input
                                            type="time"
                                            value={slot.startTime}
                                            onChange={e => updateSlot(i, "startTime", e.target.value)}
                                            style={{
                                                width: "100%", height: 34,
                                                background: "var(--bg-2)",
                                                border: `1px solid ${slotError ? "var(--danger)" : "var(--border)"}`,
                                                borderRadius: "var(--radius)",
                                                color: "var(--text)",
                                                padding: "0 10px",
                                                fontSize: 13,
                                                fontFamily: "var(--font-body)",
                                                outline: "none",
                                                transition: "border-color .15s",
                                            }}
                                        />
                                    </div>

                                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                        <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", letterSpacing: "0.03em" }}>End</label>
                                        <input
                                            type="time"
                                            value={slot.endTime}
                                            onChange={e => updateSlot(i, "endTime", e.target.value)}
                                            style={{
                                                width: "100%", height: 34,
                                                background: "var(--bg-2)",
                                                border: `1px solid ${slotError ? "var(--danger)" : "var(--border)"}`,
                                                borderRadius: "var(--radius)",
                                                color: "var(--text)",
                                                padding: "0 10px",
                                                fontSize: 13,
                                                fontFamily: "var(--font-body)",
                                                outline: "none",
                                                transition: "border-color .15s",
                                            }}
                                        />
                                    </div>

                                    <Select label="Type" value={slot.slotType} onChange={e => updateSlot(i, "slotType", e.target.value)} style={{ height: 34, fontSize: 12 }}>
                                        {SLOT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                    </Select>

                                    <div style={{ display: "flex", alignItems: "flex-end" }}>
                                        <Btn size="sm" variant="danger" onClick={() => removeSlot(i)} disabled={slots.length === 1}>✕</Btn>
                                    </div>
                                </div>

                                {/* Row 2: Subject or Activity (conditional) */}
                                {slot.slotType === "SUBJECT" && (
                                    <Select label="Subject" value={slot.classSubjectId} onChange={e => updateSlot(i, "classSubjectId", e.target.value)} style={{ height: 34, fontSize: 12 }}>
                                        <option value="">Select subject</option>
                                        {classSubjects.map(s => <option key={s.id} value={s.id}>{s.subjectName}</option>)}
                                    </Select>
                                )}
                                {slot.slotType === "ACTIVITY" && (
                                    <Input label="Activity label" value={slot.activityLabel} onChange={e => updateSlot(i, "activityLabel", e.target.value)} placeholder="e.g. Morning break" style={{ height: 34 }} />
                                )}

                                {/* Row 3: Inline error */}
                                {slotError && (
                                    <div style={{
                                        display: "flex", alignItems: "center", gap: 6,
                                        fontSize: 11, color: "var(--danger)",
                                        padding: "5px 8px",
                                        background: "var(--danger-dim)",
                                        borderRadius: 6,
                                    }}>
                                        <span>⚠</span> {slotError}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
                    <Btn variant="ghost" size="sm" onClick={addSlot}>+ Add Slot</Btn>
                    {hasSlotErrors && (
                        <span style={{ fontSize: 11, color: "var(--danger)", display: "flex", alignItems: "center", gap: 5 }}>
                            <span>⚠</span> Fix time conflicts to continue
                        </span>
                    )}
                </div>

                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setShowPublish(false)}>Cancel</Btn>
                    <Btn loading={publishing} onClick={handlePublish} disabled={hasSlotErrors}>
                        {isUpdating ? "Update Timetable" : "Publish Timetable"}
                    </Btn>
                </div>
            </Modal>
        </div>
    );
}

// ─────────────────────────────────────────────
// TEACHER PAGES
// ─────────────────────────────────────────────
function TeacherDashboard({ user }) {
    const [currentSession, setCurrentSession] = useState(null);
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    useEffect(() => {
        api.getCurrentSession()
            .then(r => {
                const sess = r.data;
                setCurrentSession(sess);
                if (!sess || !sess.id) return Promise.all([Promise.resolve({ data: [] }), Promise.resolve({ data: [] })]);
                return Promise.all([
                    api.getTeacherClasses(user.profileId, sess.id),
                    api.getTeacherSubjects(user.profileId, sess.id),
                ]);
            })
            .then(([c, s]) => {
                setClasses(c.data || []);
                setSubjects(s.data || []);
            })
            .catch(() => toast.error("Failed to load dashboard"))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="fade-up">
            <SectionHeader title="Teacher Dashboard" subtitle={currentSession ? `Session: ${currentSession.sessionName}` : "Loading..."} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 32 }}>
                <StatCard label="My Classes" value={loading ? "—" : classes.length} icon="🏛" color="blue" />
                <StatCard label="My Subjects" value={loading ? "—" : subjects.length} icon="📚" color="green" />
                <StatCard label="Form Teacher" value={loading ? "—" : classes.filter(c => c.isFormTeacher).length > 0 ? "Yes" : "No"} icon="🏅" color="purple" />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>My Classes</h3>
                    {loading ? <div className="skeleton" style={{ height: 100 }} /> : classes.length === 0 ? <EmptyState icon="🏛" title="No classes assigned" /> :
                        classes.map(c => (
                            <div key={c.classSessionId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                                <div>
                                    <div style={{ fontSize: 14, fontWeight: 600 }}>{c.className}</div>
                                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>{c.sessionName}</div>
                                </div>
                                {c.isFormTeacher && <Badge color="purple">Form Teacher</Badge>}
                            </div>
                        ))}
                </Card>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>My Subjects</h3>
                    {loading ? <div className="skeleton" style={{ height: 100 }} /> : subjects.length === 0 ? <EmptyState icon="📚" title="No subjects assigned" /> :
                        subjects.map(s => (
                            <div key={s.classSubjectId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                                <div>
                                    <div style={{ fontSize: 14, fontWeight: 600 }}>{s.subjectName}</div>
                                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>{s.className} · {s.sessionName}</div>
                                </div>
                                {s.isElective && <Badge color="warn">Elective</Badge>}
                            </div>
                        ))}
                </Card>
            </div>
        </div>
    );
}


function TeacherClassesPage({ user }) {
    const [currentSession, setCurrentSession] = useState(null);
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    useEffect(() => {
        api.getCurrentSession()
            .then(r => {
                const sess = r.data;
                setCurrentSession(sess);
                if (!sess?.id) return { data: [] };
                return api.getTeacherClasses(user.profileId, sess.id);
            })
            .then(r => setClasses(r.data || []))
            .catch(() => toast.error("Failed to load classes"))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="fade-up">
            <SectionHeader title="My Classes" subtitle={currentSession ? `Session: ${currentSession.sessionName}` : "Loading..."} />
            {loading ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {Array(3).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 72, borderRadius: "var(--radius-lg)" }} />)}
                </div>
            ) : classes.length === 0 ? (
                <EmptyState icon="🏛" title="No classes assigned" desc="Ask your school admin to assign you to a class" />
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                    {classes.map(c => (
                        <Card key={c.classSessionId} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                                <div style={{ fontSize: 28, lineHeight: 1 }}>🏛</div>
                                {c.isFormTeacher && <Badge color="purple">Form Teacher</Badge>}
                            </div>
                            <div>
                                <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)" }}>{c.className}</div>
                                <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>{c.sessionName}</div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}

function TeacherSubjectsPage({ user }) {
    const [currentSession, setCurrentSession] = useState(null);
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    useEffect(() => {
        api.getCurrentSession()
            .then(r => {
                const sess = r.data;
                setCurrentSession(sess);
                if (!sess?.id) return { data: [] };
                return api.getTeacherSubjects(user.profileId, sess.id);
            })
            .then(r => setSubjects(r.data || []))
            .catch(() => toast.error("Failed to load subjects"))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="fade-up">
            <SectionHeader title="My Subjects" subtitle={currentSession ? `Session: ${currentSession.sessionName}` : "Loading..."} />
            {loading ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                    {Array(4).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 100, borderRadius: "var(--radius-lg)" }} />)}
                </div>
            ) : subjects.length === 0 ? (
                <EmptyState icon="📚" title="No subjects assigned" desc="Ask your school admin to assign you to a subject" />
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                    {subjects.map(s => (
                        <Card key={s.classSubjectId} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                                <div style={{ fontSize: 28, lineHeight: 1 }}>📚</div>
                                <Badge color={s.isElective ? "warn" : "blue"}>{s.isElective ? "Elective" : "Compulsory"}</Badge>
                            </div>
                            <div>
                                <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)" }}>{s.subjectName}</div>
                                <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 2 }}>{s.className}</div>
                                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 1 }}>{s.sessionName}</div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}

function TeacherResultsPage({ user }) {
    const [currentSession, setCurrentSession] = useState(null);
    const [teacherClasses, setTeacherClasses] = useState([]);
    const [selectedCS, setSelectedCS] = useState("");
    const [terms, setTerms] = useState([]);
    const [selectedTerm, setSelectedTerm] = useState("");
    const [exams, setExams] = useState([]);
    const [students, setStudents] = useState([]);
    const [scores, setScores] = useState({});
    const [testScores, setTestScores] = useState({});
    const [existingResultIds, setExistingResultIds] = useState({});
    const [existingTestScoreIds, setExistingTestScoreIds] = useState({});
    const [showBulk, setShowBulk] = useState(null);
    const [showBulkTest, setShowBulkTest] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [scoreConfig, setScoreConfig] = useState({ caWeight: 40, examWeight: 60 });
    const toast = useToast();

    useEffect(() => {
        Promise.all([
            api.getCurrentSession(),
            api.getScoreConfig().catch(() => ({ data: { caWeight: 40, examWeight: 60 } })),
        ]).then(([sessRes, cfgRes]) => {
            const sess = sessRes.data;
            setCurrentSession(sess);
            if (cfgRes.data) setScoreConfig(cfgRes.data);
            if (!sess?.id) return { data: [] };
            return api.getTeacherClasses(user.profileId, sess.id);
        }).then(r => { if (r?.data) setTeacherClasses(r.data); }).catch(() => { });
    }, []);

    const effectiveTestMax = (exam) => exam?.testMaxScore ?? scoreConfig.caWeight ?? 40;
    const effectiveExamMax = (exam) => exam?.examMaxScore ?? scoreConfig.examWeight ?? 60;

    const handleSelectCS = async (csId) => {
        setSelectedCS(csId); setSelectedTerm(""); setExams([]);
        setStudents([]);
        if (!csId) return;
        try {
            const t = await api.getTerms(csId).catch(() => ({ data: [] }));
            setTerms(t.data || []);
        } catch { toast.error("Failed to load class data"); }
    };

    const handleSelectTerm = async (termId) => {
        setSelectedTerm(termId);
        if (!termId) return;
        try {
            const r = await api.getExaminationsByTerm(termId).catch(() => ({ data: [] }));
            setExams(r.data || []);
        } catch { toast.error("Failed to load examinations"); }
    };

    const handleOpenBulk = async (exam) => {
        setShowBulk(exam);
        setScores({});
        setExistingResultIds({});
        try {
            const [studentsRes, existingRes] = await Promise.all([
                api.getStudentsBySubject(exam.classSubjectId),
                api.getExistingScores(exam.id),
            ]);
            const enrolled = studentsRes.data || [];
            const examScores = existingRes.data?.examScores || {};
            const resultIds = existingRes.data?.resultIds || {};
            setStudents(enrolled);
            setExistingResultIds(resultIds);
            const init = {};
            enrolled.forEach(s => {
                init[s.id] = examScores[s.id] != null ? String(examScores[s.id]) : "";
            });
            setScores(init);
        } catch { toast.error("Failed to load enrolled students"); }
    };

    const handleOpenBulkTest = async (exam) => {
        setShowBulkTest(exam);
        setTestScores({});
        setExistingTestScoreIds({});
        try {
            const [studentsRes, existingRes] = await Promise.all([
                api.getStudentsBySubject(exam.classSubjectId),
                api.getExistingScores(exam.id),
            ]);
            const enrolled = studentsRes.data || [];
            const caScores = existingRes.data?.testScores || {};
            const testScoreIds = existingRes.data?.testScoreIds || {};
            setStudents(enrolled);
            setExistingTestScoreIds(testScoreIds);
            const init = {};
            enrolled.forEach(s => {
                init[s.id] = caScores[s.id] != null ? String(caScores[s.id]) : "";
            });
            setTestScores(init);
        } catch { toast.error("Failed to load enrolled students"); }
    };

    const handleSubmit = async () => {
        const payload = Object.entries(scores)
            .filter(([, v]) => v !== "" && !isNaN(parseFloat(v)))
            .map(([sid, sc]) => ({
                studentId: parseInt(sid),
                score: parseFloat(sc),
                resultId: existingResultIds[sid] ?? null,
            }));
        if (!payload.length) { toast.warn("Enter at least one score"); return; }
        setSubmitting(true);
        try {
            await api.bulkRecordResults(showBulk.id, payload);
            toast.success(`${payload.length} exam results saved`);
            setShowBulk(null);
        } catch (e) { toast.error(e.message); }
        setSubmitting(false);
    };

    const handleTestSubmit = async () => {
        const payload = Object.entries(testScores)
            .filter(([, v]) => v !== "" && !isNaN(parseFloat(v)))
            .map(([sid, sc]) => ({
                studentId: parseInt(sid),
                score: parseFloat(sc),
                testScoreId: existingTestScoreIds[sid] ?? null,
            }));
        if (!payload.length) { toast.warn("Enter at least one score"); return; }
        setSubmitting(true);
        try {
            await api.bulkRecordTestScores(showBulkTest.id, payload);
            toast.success(`${payload.length} CA scores saved`);
            setShowBulkTest(null);
        } catch (e) { toast.error(e.message); }
        setSubmitting(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Enter Results" subtitle="Record exam and CA scores for your subjects" />
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                <Badge color="blue">CA max: {scoreConfig.caWeight}</Badge>
                <Badge color="purple">Exam max: {scoreConfig.examWeight}</Badge>
            </div>
            <Card style={{ marginBottom: 20 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                    <Select label="My Class" value={selectedCS} onChange={e => handleSelectCS(e.target.value)}>
                        <option value="">Select class</option>
                        {teacherClasses.map(c => <option key={c.classSessionId} value={c.classSessionId}>{c.className}</option>)}
                    </Select>
                    <Select label="Term" value={selectedTerm} onChange={e => handleSelectTerm(e.target.value)} disabled={!selectedCS}>
                        <option value="">Select term</option>
                        {terms.map(t => <option key={t.id} value={t.id}>Term {t.termNumber}</option>)}
                    </Select>
                </div>
            </Card>
            {selectedTerm && (
                <Card>
                    <Table
                        columns={[
                            { label: "Subject", render: r => <span style={{ fontWeight: 600 }}>{r.subjectName}</span> },
                            { label: "Term", render: r => r.termNumber ? <Badge color="blue">Term {r.termNumber}</Badge> : "—" },
                            { label: "Teacher", render: r => r.teacherName || <span style={{ color: "var(--text-3)" }}>—</span> },
                            { label: "Exam Date", render: r => r.examDate ? new Date(r.examDate).toLocaleDateString() : <span style={{ color: "var(--text-3)" }}>TBD</span> },
                            { label: "CA/Exam", render: r => <span style={{ fontSize: 11, color: "var(--text-2)" }}>{effectiveTestMax(r)}/{effectiveExamMax(r)}</span> },
                            {
                                label: "Action", render: r => (
                                    <div style={{ display: "flex", gap: 6 }}>
                                        <Btn size="sm" variant="warn" onClick={() => handleOpenBulkTest(r)}>CA Scores</Btn>
                                        <Btn size="sm" variant="success" onClick={() => handleOpenBulk(r)}>Exam Results</Btn>
                                    </div>
                                )
                            },
                        ]}
                        data={exams}
                        emptyMsg="No examinations found for this term"
                    />
                </Card>
            )}

            <Modal open={!!showBulk} onClose={() => setShowBulk(null)} title={`Exam Results: ${showBulk?.subjectName}`} width={520}>
                <div style={{ fontSize: 12, color: "var(--text-2)", marginBottom: 12, padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                    Exam score — max {effectiveExamMax(showBulk)} pts
                </div>
                <div style={{ maxHeight: 400, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                    {students.map(s => {
                        const max = effectiveExamMax(showBulk);
                        const raw = parseFloat(scores[s.id]);
                        return (
                            <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                                <span style={{ fontSize: 13, fontWeight: 500 }}>{s.fullName || `${s.surname}, ${s.otherNames}`}</span>
                                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                    <Input type="number" placeholder={`0–${max}`} value={scores[s.id] || ""} onChange={e => setScores(p => ({ ...p, [s.id]: e.target.value }))} style={{ width: 80, height: 34, textAlign: "center" }} />
                                    {scores[s.id] !== "" && !isNaN(raw) && <Badge color={gradeColor(gradeScore(raw / max * 100))}>{gradeScore(raw / max * 100)}</Badge>}
                                    {existingResultIds[s.id] && (
                                        <span style={{ fontSize: 10, color: "var(--accent-2)", fontWeight: 600 }}>✓ saved</span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setShowBulk(null)}>Cancel</Btn>
                    <Btn loading={submitting} variant="success" onClick={handleSubmit}>Submit</Btn>
                </div>
            </Modal>

            <Modal open={!!showBulkTest} onClose={() => setShowBulkTest(null)} title={`CA Scores: ${showBulkTest?.subjectName}`} width={520}>
                <div style={{ fontSize: 12, color: "var(--warn)", marginBottom: 12, padding: "8px 12px", background: "var(--warn-dim)", borderRadius: "var(--radius)" }}>
                    CA/test score — max {effectiveTestMax(showBulkTest)} pts
                </div>
                <div style={{ maxHeight: 400, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                    {students.map(s => (
                        <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                            <span style={{ fontSize: 13, fontWeight: 500 }}>{s.fullName || `${s.surname}, ${s.otherNames}`}</span>
                            <Input type="number" placeholder={`0–${effectiveTestMax(showBulkTest)}`} value={testScores[s.id] || ""} onChange={e => setTestScores(p => ({ ...p, [s.id]: e.target.value }))} style={{ width: 80, height: 34, textAlign: "center" }} />
                            {existingTestScoreIds[s.id] && (
                                <span style={{ fontSize: 10, color: "var(--accent-2)", fontWeight: 600 }}>✓ saved</span>
                            )}
                        </div>
                    ))}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setShowBulkTest(null)}>Cancel</Btn>
                    <Btn loading={submitting} variant="warn" onClick={handleTestSubmit}>Submit CA Scores</Btn>
                </div>
            </Modal>
        </div>
    );
}

// ─────────────────────────────────────────────
// STUDENT PAGES
// ─────────────────────────────────────────────
function StudentDashboard({ user }) {
    const [currentSession, setCurrentSession] = useState(null);
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    useEffect(() => {
        api.getCurrentSession()
            .then(r => {
                const sess = r.data;
                setCurrentSession(sess);
                if (!sess || !sess.id) return { data: [] };
                return api.getClassSessions(sess.id);
            })
            .then(async (r) => {
                const allCS = r.data || [];
                if (allCS.length === 0) return;
                for (const cs of allCS) {
                    try {
                        const subjectRes = await api.getStudentSubjects(user.profileId, cs.id);
                        if (subjectRes.data && subjectRes.data.length > 0) {
                            setSubjects(subjectRes.data);
                            return;
                        }
                    } catch { /* not enrolled in this class-session, try next */ }
                }
                setSubjects([]);
            })
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="fade-up">
            <SectionHeader title="My Dashboard" subtitle={currentSession ? `Current session: ${currentSession.sessionName}` : "Loading session..."} />

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, marginBottom: 28 }}>
                <StatCard label="Enrolled Subjects" value={loading ? "—" : subjects.length} icon="📚" color="blue" />
                <StatCard label="Compulsory" value={loading ? "—" : subjects.filter(s => !s.isElective).length} icon="📋" color="green" />
                <StatCard label="Elective" value={loading ? "—" : subjects.filter(s => s.isElective).length} icon="🎯" color="purple" />
            </div>

            <Card>
                <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>My Subjects This Session</h3>
                {loading ? <div className="skeleton" style={{ height: 120 }} /> : subjects.length === 0 ? (
                    <EmptyState icon="📚" title="No subjects yet" desc="You haven't been enrolled in any subjects" />
                ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
                        {subjects.map(s => (
                            <div key={s.classSubjectId} style={{ padding: "14px 16px", background: "var(--bg-2)", borderRadius: "var(--radius)", border: "1px solid var(--border)" }}>
                                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{s.subjectName}</div>
                                <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 8 }}>Teacher: {s.teacherName || "Unassigned"}</div>
                                <Badge color={s.isElective ? "warn" : "blue"}>{s.isElective ? "Elective" : "Compulsory"}</Badge>
                            </div>
                        ))}
                    </div>
                )}
            </Card>
        </div>
    );
}

function StudentReportCard({ user }) {
    const [currentSession, setCurrentSession] = useState(null);
    const [classSessions, setClassSessions] = useState([]);
    const [terms, setTerms] = useState([]);
    const [selectedCS, setSelectedCS] = useState("");
    const [selectedTerm, setSelectedTerm] = useState("");
    const [reportCard, setReportCard] = useState(null);
    const [loading, setLoading] = useState(false);
    const [initLoading, setInitLoading] = useState(true);
    const toast = useToast();

    useEffect(() => {
        api.getCurrentSession()
            .then(r => {
                const sess = r.data;
                setCurrentSession(sess);
                if (!sess || !sess.id) return { data: [] };
                return api.getClassSessions(sess.id);
            })
            .then(r => { setClassSessions(r.data || []); })
            .catch(() => { })
            .finally(() => setInitLoading(false));
    }, []);

    const handleSelectCS = async (csId) => {
        setSelectedCS(csId);
        setSelectedTerm("");
        setReportCard(null);
        if (!csId) return;
        const r = await api.getTerms(csId).catch(() => ({ data: [] }));
        setTerms(r.data || []);
    };

    const handleSelectTerm = async (termId) => {
        setSelectedTerm(termId);
        if (!termId) return;
        setLoading(true);
        try {
            const r = await api.getReportCard(user.profileId, termId);
            setReportCard(r.data);
        } catch (e) { toast.error(e.message || "Failed to load report card"); }
        setLoading(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Report Card" subtitle="View your academic performance per term" />

            <Card style={{ marginBottom: 20 }}>
                {initLoading ? <div className="skeleton" style={{ height: 40 }} /> : (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                        <Select label="Class" value={selectedCS} onChange={e => handleSelectCS(e.target.value)}>
                            <option value="">Select class</option>
                            {classSessions.map(cs => <option key={cs.id} value={cs.id}>{cs.className}{cs.sessionName ? ` — ${cs.sessionName}` : ""}</option>)}
                        </Select>
                        <Select label="Term" value={selectedTerm} onChange={e => handleSelectTerm(e.target.value)} disabled={!selectedCS}>
                            <option value="">Select term</option>
                            {terms.map(t => <option key={t.id} value={t.id}>Term {t.termNumber}</option>)}
                        </Select>
                    </div>
                )}
            </Card>

            {loading && <div style={{ textAlign: "center", padding: 40 }}><Spinner size={32} /></div>}

            {reportCard && !loading && (
                <div className="fade-up">
                    <Card style={{ marginBottom: 16, background: "linear-gradient(135deg, rgba(79,142,247,0.1), rgba(52,211,153,0.05))", borderColor: "var(--accent)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div>
                                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--font-head)" }}>{reportCard.studentName}</div>
                                <div style={{ color: "var(--text-2)", fontSize: 13, marginTop: 4 }}>
                                    {reportCard.className} · {reportCard.sessionName} · Term {reportCard.termNumber}
                                </div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "var(--font-head)", color: "var(--accent-2)" }}>
                                    {reportCard.averageScore?.toFixed(1)}%
                                </div>
                                {reportCard.showPosition ? (
                                    <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 4 }}>
                                        Average · Position
                                        <span style={{ fontWeight: 700, color: "var(--accent)", marginLeft: 6 }}>
                                            #{reportCard.position ?? "—"}
                                        </span>
                                    </div>
                                ) : (
                                    <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 4 }}>
                                        Average · Term Grade
                                        <span style={{ fontWeight: 700, color: "var(--accent-2)", marginLeft: 6 }}>
                                            {reportCard.termGrade ?? "—"}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </Card>

                    <Card>
                        {/* FIX: Render correct score fields from ReportCardEntry spec:
                            testScore, examScore, combinedScore, testMaxScore, examMaxScore, grade.
                            The old code used r.score which does not exist on this type. */}
                        <Table
                            columns={[
                                { label: "Subject", render: r => <span style={{ fontWeight: 600 }}>{r.subjectName}</span> },
                                { label: "Teacher", key: "teacherName" },
                                {
                                    label: "CA Score", render: r => r.testScore != null
                                        ? <span>{r.testScore}<span style={{ fontSize: 11, color: "var(--text-3)" }}>/{r.testMaxScore ?? 40}</span></span>
                                        : <span style={{ color: "var(--text-3)" }}>—</span>
                                },
                                {
                                    label: "Exam Score", render: r => r.examScore != null
                                        ? <span>{r.examScore}<span style={{ fontSize: 11, color: "var(--text-3)" }}>/{r.examMaxScore ?? 60}</span></span>
                                        : <span style={{ color: "var(--text-3)" }}>—</span>
                                },
                                {
                                    label: "Total", render: r => r.combinedScore != null
                                        ? <span style={{ fontWeight: 700 }}>{r.combinedScore}</span>
                                        : <span style={{ color: "var(--text-3)" }}>—</span>
                                },
                                { label: "Grade", render: r => r.grade ? <Badge color={gradeColor(r.grade)}>{r.grade}</Badge> : <span style={{ color: "var(--text-3)" }}>—</span> },
                            ]}
                            data={reportCard.entries || []}
                            emptyMsg="No results available"
                        />
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 32, padding: "16px 16px 0", borderTop: "1px solid var(--border)", marginTop: 16 }}>
                            <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "var(--text-3)" }}>TOTAL SCORE</div>
                                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--font-head)" }}>{reportCard.totalScore?.toFixed(1)}</div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "var(--text-3)" }}>AVERAGE</div>
                                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--font-head)", color: "var(--accent)" }}>{reportCard.averageScore?.toFixed(1)}%</div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "var(--text-3)" }}>POSITION</div>
                                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--font-head)", color: "var(--accent-2)" }}>#{reportCard.position}</div>
                            </div>
                        </div>
                        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
                            <Btn size="sm" variant="ghost" icon="⬇"
                                onClick={() => exportReportCardPDF({ reportCard, schoolName: user?.schoolName })}>
                                Download PDF
                            </Btn>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
}

function StudentTranscript({ user }) {
    const [sessions, setSessions] = useState([]);
    const [selectedSession, setSelectedSession] = useState("");
    const [transcript, setTranscript] = useState(null);
    const [loading, setLoading] = useState(false);
    const toast = useToast();

    useEffect(() => {
        api.getSessions().then(r => setSessions(r.data || [])).catch(() => { });
    }, []);

    const handleSelect = async (sessionId) => {
        setSelectedSession(sessionId);
        if (!sessionId) return;
        setLoading(true);
        try {
            const r = await api.getTranscript(user.profileId, sessionId);
            setTranscript(r.data);
        } catch (e) { toast.error(e.message); }
        setLoading(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Full Transcript" subtitle="Complete academic record across all terms" />
            <Card style={{ marginBottom: 20 }}>
                <Select label="Select Session" value={selectedSession} onChange={e => handleSelect(e.target.value)}>
                    <option value="">Choose an academic session</option>
                    {sessions.map(s => <option key={s.id} value={s.id}>{s.sessionName}</option>)}
                </Select>
            </Card>
            {loading && <div style={{ textAlign: "center", padding: 40 }}><Spinner size={32} /></div>}
            {transcript && !loading && (
                <div className="fade-up" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    <Card style={{ background: "linear-gradient(135deg, rgba(79,142,247,0.08), transparent)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div>
                                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--font-head)" }}>{transcript.studentName}</div>
                                <div style={{ color: "var(--text-2)", fontSize: 13 }}>Session: {transcript.sessionName}</div>
                                {transcript.sessionAveragePercentage != null && (
                                    <div style={{ fontSize: 13, color: "var(--accent)", marginTop: 4, fontWeight: 600 }}>
                                        Session Average: {transcript.sessionAveragePercentage.toFixed(1)}%
                                    </div>
                                )}
                            </div>
                            <Btn size="sm" variant="ghost" icon="⬇"
                                onClick={() => exportTranscriptPDF({ transcript, schoolName: user?.schoolName })}>
                                Download PDF
                            </Btn>
                        </div>
                    </Card>
                    {(transcript.terms || []).map(term => (
                        <Card key={term.termNumber}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                                <h3 style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)" }}>Term {term.termNumber}</h3>
                                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>Avg: {term.averageScore?.toFixed(1)}%</div>
                            </div>
                            {/* FIX: Use combinedScore instead of the non-existent score field.
                                Also display CA and exam split where available. */}
                            <Table
                                columns={[
                                    { label: "Subject", render: r => <span style={{ fontWeight: 500 }}>{r.subjectName}</span> },
                                    { label: "Teacher", key: "teacherName" },
                                    {
                                        label: "CA", render: r => r.testScore != null
                                            ? <span>{r.testScore}<span style={{ fontSize: 11, color: "var(--text-3)" }}>/{r.testMaxScore ?? 40}</span></span>
                                            : <span style={{ color: "var(--text-3)" }}>—</span>
                                    },
                                    {
                                        label: "Exam", render: r => r.examScore != null
                                            ? <span>{r.examScore}<span style={{ fontSize: 11, color: "var(--text-3)" }}>/{r.examMaxScore ?? 60}</span></span>
                                            : <span style={{ color: "var(--text-3)" }}>—</span>
                                    },
                                    {
                                        label: "Total", render: r => r.combinedScore != null
                                            ? <span style={{ fontWeight: 700 }}>{r.combinedScore}</span>
                                            : <span style={{ color: "var(--text-3)" }}>—</span>
                                    },
                                    { label: "Grade", render: r => r.grade ? <Badge color={gradeColor(r.grade)}>{r.grade}</Badge> : <span style={{ color: "var(--text-3)" }}>—</span> },
                                ]}
                                data={term.entries || []}
                            />
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────
// SETTINGS PAGE (all roles)
// ─────────────────────────────────────────────
function SettingsPage({ user }) {
    const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const toast = useToast();

    const handleChange = async () => {
        const errs = {};
        if (!form.currentPassword) errs.currentPassword = "Required";
        if (form.newPassword.length < 8) errs.newPassword = "Minimum 8 characters";
        if (form.newPassword !== form.confirm) errs.confirm = "Passwords do not match";
        if (Object.keys(errs).length) { setErrors(errs); return; }
        setLoading(true);
        try {
            await api.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
            toast.success("Password changed successfully");
            setForm({ currentPassword: "", newPassword: "", confirm: "" });
        } catch (e) { toast.error(e.message); }
        setLoading(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Settings" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 6 }}>Account Info</h3>
                    <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 20 }}>Your current account details</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {[
                            { label: "Email", value: user.email },
                            { label: "Role", value: user.role },
                            { label: "School", value: user.schoolName || "Platform Admin" },
                            { label: "School ID", value: user.schoolId || "N/A" },
                        ].map((item, i) => (
                            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                                <span style={{ fontSize: 13, color: "var(--text-2)" }}>{item.label}</span>
                                <span style={{ fontSize: 13, fontWeight: 500 }}>{item.value}</span>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 6 }}>Change Password</h3>
                    <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 20 }}>Update your login password</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        <Input label="Current Password" type="password" value={form.currentPassword} onChange={e => setForm(f => ({ ...f, currentPassword: e.target.value }))} error={errors.currentPassword} />
                        <Input label="New Password" type="password" value={form.newPassword} onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))} error={errors.newPassword} />
                        <Input label="Confirm New Password" type="password" value={form.confirm} onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))} error={errors.confirm} />
                        <Btn loading={loading} onClick={handleChange} style={{ marginTop: 4 }}>Update Password</Btn>
                    </div>
                </Card>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────
// MAIN APP SHELL
// ─────────────────────────────────────────────
function AppShell() {
    const { user, logout } = useAuth();
    const [page, setPage] = useState("dashboard");

    const renderPage = () => {
        const role = user.role;

        if (role === "SYSTEM_ADMIN") {
            if (page === "dashboard") return <SystemAdminDashboard />;
            if (page === "schools") return <SchoolsPage />;
            if (page === "settings") return <SettingsPage user={user} />;
        }

        if (role === "SCHOOL_ADMIN") {
            if (page === "dashboard") return <SchoolAdminDashboard user={user} />;
            if (page === "sessions") return <SessionsPage user={user} />;
            if (page === "classes") return <ClassesPage />;
            if (page === "subjects") return <SubjectsPage />;
            if (page === "teachers") return <TeachersPage user={user} />;
            if (page === "students") return <StudentsPage user={user} />;
            if (page === "examinations") return <ExaminationsPage />;
            if (page === "timetables") return <TimetablesPage />;
            if (page === "config") return <SchoolConfigPage />;
            if (page === "settings") return <SettingsPage user={user} />;
        }

        if (role === "TEACHER") {
            if (page === "dashboard") return <TeacherDashboard user={user} />;
            if (page === "my-classes") return <TeacherClassesPage user={user} />;
            if (page === "my-subjects") return <TeacherSubjectsPage user={user} />;
            if (page === "results") return <TeacherResultsPage user={user} />;
            if (page === "settings") return <SettingsPage user={user} />;
        }

        if (role === "STUDENT") {
            if (page === "dashboard") return <StudentDashboard user={user} />;
            if (page === "my-subjects") return <StudentDashboard user={user} />;
            if (page === "report-card") return <StudentReportCard user={user} />;
            if (page === "transcript") return <StudentTranscript user={user} />;
            if (page === "settings") return <SettingsPage user={user} />;
        }

        return <div style={{ padding: 40, color: "var(--text-3)" }}>Page not found</div>;
    };

    return (
        <div style={{ display: "flex", minHeight: "100vh" }}>
            <Sidebar role={user.role} currentPage={page} setPage={setPage} schoolName={user.schoolName} onLogout={logout} />
            <main style={{
                marginLeft: "var(--sidebar-w)", flex: 1, padding: "32px 36px",
                minHeight: "100vh", overflowY: "auto",
                background: "var(--bg)",
                backgroundImage: "radial-gradient(ellipse at top right, rgba(79,142,247,0.04) 0%, transparent 50%)",
            }}>
                {renderPage()}
            </main>
        </div>
    );
}

// ─────────────────────────────────────────────
// ROOT
// ─────────────────────────────────────────────
export default function App() {
    return (
        <>
            <GlobalStyles />
            <ToastProvider>
                <AuthProvider>
                    <Root />
                </AuthProvider>
            </ToastProvider>
        </>
    );
}

function Root() {
    const { user, loading } = useAuth();

    useEffect(() => {
        document.title = APP_NAME;
    }, []);

    if (loading) return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "var(--bg)" }}>
            <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-head)", fontWeight: 800, fontSize: 28, marginBottom: 20 }}>
                    <span style={{ color: "var(--accent)" }}>{APP_NAME_1}</span>{APP_NAME_2}
                </div>
                <Spinner size={28} />
            </div>
        </div>
    );

    return user ? <AppShell /> : <LoginPage />;
}