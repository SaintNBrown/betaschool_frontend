import { useState, useEffect, useContext, createContext, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import * as XLSX from "xlsx";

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
    @keyframes slideInRight { from { transform: translateX(100%); opacity:0; } to { transform: translateX(0); opacity:1; } }
    @keyframes toastIn { from { transform: translateY(100%) scale(.95); opacity:0; } to { transform: translateY(0) scale(1); opacity:1; } }
    @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
    @keyframes drawerIn { from { transform: translateX(-100%); } to { transform: translateX(0); } }

    .fade-up { animation: fadeUp .35s ease both; }
    .fade-up-1 { animation: fadeUp .35s .05s ease both; }
    .fade-up-2 { animation: fadeUp .35s .1s ease both; }
    .fade-up-3 { animation: fadeUp .35s .15s ease both; }
    .fade-up-4 { animation: fadeUp .35s .2s ease both; }
    .fade-up-5 { animation: fadeUp .35s .25s ease both; }

    /* Base elements */
    button { cursor: pointer; border: none; outline: none; font-family: var(--font-body); -webkit-tap-highlight-color: transparent; }
    input, select, textarea { font-family: var(--font-body); outline: none; }
    a { color: inherit; text-decoration: none; }

    /* Utility classes */
    .skeleton {
      background: linear-gradient(90deg, var(--bg-2) 25%, var(--bg-3) 50%, var(--bg-2) 75%);
      background-size: 200% 100%;
      animation: shimmer 1.5s infinite;
      border-radius: 6px;
    }

    /* ─── MOBILE TOPBAR (hidden on desktop) ─── */
    .mobile-topbar {
      display: none;
    }

    /* ─── MOBILE TABLE → CARD TRANSFORM ─── */
    .mobile-card-table thead { display: none; }
    .mobile-card-table tbody tr {
      display: block;
      background: var(--bg-2);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      margin-bottom: 10px;
      padding: 12px 14px;
    }
    .mobile-card-table tbody td {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 0 !important;
      border-bottom: 1px solid var(--border) !important;
      font-size: 13px !important;
      color: var(--text) !important;
    }
    .mobile-card-table tbody td:last-child { border-bottom: none !important; flex-wrap: wrap; gap: 6px; }
    .mobile-card-table tbody td::before {
      content: attr(data-label);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-3);
      flex-shrink: 0;
      margin-right: 12px;
    }

    /* ─── RESPONSIVE GRID HELPERS ─── */
    .grid-auto-fill { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
    .grid-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .grid-3col { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }

    /* ─── RESPONSIVE BREAKPOINTS ─── */

    /* Tablet: 768px – 1024px */
    @media (max-width: 1024px) {
      :root { --sidebar-w: 200px; }
      .grid-3col { grid-template-columns: 1fr 1fr; }
    }

    /* Mobile: < 768px */
    @media (max-width: 767px) {
      :root { --sidebar-w: 0px; }

      .mobile-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 16px;
        height: var(--topbar-h);
        background: var(--bg-1);
        border-bottom: 1px solid var(--border);
        position: sticky;
        top: 0;
        z-index: 90;
        flex-shrink: 0;
      }

      .desktop-sidebar {
        display: none !important;
      }

      main {
        margin-left: 0 !important;
        padding: 16px !important;
      }

      /* Drawer overlay */
      .mobile-drawer-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.65);
        z-index: 200;
        backdrop-filter: blur(3px);
        animation: fadeIn .2s ease;
      }

      .mobile-drawer {
        position: fixed;
        left: 0;
        top: 0;
        bottom: 0;
        width: 280px;
        background: var(--bg-1);
        border-right: 1px solid var(--border-strong);
        z-index: 201;
        display: flex;
        flex-direction: column;
        animation: drawerIn .25s cubic-bezier(.4,0,.2,1);
        overflow-y: auto;
      }

      /* Modal full-screen on mobile */
      .modal-inner {
        margin: 0 !important;
        border-radius: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        min-height: 100vh !important;
        max-height: 100vh !important;
        overflow-y: auto !important;
        animation: slideInRight .25s ease !important;
      }

      .modal-backdrop {
        align-items: flex-start !important;
        padding: 0 !important;
      }

      /* Card grids → single column */
      .grid-auto-fill { grid-template-columns: 1fr !important; }
      .grid-2col { grid-template-columns: 1fr !important; }
      .grid-3col { grid-template-columns: 1fr !important; }

      /* Two-panel layouts → stacked */
      .two-panel { flex-direction: column !important; }
      .two-panel > * { width: 100% !important; }

      /* Section headers */
      .section-header { flex-direction: column !important; align-items: flex-start !important; gap: 10px !important; }

      /* Stat cards → 2 per row on mobile */
      .stat-grid { grid-template-columns: 1fr 1fr !important; gap: 10px !important; }

      /* Reduce padding on cards */
      .card-padded { padding: 16px !important; }

      /* Tables → card mode */
      table.responsive thead { display: none; }
      table.responsive, table.responsive tbody, table.responsive tr, table.responsive td { display: block; width: 100%; }
      table.responsive tr {
        background: var(--bg-2);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        margin-bottom: 10px;
        padding: 12px 14px;
        overflow: hidden;
      }
      table.responsive td {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 7px 0 !important;
        border-bottom: 1px solid var(--border) !important;
        color: var(--text) !important;
        font-size: 13px !important;
      }
      table.responsive td:last-child { border-bottom: none !important; flex-wrap: wrap; gap: 6px; padding-top: 10px !important; }
      table.responsive td[data-label]::before {
        content: attr(data-label);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--text-3);
        flex-shrink: 0;
        margin-right: auto;
      }

      /* Login page */
      .login-wrap { padding: 16px !important; }
      .login-card { padding: 24px 20px !important; }

      /* Timetable grid: allow horizontal scroll */
      .timetable-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }

      /* Examination / score modal list */
      .score-row { flex-direction: column !important; align-items: flex-start !important; gap: 8px !important; }
      .score-row input { width: 100% !important; }

      /* Tab bar */
      .tab-bar { overflow-x: auto; -webkit-overflow-scrolling: touch; }
      .tab-bar::-webkit-scrollbar { display: none; }

      /* Form grids in modals */
      .form-grid-2 { grid-template-columns: 1fr !important; }

      /* Slot builder rows */
      .slot-row { grid-template-columns: 1fr 1fr !important; }
      .slot-row-full { grid-template-columns: 1fr !important; }

      /* Toast positioning */
      .toast-container { left: 12px !important; right: 12px !important; bottom: 16px !important; }

      /* Buttons: ensure min tap target 44px */
      button { min-height: 36px; }

      /* Pagination */
      .pagination { flex-wrap: wrap; }
    }

    /* Very small phones */
    @media (max-width: 374px) {
      .stat-grid { grid-template-columns: 1fr !important; }
    }
  `}</style>
);

// ─────────────────────────────────────────────
// MOBILE CONTEXT — tracks drawer open state
// ─────────────────────────────────────────────
const MobileNavContext = createContext(null);

function useMobileNav() {
    return useContext(MobileNavContext);
}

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
    const { _blobResponse, ...fetchOptions } = options; // extract flag, don't pass to fetch
    const headers = { "Content-Type": "application/json", ...(fetchOptions.headers || {}) };
    if (_token) headers["Authorization"] = `Bearer ${_token}`;
    const res = await fetch(`${BASE_URL}${path}`, { ...fetchOptions, headers });

    if (!res.ok) {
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
                        headers["Authorization"] = `Bearer ${newToken}`;
                        const retry = await fetch(`${BASE_URL}${path}`, { ...fetchOptions, headers });
                        if (!retry.ok) {
                            const retryBody = await retry.json().catch(() => ({}));
                            throw new ApiError(retry.status, retryBody.message || "An error occurred");
                        }
                        return _blobResponse ? retry.blob() : retry.json().catch(() => ({})); // ← blob-aware retry
                    }
                } catch (e) { if (e instanceof ApiError) throw e; /* fall through to logout */ }
            }
            if (_on401) _on401();
            throw new ApiError(401, "Your session has expired. Please sign in again.");
        }
        const body = await res.json().catch(() => ({}));
        throw new ApiError(res.status, body.message || "An error occurred", body.fieldErrors || null);
    }

    return _blobResponse ? res.blob() : res.json().catch(() => ({}));
}

const api = {
    login: (data) => apiFetch("/auth/login", { method: "POST", body: JSON.stringify(data) }),
    changePassword: (data) => apiFetch("/auth/change-password", { method: "POST", body: JSON.stringify(data) }),
    forgotPassword: (data) => apiFetch("/auth/forgot-password", { method: "POST", body: JSON.stringify(data) }),
    resetPassword: (data) => apiFetch("/auth/reset-password", { method: "POST", body: JSON.stringify(data) }),
    refresh: (data) => apiFetch("/auth/refresh", { method: "POST", body: JSON.stringify(data) }),
    registerSchool: (data) => apiFetch("/admin/schools", { method: "POST", body: JSON.stringify(data) }),
    getAllSchools: (page = 0, size = 20) => apiFetch(`/admin/schools?page=${page}&size=${size}`),
    getActiveSchools: () => apiFetch("/admin/schools/active"),
    getSchool: (id) => apiFetch(`/admin/schools/${id}`),
    getSchoolUsers: (id) => apiFetch(`/admin/schools/${id}/users`),
    suspendSchool: (id, reason) => apiFetch(`/admin/schools/${id}/suspend${reason ? `?reason=${encodeURIComponent(reason)}` : ""}`, { method: "PATCH" }),
    reactivateSchool: (id) => apiFetch(`/admin/schools/${id}/reactivate`, { method: "PATCH" }),
    deactivateSchool: (id, reason) => apiFetch(`/admin/schools/${id}/deactivate?reason=${encodeURIComponent(reason)}`, { method: "PATCH" }),
    createUser: (schoolId, data) => apiFetch(`/schools/${schoolId}/users`, { method: "POST", body: JSON.stringify(data) }),
    deactivateUser: (userId) => apiFetch(`/schools/users/${userId}/deactivate`, { method: "PATCH" }),
    getScoreConfig: () => apiFetch("/schools/config/score"),
    setScoreRatio: (data) => apiFetch("/schools/config/score/ratio", { method: "PUT", body: JSON.stringify(data) }),
    setGradingScale: (data) => apiFetch("/schools/config/score/grading", { method: "PUT", body: JSON.stringify(data) }),
    setReportCardDisplay: (data) => apiFetch("/schools/config/score/display", { method: "PUT", body: JSON.stringify(data) }),
    getSessions: () => apiFetch("/sessions"),
    getCurrentSession: () => apiFetch("/sessions/current"),
    getSession: (id) => apiFetch(`/sessions/${id}`),
    getClassSessions: (sessionId) => apiFetch(`/sessions/${sessionId}/classes`),
    createSession: (data) => apiFetch("/sessions", { method: "POST", body: JSON.stringify(data) }),
    setCurrentSession: (id) => apiFetch(`/sessions/${id}/set-current`, { method: "PATCH" }),
    openClassInSession: (sessionId, classId) => apiFetch(`/sessions/${sessionId}/classes/${classId}`, { method: "POST" }),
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
    getSubjects: () => apiFetch("/subjects"),
    createSubject: (name) => apiFetch(`/subjects?name=${encodeURIComponent(name)}`, { method: "POST" }),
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
    publishTimetable: (classSessionId, data) =>
        apiFetch(`/timetables/class-sessions/${classSessionId}`, { method: "POST", body: JSON.stringify(data) }),
    getActiveTimetable: (classSessionId) => apiFetch(`/timetables/class-sessions/${classSessionId}/active`),
    getTimetableHistory: (classSessionId) => apiFetch(`/timetables/class-sessions/${classSessionId}/history`),
    getTimetable: (timetableId) => apiFetch(`/timetables/${timetableId}`),
    deleteTimetable: (timetableId) => apiFetch(`/timetables/${timetableId}`, { method: "DELETE" }),
    checkSlug: (slug) => apiFetch(`/public/schools/check-slug?slug=${encodeURIComponent(slug)}`),
    selfRegister: (data) => apiFetch("/public/schools/register", { method: "POST", body: JSON.stringify(data) }),
    // Jobs
    createBulkReportCardJob: (data) => apiFetch("/jobs/bulk-report-cards", { method: "POST", body: JSON.stringify(data) }),
    getJob: (jobId) => apiFetch(`/jobs/${jobId}`),
    getJobDownloadUrl: (jobId) => `${BASE_URL}/jobs/${jobId}/download`,
    getRecentJobs: (type, status) => apiFetch(`/jobs?type=${type}&status=${status}`),

    // Data Export
    exportFullData: () => apiFetch("/schools/export/full", { _blobResponse: true }),

    // Both use FormData — do NOT set Content-Type manually (browser sets multipart boundary)
    importStudents: (file) => {
        const fd = new FormData(); fd.append('file', file);
        return fetch(`${BASE_URL}/students/import`, {
            method: 'POST', headers: { Authorization: `Bearer ${_token}` }, body: fd
        }).then(r => r.json());
    },

    importScores: (examinationId, scoreType, file) => {
        const fd = new FormData(); fd.append('file', file);
        return fetch(`${BASE_URL}/examinations/${examinationId}/scores/import?scoreType=${scoreType}`, {
            method: 'POST', headers: { Authorization: `Bearer ${_token}` }, body: fd
        }).then(r => r.json());
    },

    // Templates — use anchor download (GET, returns binary)
    downloadStudentTemplate: () => triggerDownload(`${BASE_URL}/students/import/template`),
    downloadScoreTemplate: () => triggerDownload(`${BASE_URL}/examinations/scores/import/template`),

    importCaScores: (examinationId, file) => {
        const fd = new FormData(); fd.append('file', file);
        return fetch(`${BASE_URL}/examinations/scores/import/ca?examinationId=${examinationId}`,
            { method: 'POST', headers: { Authorization: `Bearer ${_token}` }, body: fd }
        ).then(r => r.json());
    },
    downloadCaTemplate: () => triggerDownload(`${BASE_URL}/examinations/scores/import/ca/template`),
    downloadExamTemplate: () => triggerDownload(`${BASE_URL}/examinations/scores/import/exam/template`),

    getTimetableConflicts: (classSessionId) => apiFetch(`/timetables/class-sessions/${classSessionId}/conflicts`),

    generateTimetable: (classSessionId, data) =>
        apiFetch(`/timetables/class-sessions/${classSessionId}/generate`, {
            method: "POST",
            body: JSON.stringify(data),
        }),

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
            <div className="toast-container" style={{ position: "fixed", bottom: 24, right: 24, left: "auto", zIndex: 9999, display: "flex", flexDirection: "column", gap: 10, maxWidth: 340 }}>
                {toasts.map(t => (
                    <div key={t.id} style={{
                        background: t.type === "success" ? "#0d2a1f" : t.type === "error" ? "#2a0d16" : t.type === "warn" ? "#2a1e0d" : "#0d1a2a",
                        border: `1px solid ${t.type === "success" ? "var(--accent-2)" : t.type === "error" ? "var(--danger)" : t.type === "warn" ? "var(--warn)" : "var(--accent)"}`,
                        borderRadius: "var(--radius)",
                        padding: "12px 18px",
                        color: "var(--text)",
                        fontSize: 13,
                        fontWeight: 500,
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
    <div className={`card-padded ${className}`} style={{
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
            whiteSpace: "nowrap",
        }}>{children}</span>
    );
};

const Input = ({ label, error, icon, ...props }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {label && <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", letterSpacing: "0.03em" }}>{label}</label>}
        <div style={{ position: "relative" }}>
            {icon && <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)", fontSize: 16 }}>{icon}</span>}
            <input {...props} style={{
                width: "100%", height: 42, background: "var(--bg-2)", border: `1px solid ${error ? "var(--danger)" : "var(--border)"}`,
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
            width: "100%", height: 42, background: "var(--bg-2)", border: `1px solid ${error ? "var(--danger)" : "var(--border)"}`,
            borderRadius: "var(--radius)", color: "var(--text)", padding: "0 14px",
            fontSize: 14, appearance: "none", cursor: "pointer",
            ...props.style,
        }}>{children}</select>
        {error && <span style={{ fontSize: 11, color: "var(--danger)" }}>{error}</span>}
    </div>
);

// Updated Modal — full-screen on mobile via CSS class
const Modal = ({ open, onClose, title, children, width = 480 }) => {
    // Lock body scroll when open on mobile
    useEffect(() => {
        if (open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => { document.body.style.overflow = ""; };
    }, [open]);

    if (!open) return null;
    return createPortal(
        <div className="modal-backdrop" style={{
            position: "fixed", inset: 0, zIndex: 1000,
            background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)",
            display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
            animation: "fadeIn .2s ease",
        }} onClick={e => e.target === e.currentTarget && onClose()}>
            <div className="modal-inner" style={{
                background: "var(--bg-1)", border: "1px solid var(--border-strong)",
                borderRadius: "var(--radius-lg)", padding: 28, width: "100%", maxWidth: width,
                maxHeight: "calc(100vh - 40px)", overflowY: "auto",
                animation: "fadeUp .25s ease",
                boxShadow: "var(--shadow-lg)",
            }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, position: "sticky", top: 0, background: "var(--bg-1)", paddingTop: 4, zIndex: 1 }}>
                    <h3 style={{ fontSize: 17, fontWeight: 700, fontFamily: "var(--font-head)" }}>{title}</h3>
                    <button onClick={onClose} style={{ background: "var(--bg-3)", border: "none", color: "var(--text-2)", width: 36, height: 36, borderRadius: "50%", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>×</button>
                </div>
                {children}
            </div>
        </div>,
        document.body
    );
};

// Responsive Table — adds data-label attrs and responsive class
const Table = ({ columns, data, loading, emptyMsg = "No data found" }) => (
    <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
        <table className="responsive" style={{ width: "100%", borderCollapse: "collapse" }}>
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
                                <td key={j}
                                    data-label={col.label}
                                    style={{ padding: "13px 16px", color: j === 0 ? "var(--text)" : "var(--text-2)", fontSize: 13 }}>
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
                <div style={{ fontSize: 28, lineHeight: 1 }}>{icon}</div>
                {trend && <Badge color={trend > 0 ? "green" : "red"}>↑ {Math.abs(trend)}%</Badge>}
            </div>
            <div>
                <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "var(--font-head)", color: colors[color] || colors.blue }}>{value}</div>
                <div style={{ fontSize: 13, color: "var(--text-2)", marginTop: 2 }}>{label}</div>
            </div>
        </Card>
    );
};

const SectionHeader = ({ title, subtitle, action }) => (
    <div className="section-header" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 20, gap: 12 }}>
        <div style={{ minWidth: 0 }}>
            <h2 style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--font-head)", lineHeight: 1.2 }}>{title}</h2>
            {subtitle && <p style={{ fontSize: 13, color: "var(--text-2)", marginTop: 4 }}>{subtitle}</p>}
        </div>
        {action && <div style={{ flexShrink: 0 }}>{action}</div>}
    </div>
);

const EmptyState = ({ icon = "📭", title, desc }) => (
    <div style={{ textAlign: "center", padding: "48px 20px", color: "var(--text-3)" }}>
        <div style={{ fontSize: 36, marginBottom: 12 }}>{icon}</div>
        <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-2)", marginBottom: 6 }}>{title}</div>
        {desc && <div style={{ fontSize: 13 }}>{desc}</div>}
    </div>
);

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

// 12.00 → "12", 12.50 → "12.5", 12.25 → "12.25"
const fmtScore = (n) => (n == null || n === "" ? "—" : String(+Number(n).toFixed(2)));

const ModalLoader = ({ rows = 4, showLabel = true }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "8px 0" }}>
        {showLabel && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <Spinner size={14} color="var(--accent)" />
                <span style={{ fontSize: 12, color: "var(--text-3)", fontWeight: 500 }}>Loading…</span>
            </div>
        )}
        {Array(rows).fill(0).map((_, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="skeleton" style={{ height: 14, width: `${55 + (i % 3) * 15}%`, borderRadius: 6 }} />
                <div className="skeleton" style={{ height: 14, width: "18%", borderRadius: 6, opacity: 0.6 }} />
            </div>
        ))}
    </div>
);

const SelectLoader = ({ label }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {label && <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", letterSpacing: "0.03em" }}>{label}</label>}
        <div style={{
            width: "100%", height: 42, background: "var(--bg-2)", border: "1px solid var(--border)",
            borderRadius: "var(--radius)", display: "flex", alignItems: "center", gap: 10, padding: "0 14px",
        }}>
            <Spinner size={12} color="var(--text-3)" />
            <div className="skeleton" style={{ height: 12, width: "55%", borderRadius: 4 }} />
        </div>
    </div>
);

const ScoreInputSkeleton = ({ rows = 6 }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {Array(rows).fill(0).map((_, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)", gap: 8 }}>
                <div className="skeleton" style={{ height: 13, width: `${40 + (i % 4) * 10}%`, borderRadius: 4 }} />
                <div className="skeleton" style={{ height: 36, width: 80, borderRadius: "var(--radius)", flexShrink: 0 }} />
            </div>
        ))}
    </div>
);

const ChecklistLoader = ({ rows = 5 }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, background: "var(--bg-2)", borderRadius: "var(--radius)", padding: "6px 10px" }}>
        {Array(rows).fill(0).map((_, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 4px", borderBottom: i < rows - 1 ? "1px solid var(--border)" : "none" }}>
                <div className="skeleton" style={{ width: 14, height: 14, borderRadius: 3, flexShrink: 0 }} />
                <div className="skeleton" style={{ height: 12, width: `${45 + (i % 4) * 12}%`, borderRadius: 4 }} />
                <div className="skeleton" style={{ height: 12, width: "20%", borderRadius: 4, marginLeft: "auto", opacity: 0.5 }} />
            </div>
        ))}
    </div>
);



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
    doc.setFont("times", "bold");
    doc.setFontSize(17);
    doc.setTextColor(10, 10, 10);
    doc.text(schoolName || "School", pageWidth / 2, 18, { align: "center" });
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text(title, pageWidth / 2, 26, { align: "center" });
    if (subtitle) {
        doc.setFont("times", "normal");
        doc.setFontSize(9);
        doc.setTextColor(60, 60, 60);
        doc.text(subtitle, pageWidth / 2, 33, { align: "center" });
    }
    doc.setDrawColor(80, 80, 80);
    doc.setLineWidth(0.6);
    doc.line(14, 37, pageWidth - 14, 37);
    doc.setLineWidth(0.2);
    return 42;
}

const fmtTime = (t) => {
    if (!t) return "";
    return t.slice(0, 5);
};

// ─────────────────────────────────────────────
// 2. GenerateTimetableModal COMPONENT
//
// Drop this anywhere above TimetablesPage in your file.
// It is invoked from TimetablesPage via the "Auto-Generate" button.
//
// Props:
//   open            boolean
//   onClose         () => void
//   classSessionId  string | number
//   classSubjects   ClassSubjectItem[]   (already loaded in TimetablesPage)
//   teachers        TeacherSummary[]     (already loaded in TimetablesPage — see note 3)
//   onGenerated     () => void           (called after success to refresh the timetable)
// ─────────────────────────────────────────────

const ALL_DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];

// ─────────────────────────────────────────────

function GenerateTimetableModal({
    open, onClose, classSessionId, classSubjects, teachers, onGenerated,
}) {
    const toast = useToast();
    const [generating, setGenerating] = useState(false);

    // ── Operating days ───────────────────────────────────────────────────────
    const [operatingDays, setOperatingDays] = useState([...ALL_DAYS]);

    // ── Timing ───────────────────────────────────────────────────────────────
    const [schoolStartTime, setSchoolStartTime] = useState("08:00");
    const [slotDurationMinutes, setSlotDurationMinutes] = useState(40);

    // ── Notes ────────────────────────────────────────────────────────────────
    const [notes, setNotes] = useState("");

    // ── Subject frequencies ──────────────────────────────────────────────────
    const [frequencies, setFrequencies] = useState([]);

    // ── GLOBAL Activities (appear on EVERY day at same position) ─────────────
    const [globalActivities, setGlobalActivities] = useState([
        { label: "Morning Assembly", afterSlotNumber: 0, durationMinutes: 15 },
        { label: "Short Break", afterSlotNumber: 4, durationMinutes: 20 },
    ]);

    // ── DAY-SPECIFIC Activities (replace subject slots on specific days) ─────
    const [daySpecificActivities, setDaySpecificActivities] = useState([]);

    // ── Teacher unavailability ───────────────────────────────────────────────
    const [unavailability, setUnavailability] = useState([]);

    const [schoolClosingTime, setSchoolClosingTime] = useState("");

    // Initialise frequencies whenever classSubjects changes or modal opens
    useEffect(() => {
        if (!open) return;
        setFrequencies(
            classSubjects.map(cs => ({
                classSubjectId: cs.id,
                periodsPerWeek: 1,
                forceDouble: false,
            }))
        );
    }, [open, classSubjects]);

    // ── Helpers ───────────────────────────────────────────────────────────────

    const toggleDay = (day) => {
        setOperatingDays(prev =>
            prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort((a, b) => ALL_DAYS.indexOf(a) - ALL_DAYS.indexOf(b))
        );
    };

    const toggleForceDouble = (classSubjectId) => {
        setFrequencies(prev => prev.map(f =>
            f.classSubjectId === classSubjectId
                ? { ...f, forceDouble: !f.forceDouble }
                : f
        ));
    };

    // Global activities
    const addGlobalActivity = () => {
        setGlobalActivities(prev => [
            ...prev,
            { label: "", afterSlotNumber: 1, durationMinutes: 20 },
        ]);
    };

    const removeGlobalActivity = (i) => setGlobalActivities(prev => prev.filter((_, idx) => idx !== i));
    
    const updateGlobalActivity = (i, field, value) => {
        setGlobalActivities(prev => prev.map((a, idx) =>
            idx === i ? { ...a, [field]: field === "label" ? value : (parseFloat(value) || 0) } : a
        ));
    };

    // Day-specific activities
    const addDaySpecificActivity = () => {
        setDaySpecificActivities(prev => [
            ...prev,
            { label: "", onlyOnDays: [], afterSlotNumber: 1, periodsReplaced: 1, isLastOfDay: false },
        ]);
    };

    const removeDaySpecificActivity = (i) => setDaySpecificActivities(prev => prev.filter((_, idx) => idx !== i));
    
    const updateDaySpecificActivity = (i, field, value) => {
        setDaySpecificActivities(prev => prev.map((a, idx) =>
            idx === i ? { ...a, [field]: field === "label" ? value : (parseInt(value, 10) || 0) } : a
        ));
    };

    const toggleDaySpecificDay = (i, day) => {
        setDaySpecificActivities(prev => prev.map((a, idx) => {
            if (idx !== i) return a;
            const days = a.onlyOnDays.includes(day)
                ? a.onlyOnDays.filter(d => d !== day)
                : [...a.onlyOnDays, day];
            return { ...a, onlyOnDays: days };
        }));
    };

    const toggleDaySpecificLastOfDay = (i) => {
        setDaySpecificActivities(prev => prev.map((a, idx) =>
            idx === i ? { ...a, isLastOfDay: !a.isLastOfDay } : a
        ));
    };

    // Teacher unavailability helpers
    const addUnavailability = () => {
        if (teachers.length === 0) return;
        setUnavailability(prev => [...prev, { teacherId: teachers[0].id, unavailableDays: [] }]);
    };
    const removeUnavailability = (i) => setUnavailability(prev => prev.filter((_, idx) => idx !== i));
    const updateUnavailTeacher = (i, teacherId) => {
        setUnavailability(prev => prev.map((u, idx) =>
            idx === i ? { ...u, teacherId: parseInt(teacherId, 10) } : u
        ));
    };

    const toggleUnavailDay = (i, day) => {
        setUnavailability(prev => prev.map((u, idx) => {
            if (idx !== i) return u;
            const days = u.unavailableDays.includes(day)
                ? u.unavailableDays.filter(d => d !== day)
                : [...u.unavailableDays, day];
            return { ...u, unavailableDays: days };
        }));
    };
    
    const totalPeriods = frequencies.reduce((sum, f) => sum + f.periodsPerWeek, 0);
    
    const globalActivityErrors = globalActivities.map(a => {
        if (!a.label.trim()) return "Label required";
        if (a.durationMinutes < 5) return "Duration must be at least 5 minutes";
        if (a.afterSlotNumber < 0) return "After slot must be 0 or higher";
        return null;
    });
    
    const daySpecificErrors = daySpecificActivities.map(a => {
        if (!a.label.trim()) return "Label required";
        if (a.periodsReplaced < 1) return "Must replace at least 1 slot";
        if (a.afterSlotNumber < 0) return "After slot must be 0 or higher";
        if (a.onlyOnDays.length === 0) return "Select at least one day";
        return null;
    });
    
    const hasErrors =
        operatingDays.length === 0 ||
        slotDurationMinutes < 1 ||
        !schoolStartTime ||
        frequencies.every(f => f.periodsPerWeek === 0) ||
        globalActivityErrors.some(Boolean) ||
        daySpecificErrors.some(Boolean);

    // ── Submit ────────────────────────────────────────────────────────────────

    const handleGenerate = async () => {
        if (hasErrors) return;
        setGenerating(true);
        try {
            // Build activities array combining global and day-specific
            const activities = [];
            
            // Add global activities (isDaySpecific = false, isLast = false)
            globalActivities.forEach(a => {
                if (a.label.trim()) {
                    activities.push({
                        label: a.label.trim(),
                        durationMinutes: a.durationMinutes,
                        afterSlotNumber: a.afterSlotNumber,
                        periodsReplaced: null,
                        isLastOfDay: false,
                        onlyOnDays: null,
                    });
                }
            });
            
            // Add day-specific activities
            daySpecificActivities.forEach(a => {
                if (a.label.trim() && a.onlyOnDays.length > 0) {
                    activities.push({
                        label: a.label.trim(),
                        durationMinutes: null,
                        afterSlotNumber: a.afterSlotNumber,
                        periodsReplaced: a.periodsReplaced,
                        isLastOfDay: a.isLastOfDay,
                        onlyOnDays: a.onlyOnDays,
                    });
                }
            });
            
            // Build teacherUnavailableDays array
            const teacherUnavailableDays = unavailability
                .filter(u => u.unavailableDays.length > 0)
                .map(u => ({
                    teacherId: u.teacherId,
                    unavailableDays: u.unavailableDays,
                }));
            
            const payload = {
                operatingDays,
                slotDurationMinutes: parseInt(slotDurationMinutes, 10),
                schoolStartTime,
                subjectFrequencies: frequencies
                    .filter(f => f.periodsPerWeek > 0)
                    .map(f => ({
                        classSubjectId: f.classSubjectId,
                        periodsPerWeek: f.periodsPerWeek,
                        ...(f.forceDouble ? { forceDouble: true } : {}),
                    })),
                activities: activities.length > 0 ? activities : undefined,
                teacherUnavailableDays: teacherUnavailableDays.length > 0 ? teacherUnavailableDays : undefined,
                notes: notes.trim() || undefined,
            };
            
            // Add schoolClosingTime only if provided
            if (schoolClosingTime) {
                payload.schoolClosingTime = schoolClosingTime;
            }
            
            await api.generateTimetable(classSessionId, payload);
            toast.success("Timetable generated and published successfully.");
            onGenerated();
            onClose();
        } catch (e) {
            toast.error(e.message || "Generation failed. Check constraints and try again.");
        }
        setGenerating(false);
    };

    // ── Section header style ──────────────────────────────────────────────────
    const sectionLabel = (text) => (
        <div style={{
            fontSize: 10, fontWeight: 700, color: "var(--text-3)",
            letterSpacing: "0.07em", marginBottom: 10, marginTop: 4,
        }}>
            {text}
        </div>
    );

    const inputStyle = {
        height: 36, background: "var(--bg-1)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)", color: "var(--text)",
        padding: "0 10px", fontSize: 13,
        fontFamily: "var(--font-body)", outline: "none",
    };

    return (
        <Modal open={open} onClose={onClose} title="Auto-Generate Timetable" width={780}>

            {/* Info banner */}
            <div style={{
                padding: "10px 14px", background: "var(--accent-dim)",
                border: "1px solid rgba(79,142,247,0.25)", borderRadius: "var(--radius)",
                fontSize: 12, color: "var(--accent)", marginBottom: 20, lineHeight: 1.6,
            }}>
                ✦ The generator will automatically schedule subjects across the week respecting teacher conflicts,
                consecutive period limits, and all activity placements. It publishes immediately on success.
                <br />
                <strong>Global activities</strong> appear at the SAME position every day (e.g. Break always after slot 4).
                <strong> Day-specific activities</strong> REPLACE subject slots on specific days (e.g. Sports replaces 2 periods on Thursday).
            </div>

            {/* ── Operating days ── */}
            {sectionLabel("OPERATING DAYS")}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 20 }}>
                {ALL_DAYS.map(day => {
                    const active = operatingDays.includes(day);
                    return (
                        <button key={day} onClick={() => toggleDay(day)} style={{
                            padding: "6px 14px", borderRadius: "var(--radius)",
                            border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
                            background: active ? "var(--accent-dim)" : "var(--bg-2)",
                            color: active ? "var(--accent)" : "var(--text-2)",
                            fontSize: 12, fontWeight: active ? 700 : 400,
                            cursor: "pointer", fontFamily: "var(--font-body)",
                            transition: "all .15s",
                        }}>
                            {day.slice(0, 3)}
                        </button>
                    );
                })}
                {operatingDays.length === 0 && (
                    <span style={{ fontSize: 11, color: "var(--danger)", marginLeft: 4, alignSelf: "center" }}>
                        ⚠ Select at least one day
                    </span>
                )}
            </div>

            {/* ── Timing ── */}
            {sectionLabel("SCHOOL TIMING")}
            <div style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr 1fr",
                gap: 12, marginBottom: 20,
            }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <label style={{ fontSize: 11, fontWeight: 500, color: "var(--text-2)" }}>
                        School start time
                    </label>
                    <input type="time" value={schoolStartTime}
                        onChange={e => setSchoolStartTime(e.target.value)}
                        style={{ ...inputStyle, width: "100%" }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <label style={{ fontSize: 11, fontWeight: 500, color: "var(--text-2)" }}>
                        School closing time
                        <span style={{ fontWeight: 400, color: "var(--text-3)", marginLeft: 4 }}>(optional)</span>
                    </label>
                    <input type="time" value={schoolClosingTime}
                        onChange={e => setSchoolClosingTime(e.target.value)}
                        style={{ ...inputStyle, width: "100%" }} />
                    {schoolClosingTime && (
                        <span style={{ fontSize: 9, color: "var(--text-3)" }}>
                            Days that exceed this time will be capped
                        </span>
                    )}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <label style={{ fontSize: 11, fontWeight: 500, color: "var(--text-2)" }}>
                        Period duration (minutes)
                    </label>
                    <input type="number" min="5" max="120" value={slotDurationMinutes}
                        onChange={e => setSlotDurationMinutes(e.target.value)}
                        style={{ ...inputStyle, width: "100%" }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <label style={{ fontSize: 11, fontWeight: 500, color: "var(--text-2)" }}>
                        Notes (optional)
                    </label>
                    <input type="text" value={notes}
                        onChange={e => setNotes(e.target.value)}
                        placeholder="e.g. First term"
                        style={{ ...inputStyle, width: "100%" }} />
                </div>
            </div>

            {/* ── GLOBAL ACTIVITIES ── */}
            {sectionLabel("GLOBAL ACTIVITIES (same position every day)")}
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 6 }}>
                {globalActivities.map((a, i) => (
                    <div key={i} style={{
                        padding: "10px 12px", background: "var(--bg-2)",
                        borderRadius: "var(--radius)",
                        border: `1px solid ${globalActivityErrors[i] ? "rgba(244,63,94,.4)" : "var(--border)"}`,
                        display: "flex", flexDirection: "column", gap: 10,
                    }}>
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "1.6fr 1fr 1fr auto",
                            gap: 8, alignItems: "end",
                        }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <label style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 600 }}>LABEL</label>
                                <input value={a.label}
                                    onChange={e => updateGlobalActivity(i, "label", e.target.value)}
                                    placeholder="e.g. Break, Assembly"
                                    style={{ ...inputStyle, width: "100%" }} />
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <label style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 600 }}>
                                    AFTER SLOT #
                                </label>
                                <input type="number" min="0" value={a.afterSlotNumber}
                                    onChange={e => updateGlobalActivity(i, "afterSlotNumber", e.target.value)}
                                    style={{ ...inputStyle, width: "100%" }} />
                                <span style={{ fontSize: 9, color: "var(--text-3)" }}>
                                    {a.afterSlotNumber === 0
                                        ? "Before the first period"
                                        : `After period ${a.afterSlotNumber}`}
                                </span>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <label style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 600 }}>
                                    DURATION (minutes)
                                </label>
                                <input type="number" step="5" min="5" value={a.durationMinutes}
                                    onChange={e => updateGlobalActivity(i, "durationMinutes", e.target.value)}
                                    style={{ ...inputStyle, width: "100%" }} />
                                <span style={{ fontSize: 9, color: "var(--text-3)" }}>
                                    {a.durationMinutes} min
                                </span>
                            </div>
                            <div style={{ display: "flex", alignItems: "flex-end" }}>
                                <Btn size="sm" variant="danger" onClick={() => removeGlobalActivity(i)}>✕</Btn>
                            </div>
                        </div>
                        {globalActivityErrors[i] && (
                            <div style={{ fontSize: 11, color: "var(--danger)" }}>⚠ {globalActivityErrors[i]}</div>
                        )}
                    </div>
                ))}
            </div>
            <div style={{ marginBottom: 24 }}>
                <Btn variant="ghost" size="sm" onClick={addGlobalActivity}>+ Add Global Activity</Btn>
                <span style={{ fontSize: 11, color: "var(--text-3)", marginLeft: 10 }}>
                    These appear at the same position every operating day (e.g. Break always after slot 4)
                </span>
            </div>

            {/* ── DAY-SPECIFIC ACTIVITIES ── */}
            {sectionLabel("DAY-SPECIFIC ACTIVITIES (replace subject slots)")}
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 6 }}>
                {daySpecificActivities.map((a, i) => (
                    <div key={i} style={{
                        padding: "10px 12px", background: "var(--bg-2)",
                        borderRadius: "var(--radius)",
                        border: `1px solid ${daySpecificErrors[i] ? "rgba(244,63,94,.4)" : "var(--border)"}`,
                        display: "flex", flexDirection: "column", gap: 10,
                    }}>
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "1.6fr 1fr 1fr auto",
                            gap: 8, alignItems: "end",
                        }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <label style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 600 }}>LABEL</label>
                                <input value={a.label}
                                    onChange={e => updateDaySpecificActivity(i, "label", e.target.value)}
                                    placeholder="e.g. Sports, Vocational"
                                    style={{ ...inputStyle, width: "100%" }} />
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <label style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 600 }}>
                                    AFTER SLOT #
                                </label>
                                <input type="number" min="0" value={a.afterSlotNumber}
                                    onChange={e => updateDaySpecificActivity(i, "afterSlotNumber", e.target.value)}
                                    style={{ ...inputStyle, width: "100%" }} />
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <label style={{ fontSize: 10, color: "var(--text-3)", fontWeight: 600 }}>
                                    REPLACES PERIODS
                                </label>
                                <input type="number" min="1" step="1" value={a.periodsReplaced}
                                    onChange={e => updateDaySpecificActivity(i, "periodsReplaced", e.target.value)}
                                    style={{ ...inputStyle, width: "100%" }} />
                                <span style={{ fontSize: 9, color: "var(--text-3)" }}>
                                    {a.periodsReplaced * slotDurationMinutes} minutes
                                </span>
                            </div>
                            <div style={{ display: "flex", alignItems: "flex-end" }}>
                                <Btn size="sm" variant="danger" onClick={() => removeDaySpecificActivity(i)}>✕</Btn>
                            </div>
                        </div>

                        {/* Days selector */}
                        <div>
                            <div style={{
                                fontSize: 10, color: "var(--text-3)", fontWeight: 600,
                                letterSpacing: "0.06em", marginBottom: 6,
                            }}>
                                APPEARS ON THESE DAYS
                            </div>
                            <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                                {ALL_DAYS.filter(d => operatingDays.includes(d)).map(day => {
                                    const selected = a.onlyOnDays.includes(day);
                                    return (
                                        <button key={day} onClick={() => toggleDaySpecificDay(i, day)} style={{
                                            padding: "3px 10px", borderRadius: 6, fontSize: 11,
                                            fontWeight: selected ? 700 : 400,
                                            border: `1px solid ${selected ? "var(--accent)" : "var(--border)"}`,
                                            background: selected ? "var(--accent-dim)" : "var(--bg-3)",
                                            color: selected ? "var(--accent)" : "var(--text-3)",
                                            cursor: "pointer", fontFamily: "var(--font-body)",
                                        }}>
                                            {day.slice(0, 3)}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* isLastOfDay toggle */}
                        <div style={{
                            display: "flex", alignItems: "center", justifyContent: "space-between",
                            padding: "8px 12px",
                            background: a.isLastOfDay ? "var(--danger-dim)" : "var(--bg-3)",
                            border: `1px solid ${a.isLastOfDay ? "rgba(244,63,94,0.3)" : "var(--border)"}`,
                            borderRadius: "var(--radius)",
                        }}>
                            <div>
                                <div style={{
                                    fontSize: 12, fontWeight: 600,
                                    color: a.isLastOfDay ? "var(--danger)" : "var(--text-2)",
                                }}>
                                    Last event of the day
                                </div>
                                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
                                    Everything after this activity is cut off on these days
                                </div>
                            </div>
                            <button onClick={() => toggleDaySpecificLastOfDay(i)} style={{
                                padding: "4px 14px", borderRadius: "var(--radius)", fontSize: 12,
                                fontWeight: 600,
                                border: `1px solid ${a.isLastOfDay ? "var(--danger)" : "var(--border)"}`,
                                background: a.isLastOfDay ? "var(--danger)" : "var(--bg-2)",
                                color: a.isLastOfDay ? "#fff" : "var(--text-2)",
                                cursor: "pointer",
                            }}>
                                {a.isLastOfDay ? "On" : "Off"}
                            </button>
                        </div>

                        {daySpecificErrors[i] && (
                            <div style={{ fontSize: 11, color: "var(--danger)" }}>⚠ {daySpecificErrors[i]}</div>
                        )}
                    </div>
                ))}
            </div>
            <div style={{ marginBottom: 24 }}>
                <Btn variant="ghost" size="sm" onClick={addDaySpecificActivity}>+ Add Day-Specific Activity</Btn>
                <span style={{ fontSize: 11, color: "var(--text-3)", marginLeft: 10 }}>
                    These REPLACE subject slots — only appear on selected days
                </span>
            </div>

            {/* ── Subject frequencies ── */}
            {sectionLabel(`SUBJECT PERIODS PER WEEK  ·  Total: ${totalPeriods}`)}
            {classSubjects.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--text-3)", marginBottom: 20 }}>
                    No subjects assigned to this class yet.
                </div>
            ) : (
                <div style={{
                    maxHeight: 220, overflowY: "auto",
                    border: "1px solid var(--border)", borderRadius: "var(--radius)",
                    marginBottom: 20,
                }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                            <tr style={{ background: "var(--bg-2)" }}>
                                <th style={{ padding: "8px 12px", fontSize: 10, fontWeight: 700, color: "var(--text-3)", textAlign: "left", borderBottom: "1px solid var(--border)" }}>SUBJECT</th>
                                <th style={{ padding: "8px 12px", fontSize: 10, fontWeight: 700, color: "var(--text-3)", textAlign: "left", borderBottom: "1px solid var(--border)" }}>TEACHER</th>
                                <th style={{ padding: "8px 12px", fontSize: 10, fontWeight: 700, color: "var(--text-3)", textAlign: "center", borderBottom: "1px solid var(--border)", width: 70 }}>DOUBLE</th>
                                <th style={{ padding: "8px 12px", fontSize: 10, fontWeight: 700, color: "var(--text-3)", textAlign: "center", borderBottom: "1px solid var(--border)", width: 120 }}>PERIODS / WEEK</th>
                            </tr>
                        </thead>
                        <tbody>
                            {classSubjects.map((cs, i) => {
                                const freq = frequencies.find(f => f.classSubjectId === cs.id);
                                const isDouble = freq?.forceDouble ?? false;
                                const periods = freq?.periodsPerWeek ?? 1;
                                const doubleAllowed = periods >= 2;

                                return (
                                    <tr key={cs.id} style={{ borderTop: i > 0 ? "1px solid var(--border)" : "none", opacity: periods === 0 ? 0.45 : 1 }}>
                                        <td style={{ padding: "8px 12px", fontSize: 13, fontWeight: 500 }}>
                                            {cs.subjectName}
                                            {cs.isElective && <Badge color="warn" style={{ marginLeft: 6, fontSize: 9 }}>Elective</Badge>}
                                        </td>
                                        <td style={{ padding: "8px 12px", fontSize: 12, color: "var(--text-2)" }}>
                                            {cs.teacherName || <span style={{ color: "var(--text-3)" }}>Unassigned</span>}
                                        </td>
                                        <td style={{ padding: "6px 12px", textAlign: "center" }}>
                                            <button onClick={() => doubleAllowed && toggleForceDouble(cs.id)}
                                                disabled={!doubleAllowed}
                                                style={{
                                                    padding: "3px 10px", borderRadius: 6, fontSize: 11,
                                                    fontWeight: isDouble ? 700 : 400,
                                                    border: `1px solid ${isDouble ? "var(--accent)" : "var(--border)"}`,
                                                    background: isDouble ? "var(--accent-dim)" : "var(--bg-3)",
                                                    color: isDouble ? "var(--accent)" : "var(--text-3)",
                                                    cursor: doubleAllowed ? "pointer" : "not-allowed",
                                                    opacity: doubleAllowed ? 1 : 0.4,
                                                }}>
                                                {isDouble ? "On" : "Off"}
                                            </button>
                                        </td>
                                        <td style={{ padding: "6px 12px", textAlign: "center" }}>
                                            <input type="number" min="0" max="20" value={periods}
                                                onChange={e => {
                                                    const val = parseInt(e.target.value, 10) || 0;
                                                    setFrequencies(prev => prev.map(f =>
                                                        f.classSubjectId === cs.id
                                                            ? { ...f, periodsPerWeek: val, forceDouble: val >= 2 ? f.forceDouble : false }
                                                            : f
                                                    ));
                                                }}
                                                style={{ ...inputStyle, width: 64, textAlign: "center" }} />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ── Teacher unavailability ── */}
            {sectionLabel("TEACHER UNAVAILABILITY (optional)")}
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 8 }}>
                {unavailability.map((u, i) => {
                    const teacher = teachers.find(t => t.id === u.teacherId);
                    return (
                        <div key={i} style={{ padding: "10px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)", border: "1px solid var(--border)" }}>
                            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
                                <select value={u.teacherId} onChange={e => updateUnavailTeacher(i, e.target.value)} style={{ ...inputStyle, flex: 1 }}>
                                    {teachers.map(t => <option key={t.id} value={t.id}>{t.surname}, {t.otherNames}</option>)}
                                </select>
                                <Btn size="sm" variant="danger" onClick={() => removeUnavailability(i)}>✕</Btn>
                            </div>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                {ALL_DAYS.filter(d => operatingDays.includes(d)).map(day => {
                                    const blocked = u.unavailableDays.includes(day);
                                    return (
                                        <button key={day} onClick={() => toggleUnavailDay(i, day)} style={{
                                            padding: "4px 10px", borderRadius: 6,
                                            border: `1px solid ${blocked ? "var(--danger)" : "var(--border)"}`,
                                            background: blocked ? "var(--danger-dim)" : "var(--bg-3)",
                                            color: blocked ? "var(--danger)" : "var(--text-3)",
                                            fontSize: 11, fontWeight: blocked ? 700 : 400,
                                            cursor: "pointer",
                                        }}>
                                            {day.slice(0, 3)}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
            <div style={{ marginBottom: 24 }}>
                <Btn variant="ghost" size="sm" onClick={addUnavailability} disabled={teachers.length === 0}>
                    + Add Teacher Unavailability
                </Btn>
            </div>

            {/* Validation summary */}
            {hasErrors && (
                <div style={{
                    padding: "10px 14px", background: "var(--danger-dim)",
                    border: "1px solid rgba(244,63,94,.3)", borderRadius: "var(--radius)",
                    fontSize: 12, color: "var(--danger)", marginBottom: 16,
                }}>
                    ⚠ Fix the errors above before generating. Make sure at least one subject has periods &gt; 0.
                </div>
            )}

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
                <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
                <Btn loading={generating} disabled={hasErrors} onClick={handleGenerate} variant="primary" icon={generating ? null : "✦"}>
                    {generating ? "Generating…" : "Generate Timetable"}
                </Btn>
            </div>
        </Modal>
    );
}

async function exportTimetablePDF({ timetable, schoolName }) {
    const JsPDF = await loadJsPDF();
    const doc = new JsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];

    const subtitle = `${timetable.className} — ${timetable.sessionName} | Version ${timetable.version} | Generated: ${new Date().toLocaleDateString()}`;
    const startY = pdfHeader(doc, { schoolName, title: "Weekly Timetable", subtitle, pageWidth });

    // FIX: all time frames across all days
    const timeFrames = getTimeFrames(timetable);

    if (timeFrames.length === 0) {
        doc.text("No schedule data found.", 14, startY + 10);
        doc.save(`Timetable_${timetable.className}.pdf`);
        return;
    }

    const margin = 10;
    const usableWidth = pageWidth - margin * 2;
    const dayColWidth = 18;
    const timeColWidth = (usableWidth - dayColWidth) / timeFrames.length;

    const slotLookup = {};
    DAYS.forEach(day => {
        slotLookup[day] = {};
        (timetable.schedule?.[day] || []).forEach(slot => {
            const key = `${slot.startTime}|${slot.endTime}`;
            slotLookup[day][key] = slot;
        });
    });

    const fmtAmPm = (t) => {
        if (!t) return "";
        const [h, m] = t.split(":").map(Number);
        const h12 = h % 12 || 12;
        return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
    };

    const head = [[
        { content: "Day", styles: { halign: "left", fontStyle: "bold" } },
        ...timeFrames.map(tf => ({
            content: `${fmtAmPm(tf.startTime)}\n– ${fmtAmPm(tf.endTime)}`,
            styles: { halign: "center", fontSize: 7 },
        })),
    ]];

    const body = DAYS.map(day => {
        const cells = [
            { content: day.slice(0, 3), styles: { fontStyle: "bold", halign: "left" } },
        ];

        timeFrames.forEach(tf => {
            // FIX: composite key lookup
            const slot = slotLookup[day]?.[`${tf.startTime}|${tf.endTime}`];
            const label = slot
                ? (slot.subjectName || slot.activityLabel || slot.slotType || "")
                : "";

            let fillColor = [255, 255, 255];
            if (slot) {
                const lc = (slot.activityLabel || slot.slotType || "").toLowerCase();
                if (lc.includes("break")) fillColor = [225, 245, 238];
                else if (lc.includes("devotion") || lc.includes("assembly")) fillColor = [238, 237, 254];
                else if (slot.subjectName) fillColor = [245, 248, 255];
            }

            cells.push({
                content: label,
                styles: { halign: "center", fillColor, textColor: [15, 15, 15] },
            });
        });

        return cells;
    });

    doc.autoTable({
        head,
        body,
        startY,
        tableWidth: usableWidth,
        styles: {
            font: "times",
            fontSize: 7,
            cellPadding: 2,
            valign: "middle",
            textColor: [15, 15, 15],
            lineColor: [120, 120, 120],
            lineWidth: 0.3,
            cellWidth: "wrap",
        },
        headStyles: {
            font: "times",
            fontStyle: "bold",
            fontSize: 6.5,
            fillColor: [20, 30, 48],
            textColor: [255, 255, 255],
            lineColor: [20, 30, 48],
            lineWidth: 0.3,
            halign: "center",
        },
        columnStyles: {
            0: {
                font: "times",
                fontStyle: "bold",
                halign: "left",
                fillColor: [220, 228, 240],
                textColor: [10, 10, 10],
                cellWidth: dayColWidth,
            },
            ...Object.fromEntries(
                timeFrames.map((_, i) => [i + 1, { cellWidth: timeColWidth }])
            ),
        },
        alternateRowStyles: { fillColor: [248, 249, 252] },
        bodyStyles: { fillColor: [255, 255, 255], textColor: [15, 15, 15] },
        margin: { left: margin, right: margin },
    });

    doc.save(`Timetable_${timetable.className}_${timetable.sessionName}.pdf`.replace(/\s+/g, "_"));
}

async function exportReportCardPDF({ reportCard, schoolName }) {
    const JsPDF = await loadJsPDF();
    const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const subtitle = `Student: ${reportCard.studentName} | Class: ${reportCard.className} | ${reportCard.sessionName} — Term ${reportCard.termNumber} | Generated: ${new Date().toLocaleDateString()}`;
    const startY = pdfHeader(doc, { schoolName, title: "Student Report Card", subtitle, pageWidth });
    doc.autoTable({ head: [["Subject", "CA Score", "Exam Score", "Total", "Grade"]], body: (reportCard.entries || []).map(e => [
                                                                                         e.subjectName || "—",
                                                                                         e.testScore != null ? `${fmtScore(e.testScore)} / ${fmtScore(e.testMaxScore ?? 40)}` : "—",
                                                                                         e.examScore != null ? `${fmtScore(e.examScore)} / ${fmtScore(e.examMaxScore ?? 60)}` : "—",
                                                                                         fmtScore(e.combinedScore),
                                                                                         e.grade || "—",
                                                                                     ]), startY, styles: { font: "times", fontSize: 10, cellPadding: 4, textColor: [15, 15, 15], lineColor: [110, 110, 110], lineWidth: 0.3 }, headStyles: { font: "times", fontStyle: "bold", fontSize: 10, fillColor: [20, 30, 48], textColor: [255, 255, 255], lineColor: [20, 30, 48], lineWidth: 0.3 },
                                                                                 columnStyles: {
                                                                                     0: { font: "times", fontStyle: "bold", textColor: [10, 10, 10] },
                                                                                     1: { halign: "center" },
                                                                                     2: { halign: "center" },
                                                                                     3: { halign: "center", fontStyle: "bold", textColor: [10, 10, 10] },
                                                                                     4: { halign: "center", fontStyle: "bold", textColor: [10, 10, 10] },
                                                                                 }, alternateRowStyles: { fillColor: [238, 243, 250], textColor: [15, 15, 15] }, bodyStyles: { fillColor: [255, 255, 255], textColor: [15, 15, 15] }, foot: [[{ content: `Position in Class: #${reportCard.position ?? "—"}`, colSpan: 2, styles: { font: "times", fontStyle: "bold", fillColor: [20, 30, 48], textColor: [255, 255, 255], fontSize: 10 } }, { content: `Total Score: ${reportCard.totalScore?.toFixed(1) ?? "—"}`, colSpan: 2, styles: { font: "times", fontStyle: "bold", fillColor: [20, 30, 48], textColor: [255, 255, 255], fontSize: 10, halign: "center" } }, { content: `Average: ${reportCard.averageScore?.toFixed(1) ?? "—"}%`, colSpan: 2, styles: { font: "times", fontStyle: "bold", fillColor: [20, 30, 48], textColor: [255, 255, 255], fontSize: 10, halign: "center" } }]], footStyles: { font: "times", fontSize: 10, textColor: [255, 255, 255], fillColor: [20, 30, 48], lineColor: [20, 30, 48], lineWidth: 0.3 }, showFoot: "lastPage", margin: { left: 14, right: 14 } });
    doc.save(`ReportCard_${reportCard.studentName}_Term${reportCard.termNumber}.pdf`.replace(/\s+/g, "_"));
}

async function exportTranscriptPDF({ transcript, schoolName }) {
    const JsPDF = await loadJsPDF();
    const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const subtitle = `Student: ${transcript.studentName} | Session: ${transcript.sessionName} | Session Average: ${transcript.sessionAveragePercentage?.toFixed(1) ?? "—"}% | Generated: ${new Date().toLocaleDateString()}`;
    let currentY = pdfHeader(doc, { schoolName, title: "Full Academic Transcript", subtitle, pageWidth });
    (transcript.terms || []).forEach((term, idx) => {
        doc.setFont("times", "bold"); doc.setFontSize(10.5); doc.setTextColor(20, 30, 48);
        doc.text(`Term ${term.termNumber}`, 14, currentY + 4);
        doc.setFont("times", "normal"); doc.setFontSize(9); doc.setTextColor(60, 60, 60);
        doc.text(`Average: ${term.averageScore?.toFixed(1) ?? "—"}%`, 14 + doc.getTextWidth(`Term ${term.termNumber}`) + 4, currentY + 4);
        currentY += 7;
        doc.autoTable({ head: [["Subject", "CA", "Exam", "Total", "Grade"]], body: (term.entries || []).map(e => [e.subjectName || "—", e.testScore != null
                                                                                                                                            ? `${parseInt(e.testScore, 10)} / ${parseInt(e.testMaxScore ?? 40, 10)}`
                                                                                                                                            : "—", e.examScore != null
                                                                                                                                                       ? `${parseInt(e.examScore, 10)} / ${parseInt(e.examMaxScore ?? 60, 10)}`
                                                                                                                                                       : "—", e.combinedScore != null ? String(e.combinedScore) : "—", e.grade || "—"]), startY: currentY, styles: { font: "times", fontSize: 9.5, cellPadding: 3.5, textColor: [15, 15, 15], lineColor: [110, 110, 110], lineWidth: 0.3 }, headStyles: { font: "times", fontStyle: "bold", fontSize: 9.5, fillColor: [20, 30, 48], textColor: [255, 255, 255], lineColor: [20, 30, 48], lineWidth: 0.3 }, columnStyles: { 0: { font: "times", fontStyle: "bold", textColor: [10, 10, 10] }, 2: { halign: "center" }, 3: { halign: "center" }, 4: { halign: "center", fontStyle: "bold", textColor: [10, 10, 10] }, 5: { halign: "center", fontStyle: "bold", textColor: [10, 10, 10] } }, alternateRowStyles: { fillColor: [238, 243, 250], textColor: [15, 15, 15] }, bodyStyles: { fillColor: [255, 255, 255], textColor: [15, 15, 15] }, foot: [[{ content: `Term ${term.termNumber} Average`, colSpan: 4, styles: { font: "times", fontStyle: "bold", fillColor: [20, 30, 48], textColor: [255, 255, 255], fontSize: 9.5 } }, { content: `${term.averageScore?.toFixed(1) ?? "—"}%`, colSpan: 2, styles: { font: "times", fontStyle: "bold", fillColor: [20, 30, 48], textColor: [255, 255, 255], fontSize: 9.5, halign: "center" } }]], footStyles: { font: "times", fontSize: 9.5, fillColor: [20, 30, 48], textColor: [255, 255, 255], lineColor: [20, 30, 48], lineWidth: 0.3 }, showFoot: "lastPage", margin: { left: 14, right: 14 }, didDrawPage: (data) => { if (data.pageNumber > 1) pdfHeader(doc, { schoolName, title: "Full Academic Transcript (cont.)", subtitle: `${transcript.studentName} — ${transcript.sessionName}`, pageWidth }); } });
        currentY = doc.lastAutoTable.finalY + 8;
        if (idx < (transcript.terms.length - 1) && currentY > 240) {
            doc.addPage();
            currentY = pdfHeader(doc, { schoolName, title: "Full Academic Transcript (cont.)", subtitle: `${transcript.studentName} — ${transcript.sessionName}`, pageWidth });
        }
    });
    doc.save(`Transcript_${transcript.studentName}_${transcript.sessionName}.pdf`.replace(/\s+/g, "_"));
}

// ─────────────────────────────────────────────
// SIDEBAR NAVIGATION — desktop + mobile drawer
// ─────────────────────────────────────────────
function Sidebar({ role, currentPage, setPage, schoolName, onLogout }) {
    const [collapsed, setCollapsed] = useState(false);
    const { drawerOpen, closeDrawer } = useMobileNav();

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
            { id: "report-cards", label: "Report Cards", icon: "🗂" },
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

    const NavContent = ({ isMobile = false }) => (
        <>
            {/* Logo */}
            <div style={{
                padding: isMobile ? "20px 20px 16px" : (collapsed ? "22px 0 18px" : "22px 20px 18px"),
                borderBottom: "1px solid var(--border)",
                display: "flex", alignItems: "center",
                justifyContent: (!isMobile && collapsed) ? "center" : "space-between",
                gap: 8, flexShrink: 0,
            }}>
                {(isMobile || !collapsed) && (
                    <div style={{ minWidth: 0 }}>
                        <div style={{ fontFamily: "var(--font-head)", fontWeight: 800, fontSize: 20, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
                            <span style={{ color: "var(--accent)" }}>{APP_NAME_1}</span>{APP_NAME_2}
                        </div>
                        {schoolName && <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{schoolName}</div>}
                    </div>
                )}
                {!isMobile && (
                    <button onClick={() => setCollapsed(c => !c)} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        style={{ flexShrink: 0, width: 26, height: 26, borderRadius: "var(--radius)", border: "1px solid var(--border)", background: "var(--bg-3)", color: "var(--text-2)", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                        onMouseEnter={e => { e.currentTarget.style.background = "var(--accent-dim)"; e.currentTarget.style.color = "var(--accent)"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "var(--bg-3)"; e.currentTarget.style.color = "var(--text-2)"; }}
                    >{collapsed ? "›" : "‹"}</button>
                )}
                {isMobile && (
                    <button onClick={closeDrawer} style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--bg-3)", border: "none", color: "var(--text-2)", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
                )}
            </div>

            {/* Role badge */}
            {(isMobile || !collapsed) && (
                <div style={{ padding: "12px 20px", flexShrink: 0 }}>
                    <Badge color={role === "SYSTEM_ADMIN" ? "purple" : role === "SCHOOL_ADMIN" ? "blue" : role === "TEACHER" ? "green" : "warn"}>
                        {role?.replace("_", " ")}
                    </Badge>
                </div>
            )}

            {/* Nav items */}
            <nav style={{
                flex: 1,
                padding: (!isMobile && collapsed) ? "8px 6px" : "8px 12px",
                display: "flex", flexDirection: "column", gap: 2,
                overflowY: "auto", overflowX: "hidden",
            }}>
                {items.map(item => {
                    const active = currentPage === item.id;
                    return (
                        <button key={item.id} onClick={() => { setPage(item.id); if (isMobile) closeDrawer(); }} title={(!isMobile && collapsed) ? item.label : undefined}
                            style={{
                                display: "flex", alignItems: "center",
                                justifyContent: (!isMobile && collapsed) ? "center" : "flex-start",
                                gap: (!isMobile && collapsed) ? 0 : 12,
                                padding: (!isMobile && collapsed) ? "10px 0" : "10px 12px",
                                borderRadius: "var(--radius)", border: "none", width: "100%", textAlign: "left",
                                background: active ? "var(--accent-dim)" : "transparent",
                                color: active ? "var(--accent)" : "var(--text-2)",
                                fontSize: 13, fontWeight: active ? 600 : 400, cursor: "pointer",
                                transition: "all .15s", whiteSpace: "nowrap", overflow: "hidden",
                                fontFamily: "var(--font-body)", flexShrink: 0,
                                minHeight: 44,
                            }}
                            onMouseEnter={e => { if (!active) e.currentTarget.style.background = "var(--bg-2)"; }}
                            onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
                        >
                            <span style={{ fontSize: 17, width: 22, textAlign: "center", flexShrink: 0 }}>{item.icon}</span>
                            {(isMobile || !collapsed) && (
                                <>
                                    <span style={{ flex: 1 }}>{item.label}</span>
                                    {active && <div style={{ width: 4, height: 4, borderRadius: "50%", background: "var(--accent)", flexShrink: 0 }} />}
                                </>
                            )}
                        </button>
                    );
                })}
            </nav>

            {/* Sign out */}
            <div style={{ padding: (!isMobile && collapsed) ? "12px 6px" : "16px", borderTop: "1px solid var(--border)", flexShrink: 0 }}>
                <button onClick={() => { onLogout(); if (isMobile) closeDrawer(); }} title={(!isMobile && collapsed) ? "Sign out" : undefined}
                    style={{
                        display: "flex", alignItems: "center",
                        justifyContent: (!isMobile && collapsed) ? "center" : "flex-start",
                        gap: (!isMobile && collapsed) ? 0 : 10, width: "100%",
                        padding: (!isMobile && collapsed) ? "10px 0" : "10px 12px",
                        borderRadius: "var(--radius)", border: "none", background: "transparent",
                        color: "var(--text-3)", fontSize: 13, cursor: "pointer", transition: "all .15s",
                        whiteSpace: "nowrap", overflow: "hidden", fontFamily: "var(--font-body)", minHeight: 44,
                    }}
                    onMouseEnter={e => { e.currentTarget.style.color = "var(--danger)"; e.currentTarget.style.background = "var(--danger-dim)"; }}
                    onMouseLeave={e => { e.currentTarget.style.color = "var(--text-3)"; e.currentTarget.style.background = "transparent"; }}
                >
                    <span style={{ fontSize: 17, width: 22, textAlign: "center", flexShrink: 0 }}>⎋</span>
                    {(isMobile || !collapsed) && <span>Sign out</span>}
                </button>
            </div>
        </>
    );

    const w = collapsed ? 60 : "var(--sidebar-w)";

    return (
        <>
            <style>{`
            main { margin-left: ${collapsed ? "60px" : "var(--sidebar-w)"} !important; }
            @media (max-width: 767px) { main { margin-left: 0 !important; } }
        `}</style>

            {/* Desktop sidebar */}
            <div className="desktop-sidebar" style={{
                width: w, minWidth: w, height: "100vh", background: "var(--bg-1)",
                borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column",
                position: "fixed", left: 0, top: 0, zIndex: 100,
                transition: "width .22s cubic-bezier(.4,0,.2,1)", overflow: "hidden",
                animation: "slideIn .3s ease",
            }}>
                <NavContent />
            </div>

            {/* Mobile drawer */}
            {drawerOpen && createPortal(
                <>
                    <div className="mobile-drawer-overlay" onClick={closeDrawer} />
                    <div className="mobile-drawer">
                        <NavContent isMobile />
                    </div>
                </>,
                document.body
            )}
        </>
    );
}

// ─────────────────────────────────────────────
// MOBILE TOPBAR
// ─────────────────────────────────────────────
function MobileTopbar({ currentPage, role }) {
    const { openDrawer } = useMobileNav();

    const pageTitles = {
        dashboard: "Dashboard", sessions: "Sessions", classes: "Classes",
        subjects: "Subjects", teachers: "Teachers", students: "Students",
        examinations: "Examinations", timetables: "Timetables", config: "Score Config",
        settings: "Settings", schools: "Schools", "my-classes": "My Classes",
        "my-subjects": "My Subjects", results: "Enter Results",
        "report-card": "Report Card", transcript: "Transcript",
    };

    return (
        <div className="mobile-topbar">
            <button onClick={openDrawer} style={{
                width: 40, height: 40, borderRadius: "var(--radius)", background: "var(--bg-2)",
                border: "1px solid var(--border)", color: "var(--text)", fontSize: 18,
                display: "flex", alignItems: "center", justifyContent: "center",
            }}>☰</button>
            <div style={{ fontFamily: "var(--font-head)", fontWeight: 700, fontSize: 16 }}>
                {pageTitles[currentPage] || currentPage}
            </div>
            <div style={{ width: 40 }} /> {/* spacer */}
        </div>
    );
}

// ─────────────────────────────────────────────
// LOGIN PAGE
// ─────────────────────────────────────────────
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

function LoginPage({ onRegister }) {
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
            if (remaining <= 0) { setLockedUntil(null); setLockCountdown(0); setFailCount(0); clearInterval(tick); }
            else setLockCountdown(remaining);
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
                setLockedUntil(Date.now() + LOCKOUT_SECONDS * 1000);
                setErrors({ password: `Too many failed attempts. Try again in ${LOCKOUT_SECONDS}s.` });
                toast.error("Account temporarily locked.");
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
            toast.info("If an account exists for that email, a reset link has been sent.");
            setShowForgot(false); setForgotEmail(""); setShowReset(true);
        } catch (e) { toast.error(e.message); }
        setForgotLoading(false);
    };

    const handleResetPassword = async () => {
        if (!resetForm.token || resetForm.newPassword.length < 8) return;
        setResetLoading(true);
        try {
            await api.resetPassword(resetForm);
            toast.success("Password reset successfully. Please sign in.");
            setShowReset(false); setResetForm({ token: "", newPassword: "" });
        } catch (e) { toast.error(e.message); }
        setResetLoading(false);
    };

    return (
        <div style={{
            minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
            background: "var(--bg)",
            backgroundImage: "radial-gradient(ellipse at 20% 50%, rgba(79,142,247,0.06) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(167,139,250,0.05) 0%, transparent 50%)",
            padding: "16px",
        }}>
            <div className="fade-up" style={{ width: "100%", maxWidth: 400 }}>
                <div style={{ textAlign: "center", marginBottom: 36 }}>
                    <div style={{ fontFamily: "var(--font-head)", fontWeight: 800, fontSize: 32, letterSpacing: "-0.03em", marginBottom: 8 }}>
                        <span style={{ color: "var(--accent)" }}>{APP_NAME_1}</span>{APP_NAME_2}
                    </div>
                    <p style={{ color: "var(--text-3)", fontSize: 14 }}>School management platform</p>
                </div>

                <Card style={{ padding: "28px 24px" }}>
                    <h2 style={{ fontSize: 18, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 22 }}>Sign in to your account</h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        <Input label="Email address" type="email" placeholder="you@school.edu" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} error={errors.email} icon="✉" />
                        <Input label="Password" type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} onKeyDown={e => e.key === "Enter" && handleLogin()} error={errors.password} icon="🔒" />
                    </div>
                    <Btn onClick={handleLogin} loading={loading} disabled={!!isLocked} style={{ width: "100%", marginTop: 22, height: 46 }} size="lg">
                        {isLocked ? `Locked — wait ${lockCountdown}s` : "Sign In"}
                    </Btn>
                    <button onClick={() => setShowForgot(true)} style={{ background: "none", border: "none", color: "var(--accent)", fontSize: 13, cursor: "pointer", marginTop: 14, width: "100%", textAlign: "center", fontFamily: "var(--font-body)", padding: "8px" }}>
                        Forgot your password?
                    </button>
                    <p style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "var(--text-3)" }}>
                        New school?{" "}
                        <a href="?view=register"
                            style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}>
                            Register here
                        </a>
                    </p>
                </Card>
            </div>

            <Modal open={showForgot} onClose={() => setShowForgot(false)} title="Reset Password">
                <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 16 }}>Enter your account email. If it exists, you'll receive a reset link.</p>
                <Input label="Email address" type="email" icon="✉" placeholder="you@school.edu" value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && handleForgotPassword()} />
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowForgot(false)}>Cancel</Btn>
                    <Btn loading={forgotLoading} disabled={!forgotEmail} onClick={handleForgotPassword}>Send Reset Link</Btn>
                </div>
            </Modal>

            <Modal open={showReset} onClose={() => setShowReset(false)} title="Enter New Password">
                <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 16 }}>Paste the token from your reset email and choose a new password.</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Input label="Reset token" placeholder="Paste token from email" value={resetForm.token} onChange={e => setResetForm(f => ({ ...f, token: e.target.value }))} />
                    <Input label="New password" type="password" placeholder="Min. 8 characters" value={resetForm.newPassword} onChange={e => setResetForm(f => ({ ...f, newPassword: e.target.value }))} onKeyDown={e => e.key === "Enter" && handleResetPassword()} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowReset(false)}>Cancel</Btn>
                    <Btn loading={resetLoading} disabled={!resetForm.token || resetForm.newPassword.length < 8} onClick={handleResetPassword}>Reset Password</Btn>
                </div>
            </Modal>
        </div>
    );
}

// ─────────────────────────────────────────────
// ROOT
// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
// SELF-REGISTRATION WIZARD
// ─────────────────────────────────────────────
function RegisterPage() {
    const toast = useToast();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [slugStatus, setSlugStatus] = useState(null); // null | "checking" | "available" | "taken"
    const slugTimer = useRef(null);
    const [done, setDone] = useState(false);

    const [form, setForm] = useState({
        schoolName: "", schoolSlug: "", schoolEmail: "", schoolPhone: "", schoolAddress: "",
        adminFirstName: "", adminLastName: "", adminEmail: "", adminPassword: "", adminPasswordConfirm: "",
    });
    const [errors, setErrors] = useState({});

    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

    // Auto-generate slug from school name
    const onSchoolNameChange = (v) => {
        const slug = v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        set("schoolName", v);
        set("schoolSlug", slug);
        triggerSlugCheck(slug);
    };

    const onSlugChange = (v) => {
        const slug = v.toLowerCase().replace(/[^a-z0-9-]/g, "");
        set("schoolSlug", slug);
        triggerSlugCheck(slug);
    };

    const triggerSlugCheck = (slug) => {
        clearTimeout(slugTimer.current);
        if (!slug || slug.length < 3) { setSlugStatus(null); return; }
        setSlugStatus("checking");
        slugTimer.current = setTimeout(async () => {
            try {
                const res = await api.checkSlug(slug);
                setSlugStatus(res.data?.available ? "available" : "taken");
            } catch { setSlugStatus(null); }
        }, 400);
    };

    const validateStep1 = () => {
        const e = {};
        if (!form.schoolName.trim()) e.schoolName = "School name is required";
        if (!form.schoolSlug.trim()) e.schoolSlug = "Slug is required";
        else if (form.schoolSlug.length < 3) e.schoolSlug = "Slug must be at least 3 characters";
        if (slugStatus === "taken") e.schoolSlug = "This slug is already taken";
        if (slugStatus === "checking") e.schoolSlug = "Still checking availability…";
        if (!form.schoolEmail.trim()) e.schoolEmail = "School email is required";
        else if (!/\S+@\S+\.\S+/.test(form.schoolEmail)) e.schoolEmail = "Invalid email address";
        return e;
    };

    const validateStep2 = () => {
        const e = {};
        if (!form.adminFirstName.trim()) e.adminFirstName = "First name is required";
        if (!form.adminLastName.trim()) e.adminLastName = "Last name is required";
        if (!form.adminEmail.trim()) e.adminEmail = "Email is required";
        else if (!/\S+@\S+\.\S+/.test(form.adminEmail)) e.adminEmail = "Invalid email address";
        if (!form.adminPassword) e.adminPassword = "Password is required";
        else if (form.adminPassword.length < 8) e.adminPassword = "Must be at least 8 characters";
        if (form.adminPassword !== form.adminPasswordConfirm) e.adminPasswordConfirm = "Passwords do not match";
        return e;
    };

    const goNext = () => {
        const e = step === 1 ? validateStep1() : {};
        if (Object.keys(e).length) { setErrors(e); return; }
        setErrors({});
        setStep(s => s + 1);
    };

    const handleSubmit = async () => {
        const e = validateStep2();
        if (Object.keys(e).length) { setErrors(e); return; }
        setErrors({});
        setLoading(true);
        try {
            await api.selfRegister({
                schoolName: form.schoolName.trim(),
                schoolSlug: form.schoolSlug.trim(),
                schoolEmail: form.schoolEmail.trim(),
                schoolPhone: form.schoolPhone.trim(),
                schoolAddress: form.schoolAddress.trim(),
                adminFirstName: form.adminFirstName.trim(),
                adminLastName: form.adminLastName.trim(),
                adminEmail: form.adminEmail.trim(),
                adminPassword: form.adminPassword,
            });
            setDone(true);
            setStep(3);
        } catch (err) {
            toast.error(err.message || "Registration failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const slugBadge = slugStatus === "available"
        ? <span style={{ fontSize: 11, color: "var(--success, #4ade80)", marginLeft: 6 }}>✓ Available</span>
        : slugStatus === "taken"
            ? <span style={{ fontSize: 11, color: "var(--danger, #f87171)", marginLeft: 6 }}>✗ Taken</span>
            : slugStatus === "checking"
                ? <span style={{ fontSize: 11, color: "var(--text-3)", marginLeft: 6 }}>checking…</span>
                : null;

    const stepLabels = ["School Details", "Admin Account", "Done"];

    return (
        <div style={{
            minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
            background: "var(--bg)",
            backgroundImage: "radial-gradient(ellipse at 20% 50%, rgba(79,142,247,0.06) 0%, transparent 60%)",
        }}>
            <div className="fade-up" style={{ width: "100%", maxWidth: 480, padding: 20 }}>

                {/* Logo */}
                <div style={{ textAlign: "center", marginBottom: 32 }}>
                    <div style={{ fontFamily: "var(--font-head)", fontWeight: 800, fontSize: 32, letterSpacing: "-0.05em", marginBottom: 6 }}>
                        <span style={{ color: "var(--accent)" }}>Beta</span>School
                    </div>
                    <p style={{ color: "var(--text-3)", fontSize: 13 }}>Register your school</p>
                </div>

                {/* Step indicator */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0, marginBottom: 28 }}>
                    {stepLabels.map((label, i) => {
                        const n = i + 1;
                        const active = step === n;
                        const done_ = step > n;
                        return (
                            <div key={n} style={{ display: "flex", alignItems: "center" }}>
                                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                                    <div style={{
                                        width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center",
                                        justifyContent: "center", fontSize: 12, fontWeight: 700, transition: "all .2s",
                                        background: done_ ? "var(--accent)" : active ? "var(--accent)" : "var(--bg-2)",
                                        color: (done_ || active) ? "#fff" : "var(--text-3)",
                                        border: active ? "2px solid var(--accent)" : "2px solid transparent",
                                    }}>{done_ ? "✓" : n}</div>
                                    <span style={{ fontSize: 10, color: active ? "var(--accent)" : "var(--text-3)", fontWeight: active ? 600 : 400 }}>{label}</span>
                                </div>
                                {i < stepLabels.length - 1 && (
                                    <div style={{ width: 60, height: 2, background: step > n ? "var(--accent)" : "var(--bg-2)", margin: "0 6px", marginBottom: 18, transition: "background .3s" }} />
                                )}
                            </div>
                        );
                    })}
                </div>

                <Card style={{ padding: 32 }}>

                    {/* ── Step 1: School Details ── */}
                    {step === 1 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <h2 style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 4, letterSpacing: "-0.03em" }}>
                                School details
                            </h2>
                            <Input label="School name" placeholder="Greenfield Academy"
                                value={form.schoolName} onChange={e => onSchoolNameChange(e.target.value)}
                                error={errors.schoolName} icon="🏫" />
                            <div>
                                <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 6, display: "flex", alignItems: "center" }}>
                                    URL slug{slugBadge}
                                </div>
                                <input
                                    value={form.schoolSlug}
                                    onChange={e => onSlugChange(e.target.value)}
                                    placeholder="greenfield-academy"
                                    style={{
                                        width: "100%", background: "var(--bg-2)", border: `1px solid ${errors.schoolSlug ? "var(--danger, #f87171)" : "var(--border)"}`,
                                        borderRadius: "var(--radius)", padding: "10px 14px", fontSize: 14, color: "var(--text)",
                                        outline: "none", fontFamily: "var(--font-mono, monospace)",
                                    }}
                                />
                                {errors.schoolSlug && <div style={{ fontSize: 11, color: "var(--danger, #f87171)", marginTop: 4 }}>{errors.schoolSlug}</div>}
                                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
                                    Unique identifier for your school — cannot be changed later
                                </div>
                            </div>
                            <Input label="School email" type="email" placeholder="info@greenfieldacademy.edu"
                                value={form.schoolEmail} onChange={e => set("schoolEmail", e.target.value)}
                                error={errors.schoolEmail} icon="✉" />
                            <Input label="Phone (optional)" placeholder="+234 800 000 0000"
                                value={form.schoolPhone} onChange={e => set("schoolPhone", e.target.value)} icon="📞" />
                            <Input label="Address (optional)" placeholder="12 School Road, Lagos"
                                value={form.schoolAddress} onChange={e => set("schoolAddress", e.target.value)} icon="📍" />
                            <Btn onClick={goNext} style={{ width: "100%", height: 44, marginTop: 8 }} size="lg">
                                Continue →
                            </Btn>
                            <p style={{ textAlign: "center", fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>
                                Already registered?{" "}
                                <a href="?view=login" style={{ color: "var(--accent)", textDecoration: "none" }}>Sign in</a>
                            </p>
                        </div>
                    )}

                    {/* ── Step 2: Admin Account ── */}
                    {step === 2 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <h2 style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 4, letterSpacing: "-0.03em" }}>
                                Admin account
                            </h2>
                            <p style={{ fontSize: 13, color: "var(--text-3)", marginTop: -8, marginBottom: 4 }}>
                                This will be the primary administrator account for <strong style={{ color: "var(--text-2)" }}>{form.schoolName}</strong>.
                            </p>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                                <Input label="First name" placeholder="Chukwuemeka"
                                    value={form.adminFirstName} onChange={e => set("adminFirstName", e.target.value)}
                                    error={errors.adminFirstName} />
                                <Input label="Last name" placeholder="Okonkwo"
                                    value={form.adminLastName} onChange={e => set("adminLastName", e.target.value)}
                                    error={errors.adminLastName} />
                            </div>
                            <Input label="Admin email" type="email" placeholder="admin@greenfieldacademy.edu"
                                value={form.adminEmail} onChange={e => set("adminEmail", e.target.value)}
                                error={errors.adminEmail} icon="✉" />
                            <Input label="Password" type="password" placeholder="Minimum 8 characters"
                                value={form.adminPassword} onChange={e => set("adminPassword", e.target.value)}
                                error={errors.adminPassword} icon="🔒" />
                            <Input label="Confirm password" type="password" placeholder="Repeat password"
                                value={form.adminPasswordConfirm} onChange={e => set("adminPasswordConfirm", e.target.value)}
                                error={errors.adminPasswordConfirm} icon="🔒"
                                onKeyDown={e => e.key === "Enter" && handleSubmit()} />
                            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                                <Btn variant="ghost" onClick={() => setStep(1)} style={{ flex: 1, height: 44 }}>← Back</Btn>
                                <Btn onClick={handleSubmit} loading={loading} style={{ flex: 2, height: 44 }} size="lg">
                                    Create School
                                </Btn>
                            </div>
                        </div>
                    )}

                    {/* ── Step 3: Success ── */}
                    {step === 3 && done && (
                        <div style={{ textAlign: "center", padding: "8px 0 16px" }}>
                            <div style={{ fontSize: 52, marginBottom: 16 }}>🎉</div>
                            <h2 style={{ fontSize: 20, fontWeight: 700, fontFamily: "var(--font-head)", letterSpacing: "-0.03em", marginBottom: 10 }}>
                                {form.schoolName} is live!
                            </h2>
                            <p style={{ fontSize: 14, color: "var(--text-3)", lineHeight: 1.7, marginBottom: 24 }}>
                                Your school has been registered. A welcome email has been sent to{" "}
                                <strong style={{ color: "var(--text-2)" }}>{form.adminEmail}</strong> with your login details.
                            </p>
                            <Btn onClick={() => window.location.href = "/"} style={{ width: "100%", height: 44 }} size="lg">
                                Go to login
                            </Btn>
                        </div>
                    )}

                </Card>
            </div>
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
            <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 28 }}>
                <StatCard label="Total Schools" value={loading ? "—" : schools.length} icon="🏫" color="blue" />
                <StatCard label="Active Schools" value={loading ? "—" : active} icon="✅" color="green" />
                <StatCard label="Suspended" value={loading ? "—" : suspended} icon="⏸" color="warn" />
                <StatCard label="Deactivated" value={loading ? "—" : schools.filter(s => s.status === "DEACTIVATED").length} icon="🚫" color="purple" />
            </div>
            <Card>
                <h3 style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>Recent Schools</h3>
                <Table loading={loading} columns={[
                    { label: "School Name", key: "name" },
                    { label: "Slug", key: "slug" },
                    { label: "Email", key: "email" },
                    { label: "Status", render: r => <Badge color={r.status === "ACTIVE" ? "green" : r.status === "SUSPENDED" ? "warn" : "red"}>{r.status}</Badge> },
                    { label: "Created", render: r => r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—" },
                ]} data={schools.slice(0, 10)} />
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
        try { await api.suspendSchool(suspendTarget.id, suspendReason.trim()); toast.success("School suspended"); setSuspendTarget(null); load(); }
        catch (e) { toast.error(e.message); }
        setSuspending(false);
    };

    const handleReactivate = async (school) => {
        try { await api.reactivateSchool(school.id); toast.success("School reactivated"); load(); }
        catch (e) { toast.error(e.message); }
    };

    const handleDeactivateConfirm = async () => {
        if (!deactivateReason.trim()) return;
        setDeactivating(true);
        try { await api.deactivateSchool(deactivateTarget.id, deactivateReason.trim()); toast.success("School permanently deactivated"); setDeactivateTarget(null); load(); }
        catch (e) { toast.error(e.message); }
        setDeactivating(false);
    };

    const handleViewSchool = async (id) => {
        setViewLoading(true);
        setViewSchool({ id });
        try { const r = await api.getSchool(id); setViewSchool(r.data); }
        catch (e) { toast.error(e.message); setViewSchool(null); }
        setViewLoading(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Schools" subtitle={`${total} schools registered`}
                action={<Btn onClick={() => setShowCreate(true)} icon="+" size="sm">Register School</Btn>} />
            <Card>
                <Table loading={loading} columns={[
                    { label: "Name", render: r => <span style={{ fontWeight: 600 }}>{r.name}</span> },
                    { label: "Slug", key: "slug" },
                    { label: "Email", key: "email" },
                    { label: "Status", render: r => <Badge color={r.status === "ACTIVE" ? "green" : r.status === "SUSPENDED" ? "warn" : "red"}>{r.status}</Badge> },
                    { label: "Created", render: r => r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—" },
                    {
                        label: "Actions", render: r => (
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                <Btn size="sm" variant="ghost" onClick={() => handleViewSchool(r.id)}>View</Btn>
                                {r.status === "ACTIVE" && <Btn size="sm" variant="warn" onClick={() => { setSuspendTarget(r); setSuspendReason(""); }}>Suspend</Btn>}
                                {r.status === "SUSPENDED" && <Btn size="sm" variant="success" onClick={() => handleReactivate(r)}>Reactivate</Btn>}
                                {r.status !== "DEACTIVATED" && <Btn size="sm" variant="danger" onClick={() => { setDeactivateTarget(r); setDeactivateReason(""); }}>Deactivate</Btn>}
                            </div>
                        )
                    },
                ]} data={schools} emptyMsg="No schools registered yet" />
                {total > 20 && (
                    <div className="pagination" style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
                        <Btn variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</Btn>
                        <Btn variant="ghost" size="sm" disabled={(page + 1) * 20 >= total} onClick={() => setPage(p => p + 1)}>Next →</Btn>
                    </div>
                )}
            </Card>

            <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Register New School" width={560}>
                <div className="form-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                    <Input label="School Name" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} placeholder="Greenfield Academy" />
                    <Input label="Slug" value={createForm.slug} onChange={e => setCreateForm(f => ({ ...f, slug: e.target.value }))} placeholder="greenfield" />
                    <Input label="School Email" type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} placeholder="contact@school.edu" />
                    <Input label="Phone" value={createForm.phone} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} placeholder="+234 800 000 0000" />
                    <div style={{ gridColumn: "1/-1" }}>
                        <Input label="Address" value={createForm.address} onChange={e => setCreateForm(f => ({ ...f, address: e.target.value }))} placeholder="12 School Road, Lagos" />
                    </div>
                    <div style={{ gridColumn: "1/-1", paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                        <div style={{ fontSize: 12, color: "var(--text-2)", fontWeight: 600, marginBottom: 12, letterSpacing: "0.03em" }}>ADMIN ACCOUNT</div>
                        <div className="form-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                            <Input label="Admin Surname" value={createForm.adminSurname} onChange={e => setCreateForm(f => ({ ...f, adminSurname: e.target.value }))} />
                            <Input label="Admin Other Names" value={createForm.adminOtherNames} onChange={e => setCreateForm(f => ({ ...f, adminOtherNames: e.target.value }))} />
                            <Input label="Admin Email" type="email" value={createForm.adminEmail} onChange={e => setCreateForm(f => ({ ...f, adminEmail: e.target.value }))} />
                            <Input label="Admin Password" type="password" value={createForm.adminPassword} onChange={e => setCreateForm(f => ({ ...f, adminPassword: e.target.value }))} />
                        </div>
                    </div>
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24, flexWrap: "wrap" }}>
                    <Btn variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Btn>
                    <Btn loading={creating} onClick={handleCreate}>Register School</Btn>
                </div>
            </Modal>

            <Modal open={!!suspendTarget} onClose={() => setSuspendTarget(null)} title={`Suspend: ${suspendTarget?.name || ""}`}>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ padding: "12px 14px", background: "var(--warn-dim)", border: "1px solid rgba(245,158,11,.3)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--warn)" }}>
                        ⚠ This will immediately prevent all users of <strong>{suspendTarget?.name}</strong> from logging in.
                    </div>
                    <Input label="Reason for suspension" placeholder="e.g. Unpaid subscription…" value={suspendReason} onChange={e => setSuspendReason(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSuspendConfirm()} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setSuspendTarget(null)}>Cancel</Btn>
                    <Btn variant="warn" loading={suspending} disabled={!suspendReason.trim()} onClick={handleSuspendConfirm}>Suspend School</Btn>
                </div>
            </Modal>

            <Modal open={!!deactivateTarget} onClose={() => setDeactivateTarget(null)} title={`Deactivate: ${deactivateTarget?.name || ""}`}>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={{ padding: "12px 14px", background: "var(--danger-dim)", border: "1px solid rgba(244,63,94,.3)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--danger)" }}>
                        🚫 <strong>This action is irreversible.</strong>
                    </div>
                    <Input label="Reason for permanent deactivation" placeholder="e.g. School closed down…" value={deactivateReason} onChange={e => setDeactivateReason(e.target.value)} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setDeactivateTarget(null)}>Cancel</Btn>
                    <Btn variant="danger" loading={deactivating} disabled={!deactivateReason.trim()} onClick={handleDeactivateConfirm}>Permanently Deactivate</Btn>
                </div>
            </Modal>

            <Modal open={!!viewSchool} onClose={() => setViewSchool(null)} title={viewSchool?.name || "School Details"} width={500}>
                {viewLoading ? <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Spinner size={28} /></div> : viewSchool && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                        {[
                            ["Status", <Badge color={viewSchool.status === "ACTIVE" ? "green" : viewSchool.status === "SUSPENDED" ? "warn" : "red"}>{viewSchool.status}</Badge>],
                            ["Slug", viewSchool.slug || "—"], ["Email", viewSchool.email || "—"], ["Phone", viewSchool.phone || "—"],
                            ["Address", viewSchool.address || "—"], ["Total Users", viewSchool.totalUsers ?? "—"],
                            ["Created", viewSchool.createdAt ? new Date(viewSchool.createdAt).toLocaleDateString() : "—"],
                        ].map(([label, value], i) => (
                            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid var(--border)", flexWrap: "wrap", gap: 8 }}>
                                <span style={{ fontSize: 13, color: "var(--text-2)" }}>{label}</span>
                                <span style={{ fontSize: 13, fontWeight: 500 }}>{value}</span>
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
            setBands(cfg.gradingBands?.length ? cfg.gradingBands.map(b => ({ grade: b.grade, minScore: b.minScore, maxScore: b.maxScore })) : [
                { grade: "A", minScore: 75, maxScore: 100 }, { grade: "B", minScore: 65, maxScore: 74 },
                { grade: "C", minScore: 55, maxScore: 64 }, { grade: "D", minScore: 45, maxScore: 54 }, { grade: "F", minScore: 0, maxScore: 44 },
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
        if (ratioForm.caWeight + ratioForm.examWeight !== 100) { toast.warn("Weights must equal 100"); return; }
        setSavingRatio(true);
        try { await api.setScoreRatio(ratioForm); toast.success("Score ratio updated"); load(); }
        catch (e) { toast.error(e.message); }
        setSavingRatio(false);
    };

    const handleTogglePosition = async (val) => {
        setSavingDisplay(true);
        try { await api.setReportCardDisplay({ showStudentPosition: val }); toast.success(`Report card updated`); load(); }
        catch (e) { toast.error(e.message); }
        setSavingDisplay(false);
    };

    const updateBand = (i, field, value) => setBands(prev => prev.map((b, idx) => idx === i ? { ...b, [field]: field === "grade" ? value : parseInt(value, 10) || 0 } : b));
    const addBand = () => setBands(prev => [...prev, { grade: "", minScore: 0, maxScore: 0 }]);
    const removeBand = (i) => setBands(prev => prev.filter((_, idx) => idx !== i));

    const gradingErrors = (() => {
        const errs = [];
        const sorted = [...bands].sort((a, b) => a.minScore - b.minScore);
        const grades = bands.map(b => b.grade.toUpperCase());
        if (new Set(grades).size !== grades.length) errs.push("Grade labels must be unique.");
        for (let i = 0; i < bands.length; i++) {
            if (!bands[i].grade.trim()) errs.push(`Band ${i + 1}: grade label is required.`);
            if (bands[i].minScore > bands[i].maxScore) errs.push(`Band ${i + 1}: minScore must be ≤ maxScore.`);
        }
        if (sorted.length > 0) {
            if (sorted[0].minScore !== 0) errs.push("Bands must start from 0.");
            if (sorted[sorted.length - 1].maxScore !== 100) errs.push("Bands must reach 100.");
            for (let i = 1; i < sorted.length; i++) {
                if (sorted[i].minScore !== sorted[i - 1].maxScore + 1) errs.push(`Gap or overlap between bands.`);
            }
        }
        return errs;
    })();

    const handleSaveGrading = async () => {
        if (gradingErrors.length > 0) { toast.warn("Fix grading scale errors before saving"); return; }
        setSavingGrading(true);
        try { await api.setGradingScale({ bands }); toast.success("Grading scale updated"); load(); }
        catch (e) { toast.error(e.message); }
        setSavingGrading(false);
    };

    if (loading) return <div style={{ display: "flex", justifyContent: "center", padding: 60 }}><Spinner size={32} /></div>;

    const showPosition = config?.showStudentPosition ?? true;

    return (
        <div className="fade-up">
            <SectionHeader title="Score Configuration" subtitle="Set CA/exam ratio and grading scale" />

            <div className="grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 20 }}>
                <Card style={{ background: "var(--accent-dim)", border: "1px solid rgba(79,142,247,.25)" }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent)", letterSpacing: "0.05em", marginBottom: 12 }}>CURRENT RATIO</div>
                    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                        <div style={{ textAlign: "center" }}>
                            <div style={{ fontSize: 32, fontWeight: 800, fontFamily: "var(--font-head)", color: "var(--accent)" }}>{config?.caWeight ?? 40}</div>
                            <div style={{ fontSize: 11, color: "var(--text-2)" }}>CA / Test</div>
                        </div>
                        <div style={{ fontSize: 20, color: "var(--text-3)" }}>:</div>
                        <div style={{ textAlign: "center" }}>
                            <div style={{ fontSize: 32, fontWeight: 800, fontFamily: "var(--font-head)", color: "var(--accent)" }}>{config?.examWeight ?? 60}</div>
                            <div style={{ fontSize: 11, color: "var(--text-2)" }}>Exam</div>
                        </div>
                    </div>
                </Card>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 14 }}>Update Score Ratio</h3>
                    <div className="grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                        <Input label="CA Weight" type="number" min="0" max="100" value={ratioForm.caWeight} onChange={e => handleCaWeightChange(e.target.value)} />
                        <Input label="Exam Weight" type="number" min="0" max="100" value={ratioForm.examWeight} disabled style={{ opacity: 0.6 }} />
                    </div>
                    <Btn loading={savingRatio} onClick={handleSaveRatio} disabled={ratioForm.caWeight + ratioForm.examWeight !== 100}>Save Ratio</Btn>
                </Card>
            </div>

            <Card style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 14 }}>Report Card Display Mode</h3>
                <div className="grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {[
                        { val: true, label: "Show Class Position", desc: "Displays student's rank within the class.", preview: "Position: #3 | Average: 74.2%" },
                        { val: false, label: "Show Term Grade", desc: "Hides rank — shows overall term grade.", preview: "Average: 74.2% | Term Grade: B" },
                    ].map(opt => (
                        <button key={String(opt.val)} onClick={() => !savingDisplay && showPosition !== opt.val && handleTogglePosition(opt.val)}
                            style={{ padding: "14px 14px", borderRadius: "var(--radius)", cursor: savingDisplay ? "not-allowed" : "pointer", border: `2px solid ${showPosition === opt.val ? "var(--accent)" : "var(--border)"}`, background: showPosition === opt.val ? "var(--accent-dim)" : "var(--bg-2)", textAlign: "left", transition: "all .15s", fontFamily: "var(--font-body)" }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: showPosition === opt.val ? "var(--accent)" : "var(--text)", marginBottom: 4 }}>{opt.label}</div>
                            <div style={{ fontSize: 11, color: "var(--text-2)", lineHeight: 1.5 }}>{opt.desc}</div>
                        </button>
                    ))}
                </div>
            </Card>

            <Card>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
                    <div>
                        <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)" }}>Grading Scale</h3>
                        <p style={{ fontSize: 12, color: "var(--text-2)", marginTop: 3 }}>Must cover 0–100 with no gaps.</p>
                    </div>
                    <Btn size="sm" variant="ghost" onClick={addBand}>+ Add Band</Btn>
                </div>
                {gradingErrors.length > 0 && (
                    <div style={{ padding: "10px 14px", background: "var(--danger-dim)", border: "1px solid rgba(244,63,94,.3)", borderRadius: "var(--radius)", marginBottom: 14 }}>
                        {gradingErrors.map((e, i) => <div key={i} style={{ fontSize: 12, color: "var(--danger)" }}>⚠ {e}</div>)}
                    </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
                    {bands.map((band, i) => (
                        <div key={i} style={{ display: "grid", gridTemplateColumns: "80px 1fr 1fr auto", gap: 8, alignItems: "center", padding: "10px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                            <Input value={band.grade} onChange={e => updateBand(i, "grade", e.target.value)} placeholder="A" style={{ height: 34, textAlign: "center", fontWeight: 700 }} />
                            <Input type="number" min="0" max="100" value={band.minScore} onChange={e => updateBand(i, "minScore", e.target.value)} style={{ height: 34 }} />
                            <Input type="number" min="0" max="100" value={band.maxScore} onChange={e => updateBand(i, "maxScore", e.target.value)} style={{ height: 34 }} />
                            <Btn size="sm" variant="danger" onClick={() => removeBand(i)} disabled={bands.length <= 1}>✕</Btn>
                        </div>
                    ))}
                </div>
                <Btn loading={savingGrading} onClick={handleSaveGrading} disabled={gradingErrors.length > 0}>Save Grading Scale</Btn>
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
    const [exporting, setExporting] = useState(false);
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

    const handleExport = async () => {
        setExporting(true);
        try {
            const blob = await api.exportFullData();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${user.schoolName ?? "School"}_FullExport_${new Date().toISOString().slice(0, 10)}.zip`.replace(/\s+/g, "_");
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Export downloaded successfully.");
        } catch (e) {
            toast.error(e.message || "Export failed. Please try again.");
        }
        setExporting(false);
    };


    return (
        <div className="fade-up">
            <SectionHeader
                title="Welcome back"
                subtitle={currentSession ? `Active session: ${currentSession.sessionName}` : "No active session"}
                action={
                    <Btn
                        variant="ghost"
                        size="sm"
                        icon={exporting ? null : "⬇"}
                        loading={exporting}
                        disabled={exporting}
                        onClick={handleExport}
                    >
                        {exporting ? "Preparing export…" : "Export All Data"}
                    </Btn>
                } />
            {!currentSession && !loading && (
                <div style={{ background: "var(--warn-dim)", border: "1px solid rgba(245,158,11,.3)", borderRadius: "var(--radius)", padding: "14px 18px", marginBottom: 22, fontSize: 13, color: "var(--warn)" }}>
                    ⚠ No current session. Go to <strong>Sessions</strong> to create one.
                </div>
            )}
            {/* Slow-export notice — only shown while waiting */}
            {exporting && (
                <div style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "14px 18px", marginBottom: 24,
                    background: "var(--accent-dim)",
                    border: "1px solid rgba(79,142,247,0.3)",
                    borderRadius: "var(--radius)",
                    fontSize: 13, color: "var(--accent)",
                }}>
                    <Spinner size={16} color="var(--accent)" />
                    <span>
                        Preparing your full data export — this may take up to 30 seconds. Please keep this tab open.
                    </span>
                </div>
            )}
            <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 28 }}>
                <StatCard label="Total Teachers" value={loading ? "—" : teachers.length} icon="👩‍🏫" color="blue" />
                <StatCard label="Total Students" value={studentCount} icon="🎓" color="green" />
                <StatCard label="Current Session" value={loading ? "—" : currentSession?.sessionName || "None"} icon="📅" color="purple" />
                <StatCard label="Session Status" value={loading ? "—" : currentSession ? "Active" : "Not Set"} icon="🟢" color={currentSession ? "green" : "warn"} />
            </div>
            <div className="grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 14 }}>Recent Teachers</h3>
                    {loading ? <div className="skeleton" style={{ height: 120 }} /> : teachers.length === 0 ? (
                        <EmptyState icon="👩‍🏫" title="No teachers yet" />
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            {teachers.slice(0, 5).map(t => (
                                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                                    <div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: "var(--accent)", flexShrink: 0 }}>
                                        {t.surname[0]}
                                    </div>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.surname}, {t.otherNames}</div>
                                        <div style={{ fontSize: 11, color: "var(--text-3)" }}>{t.email || "No email"}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 14 }}>Quick Actions</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {[
                            { label: "Create New Session", desc: "Set up a new academic year", icon: "📅" },
                            { label: "Register Teacher", desc: "Add a new teacher", icon: "👩‍🏫" },
                            { label: "Enroll Student", desc: "Register a new student", icon: "🎓" },
                            { label: "Create Examination", desc: "Set up an exam", icon: "📝" },
                        ].map((action, i) => (
                            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)", cursor: "pointer", transition: "all .15s", border: "1px solid transparent" }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--border-strong)"; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor = "transparent"; }}>
                                <span style={{ fontSize: 18, flexShrink: 0 }}>{action.icon}</span>
                                <div style={{ minWidth: 0 }}>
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

function ReportCardsPage() {
    const { user } = useAuth();
    const toast = useToast();

    // ── Selectors state ──────────────────────────────────────────────────────
    const [sessions, setSessions] = useState([]);
    const [classSessions, setClassSessions] = useState([]);
    const [terms, setTerms] = useState([]);
    const [selectedSession, setSelectedSession] = useState("");
    const [selectedCS, setSelectedCS] = useState("");
    const [selectedTerm, setSelectedTerm] = useState("");
    const [loadingSelectors, setLoadingSelectors] = useState(true);

    // ── Active job state ─────────────────────────────────────────────────────
    const [activeJob, setActiveJob] = useState(null);   // { jobId, status, progress_pct, result_summary }
    const [creating, setCreating] = useState(false);

    const [csMap, setCsMap] = useState({});   // classSessionId → className
    const [termMap, setTermMap] = useState({}); // termId → termNumber

    const pollRef = useRef(null);

    // ── Recent completed jobs ────────────────────────────────────────────────
    const [recentJobs, setRecentJobs] = useState([]);
    const [loadingRecent, setLoadingRecent] = useState(true);

    // ── Load selectors on mount ──────────────────────────────────────────────
    useEffect(() => {
        const load = async () => {
            try {
                const sessRes = await api.getSessions();
                const allSessions = sessRes.data || [];
                setSessions(allSessions);

                // Fetch all class-sessions across all sessions in parallel
                const csResults = await Promise.all(
                    allSessions.map(s => api.getClassSessions(s.id).catch(() => ({ data: [] })))
                );

                const newCsMap = {};
                const allCSList = [];
                csResults.forEach(r => {
                    (r.data || []).forEach(cs => {
                        newCsMap[String(cs.id)] = cs.className;
                        allCSList.push(cs);
                    });
                });
                setCsMap(newCsMap);

                // Fetch all terms for all class-sessions in parallel
                const termResults = await Promise.all(
                    allCSList.map(cs => api.getTerms(cs.id).catch(() => ({ data: [] })))
                );

                const newTermMap = {};
                termResults.forEach(r => {
                    (r.data || []).forEach(t => {
                        newTermMap[String(t.id)] = t.termNumber;
                    });
                });
                setTermMap(newTermMap);
            } catch {
                toast.error("Failed to load sessions");
            } finally {
                setLoadingSelectors(false);
            }
        };
        load();
    }, []);

    useEffect(() => {
        api.getRecentJobs("BULK_REPORT_CARD", "COMPLETED")
            .then(r => setRecentJobs(r.data || []))
            .catch(() => { })
            .finally(() => setLoadingRecent(false));
    }, []);

    // ── Cascading selectors ──────────────────────────────────────────────────
    const handleSelectSession = async (sessionId) => {
        setSelectedSession(sessionId);
        setSelectedCS("");
        setSelectedTerm("");
        setClassSessions([]);
        setTerms([]);
        if (!sessionId) return;
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(r.data || []);
    };

    const handleSelectCS = async (csId) => {
        setSelectedCS(csId);
        setSelectedTerm("");
        setTerms([]);
        if (!csId) return;
        const r = await api.getTerms(csId).catch(() => ({ data: [] }));
        setTerms(r.data || []);
    };

    // ── Polling ──────────────────────────────────────────────────────────────
    const stopPolling = () => {
        if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    };

    // ── Fix pollJob: handle both r.data and r directly, and camelCase fields ──
    const pollJob = async (jobId) => {
        try {
            const r = await api.getJob(jobId);
            const job = r.data ?? r;

            // Normalize fields from API shape → component shape
            const normalized = {
                ...job,
                progress_pct: job.progressPct ?? job.progress_pct ?? 0,
                result_summary: typeof job.resultSummary === "string"
                    ? JSON.parse(job.resultSummary)
                    : (job.resultSummary ?? job.result_summary ?? {}),
            };

            setActiveJob(normalized);

            if (normalized.status === "COMPLETED" || normalized.status === "FAILED") {
                stopPolling();
                if (normalized.status === "COMPLETED") {
                    const total = (normalized.result_summary?.generated ?? 0) + (normalized.result_summary?.failed ?? 0);
                    toast.success(`All report cards generated — ${total} cards ready.`);
                    api.getRecentJobs("BULK_REPORT_CARD", "COMPLETED")
                        .then(r => setRecentJobs(r.data || []))
                        .catch(() => { });
                } else {
                    toast.error("Job failed. Please try again.");
                }
            }
        } catch (e) {
            stopPolling();
            toast.error("Lost contact with job — " + e.message);
        }
    };

    useEffect(() => () => stopPolling(), []);

    // ── Create job ───────────────────────────────────────────────────────────
    const handleCreate = async () => {
        if (!selectedCS || !selectedTerm) return;
        setCreating(true);
        try {
            const r = await api.createBulkReportCardJob({
                classSessionId: parseInt(selectedCS, 10),
                termId: parseInt(selectedTerm, 10),
            });
            const jobId = r.data?.jobId ?? r.data;
            const initialJob = { jobId, status: "PENDING", progress_pct: 0 };
            setActiveJob(initialJob);
            // Start polling immediately
            pollRef.current = setInterval(() => pollJob(jobId), 3000);
            // Also fire one immediately so UI updates fast
            pollJob(jobId);
        } catch (e) {
            toast.error(e.message);
        }
        setCreating(false);
    };

    const handleDownload = (jobId) => {
        const url = api.getJobDownloadUrl(jobId);
        const a = document.createElement("a");
        a.href = url;
        a.setAttribute("Authorization", `Bearer ${getToken()}`);
        // Use fetch to get the blob so auth header is included
        fetch(url, { headers: { Authorization: `Bearer ${getToken()}` } })
            .then(res => {
                if (!res.ok) throw new Error("Download failed");
                return res.blob();
            })
            .then(blob => {
                const objectUrl = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = objectUrl;
                const cs = classSessions.find(c => String(c.id) === String(selectedCS));
                const term = terms.find(t => String(t.id) === String(selectedTerm));
                link.download = `ReportCards_${cs?.className ?? "Class"}_Term${term?.termNumber ?? ""}.zip`.replace(/\s+/g, "_");
                link.click();
                URL.revokeObjectURL(objectUrl);
            })
            .catch(e => toast.error(e.message));
    };

    // ── Derived helpers ──────────────────────────────────────────────────────
    const isRunning = activeJob && (activeJob.status === "PENDING" || activeJob.status === "RUNNING");
    const isComplete = activeJob?.status === "COMPLETED";
    const isFailed = activeJob?.status === "FAILED";
    const pct = Math.min(100, Math.max(0, activeJob?.progress_pct ?? 0));

    const statusColor = {
        PENDING: "var(--text-3)",
        RUNNING: "var(--accent)",
        COMPLETED: "var(--accent-2)",
        FAILED: "var(--danger)",
    };

    const statusLabel = {
        PENDING: "Queued…",
        RUNNING: "Generating…",
        COMPLETED: "Complete",
        FAILED: "Failed",
    };

    return (
        <div className="fade-up">
            <SectionHeader
                title="Bulk Report Cards"
                subtitle="Generate and download all student report cards for a class and term"
            />

            {/* ── Selector card ── */}
            <Card style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>
                    Select Class &amp; Term
                </h3>
                {loadingSelectors ? (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                        {[0, 1, 2].map(i => <div key={i} className="skeleton" style={{ height: 40, borderRadius: "var(--radius)" }} />)}
                    </div>
                ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                        <Select label="Session" value={selectedSession} onChange={e => handleSelectSession(e.target.value)}>
                            <option value="">Select session</option>
                            {sessions.map(s => <option key={s.id} value={s.id}>{s.sessionName}</option>)}
                        </Select>
                        <Select label="Class" value={selectedCS} onChange={e => handleSelectCS(e.target.value)} disabled={!selectedSession}>
                            <option value="">Select class</option>
                            {classSessions.map(cs => <option key={cs.id} value={cs.id}>{cs.className}</option>)}
                        </Select>
                        <Select label="Term" value={selectedTerm} onChange={e => setSelectedTerm(e.target.value)} disabled={!selectedCS}>
                            <option value="">Select term</option>
                            {terms.map(t => <option key={t.id} value={t.id}>Term {t.termNumber}</option>)}
                        </Select>
                    </div>
                )}

                <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 14 }}>
                    <Btn
                        onClick={handleCreate}
                        loading={creating}
                        disabled={!selectedCS || !selectedTerm || isRunning}
                        icon="⚙"
                    >
                        Generate All Report Cards
                    </Btn>
                    {isRunning && (
                        <span style={{ fontSize: 12, color: "var(--text-2)" }}>
                            A job is already running — wait for it to complete before starting another.
                        </span>
                    )}
                </div>
            </Card>

            {/* ── Active job progress card ── */}
            {activeJob && (
                <Card className="fade-up" style={{ marginBottom: 20 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                        <div>
                            <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)" }}>
                                Job Progress
                            </h3>
                            <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>
                                Job ID: {activeJob.jobId}
                            </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            {isRunning && <Spinner size={16} />}
                            <Badge color={
                                activeJob.status === "COMPLETED" ? "green" :
                                    activeJob.status === "FAILED" ? "red" :
                                        activeJob.status === "RUNNING" ? "blue" : "default"
                            }>
                                {statusLabel[activeJob.status] ?? activeJob.status}
                            </Badge>
                        </div>
                    </div>

                    {/* Progress bar */}
                    <div style={{
                        height: 10, borderRadius: 99, background: "var(--bg-3)",
                        overflow: "hidden", marginBottom: 8,
                    }}>
                        <div style={{
                            height: "100%",
                            width: `${pct}%`,
                            borderRadius: 99,
                            background: isFailed ? "var(--danger)" : isComplete ? "var(--accent-2)" : "var(--accent)",
                            transition: "width .5s ease",
                        }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-2)", marginBottom: 16 }}>
                        <span>{isRunning ? `Generating report cards… ${pct}%` : isComplete ? "All cards generated successfully" : isFailed ? "Job failed" : "Queued"}</span>
                        <span style={{ fontWeight: 600, color: statusColor[activeJob.status] }}>{pct}%</span>
                    </div>

                    {isComplete && activeJob.result_summary && (() => {
                        const s = activeJob.result_summary;
                        const total = (s.generated ?? 0) + (s.failed ?? 0);
                        return (
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                                gap: 12, marginBottom: 20,
                            }}>
                                {[
                                    { label: "Total Cards", value: total, color: "blue" },
                                    { label: "Generated", value: s.generated ?? 0, color: "green" },
                                    { label: "Failed", value: s.failed ?? 0, color: "red" },
                                ].map((stat, i) => (
                                    <div key={i} style={{
                                        padding: "12px 14px", background: "var(--bg-2)",
                                        borderRadius: "var(--radius)", textAlign: "center",
                                    }}>
                                        <div style={{
                                            fontSize: 24, fontWeight: 800, fontFamily: "var(--font-head)",
                                            color: stat.color === "blue" ? "var(--accent)" : stat.color === "green" ? "var(--accent-2)" : "var(--danger)",
                                        }}>{stat.value}</div>
                                        <div style={{ fontSize: 11, color: "var(--text-2)", marginTop: 3 }}>{stat.label}</div>
                                    </div>
                                ))}
                            </div>
                        );
                    })()}

                    {/* Download button */}
                    {isComplete && (
                        <Btn variant="success" icon="⬇" onClick={() => handleDownload(activeJob.jobId)}>
                            Download ZIP
                        </Btn>
                    )}

                    {/* Failed state retry hint */}
                    {isFailed && (
                        <div style={{
                            padding: "12px 14px", background: "var(--danger-dim)",
                            border: "1px solid rgba(244,63,94,.3)", borderRadius: "var(--radius)",
                            fontSize: 13, color: "var(--danger)",
                        }}>
                            ✕ The job failed. Check that all students have scores recorded for this term, then try again.
                        </div>
                    )}
                </Card>
            )}

            {/* ── Recent completed jobs ── */}
            <Card>
                <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>
                    Recent Completed Jobs
                </h3>
                {loadingRecent ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {[0, 1, 2].map(i => <div key={i} className="skeleton" style={{ height: 52, borderRadius: "var(--radius)" }} />)}
                    </div>
                ) : recentJobs.length === 0 ? (
                    <EmptyState icon="🗂" title="No completed jobs yet" desc="Generated ZIP files will appear here for re-download" />
                ) : (
                    <Table
                        columns={[
                            {
                                label: "Job ID",
                                render: r => <span style={{ fontFamily: "monospace", fontSize: 12 }}>{r.id}</span>
                            },
                            {
                                label: "Class",
                                render: r => {
                                    const params = typeof r.params === "string" ? JSON.parse(r.params) : (r.params ?? {});
                                    return csMap[String(params?.classSessionId)] ?? `Class ID ${params?.classSessionId ?? "—"}`;
                                }
                            },
                            {
                                label: "Term",
                                render: r => {
                                    const params = typeof r.params === "string" ? JSON.parse(r.params) : (r.params ?? {});
                                    const termNumber = termMap[String(params?.termId)];
                                    return termNumber != null ? `Term ${termNumber}` : `Term ID ${params?.termId ?? "—"}`;
                                }
                            },
                            {
                                label: "Cards",
                                render: r => {
                                    const summary = typeof r.resultSummary === "string" ? JSON.parse(r.resultSummary) : r.resultSummary;
                                    const total = (summary?.generated ?? 0) + (summary?.failed ?? 0);
                                    return total || "—";
                                }
                            },
                            {
                                label: "Completed",
                                render: r => r.completedAt ? new Date(r.completedAt).toLocaleString() : "—"
                            },
                            {
                                label: "Download",
                                render: r => (
                                    <Btn size="sm" variant="success" icon="⬇"
                                        onClick={() => {
                                            fetch(api.getJobDownloadUrl(r.id), {  // ← r.id not r.jobId
                                                headers: { Authorization: `Bearer ${getToken()}` },
                                            })
                                                .then(res => { if (!res.ok) throw new Error("Download failed"); return res.blob(); })
                                                .then(blob => {
                                                    const url = URL.createObjectURL(blob);
                                                    const a = document.createElement("a");
                                                    a.href = url;
                                                    a.download = `ReportCards_Job_${r.id}.zip`;
                                                    a.click();
                                                    URL.revokeObjectURL(url);
                                                })
                                                .catch(e => toast.error(e.message));
                                        }}
                                    >
                                        ZIP
                                    </Btn>
                                )
                            },
                        ]}
                        data={recentJobs}
                        loading={loadingRecent}
                        emptyMsg="No completed jobs"
                    />
                )}
            </Card>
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
    const [loadingSessionId, setLoadingSessionId] = useState(null);
    const toast = useToast();

    const load = async () => {
        setLoading(true);
        try {
            const [s, c] = await Promise.all([api.getSessions(), api.getClasses()]);
            setSessions(s.data || []); setClasses(c.data || []);
        } catch { toast.error("Failed to load"); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const handleCreate = async () => {
        setCreating(true);
        try { await api.createSession(form); toast.success("Session created"); setShowCreate(false); setForm({ sessionName: "", startDate: "", closingDate: "" }); load(); }
        catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const handleSetCurrent = async (id) => {
        try { await api.setCurrentSession(id); toast.success("Session set as current"); load(); }
        catch (e) { toast.error(e.message); }
    };

    const loadClassSessions = async (sessionId) => {
        if (classSessions[sessionId]) return;
        setLoadingSessionId(sessionId);
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(prev => ({ ...prev, [sessionId]: r.data || [] }));
        setLoadingSessionId(null);
    };

    const handleOpenClass = async (sessionId, classId) => {
        try {
            await api.openClassInSession(sessionId, classId); toast.success("Class opened in session");
            setClassSessions(prev => { const next = { ...prev }; delete next[sessionId]; return next; });
            setTimeout(() => loadClassSessions(sessionId), 300);
        } catch (e) { toast.error(e.message); }
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Academic Sessions" subtitle="Manage academic years"
                action={<Btn onClick={() => setShowCreate(true)} icon="+" size="sm">New Session</Btn>} />
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {loading ? Array(3).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 72, borderRadius: "var(--radius-lg)" }} />) :
                    sessions.length === 0 ? <EmptyState icon="📅" title="No sessions yet" desc="Create your first academic session" /> :
                        sessions.map(s => (
                            <Card key={s.id} style={{ padding: 0, overflow: "hidden" }}>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", cursor: "pointer", flexWrap: "wrap", gap: 10 }}
                                    onClick={() => { setExpanded(expanded === s.id ? null : s.id); if (expanded !== s.id) loadClassSessions(s.id); }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
                                        <div style={{ width: 40, height: 40, borderRadius: "var(--radius)", background: s.isCurrent ? "var(--accent-dim)" : "var(--bg-3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>📅</div>
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontWeight: 700, fontSize: 14, fontFamily: "var(--font-head)", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                                {s.sessionName}
                                                {s.isCurrent && <Badge color="green">Current</Badge>}
                                            </div>
                                            <div style={{ fontSize: 12, color: "var(--text-3)" }}>{s.startDate} → {s.closingDate}</div>
                                        </div>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                                        {!s.isCurrent && <Btn size="sm" variant="ghost" onClick={e => { e.stopPropagation(); handleSetCurrent(s.id); }}>Set Current</Btn>}
                                        <span style={{ color: "var(--text-3)", fontSize: 16 }}>{expanded === s.id ? "▾" : "▸"}</span>
                                    </div>
                                </div>
                                {expanded === s.id && (
                                    <div style={{ borderTop: "1px solid var(--border)", padding: "14px 20px", background: "var(--bg-2)" }}>
                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
                                            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)", letterSpacing: "0.05em" }}>CLASSES IN THIS SESSION</div>
                                            <Select style={{ width: 180, height: 34, fontSize: 12 }} onChange={e => { if (e.target.value) handleOpenClass(s.id, e.target.value); }}>
                                                <option value="">+ Add class</option>
                                                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                            </Select>
                                        </div>
                                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                            {loadingSessionId === s.id ? (
                                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                    <Spinner size={12} color="var(--text-3)" />
                                                    <span style={{ fontSize: 12, color: "var(--text-3)" }}>Loading classes…</span>
                                                </div>
                                            ) : (classSessions[s.id] || []).length === 0 ? (
                                                <span style={{ fontSize: 13, color: "var(--text-3)" }}>No classes assigned yet</span>
                                            ) : (
                                                (classSessions[s.id] || []).map(cs => (
                                                    <div key={cs.id} style={{ padding: "6px 10px", background: "var(--bg-3)", border: "1px solid var(--border)", borderRadius: 99, fontSize: 12, fontWeight: 500 }}>
                                                        {cs.className}
                                                    </div>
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
    const [showClassDetail, setShowClassDetail] = useState(false);
    const [classSubjects, setClassSubjects] = useState([]);
    const [terms, setTerms] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [students, setStudents] = useState([]);
    const [activeTab, setActiveTab] = useState("subjects");
    const [loadingClassDetails, setLoadingClassDetails] = useState(false);
    const toast = useToast();

    const load = async () => {
        setLoading(true);
        try {
            const [c, s, subj] = await Promise.all([api.getClasses(), api.getSessions(), api.getSubjects()]);
            setClasses(c.data || []); setSessions(s.data || []); setSubjects(subj.data || []);
        } catch { toast.error("Failed to load"); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const handleCreate = async () => {
        if (!newName.trim()) return;
        setCreating(true);
        try { await api.createClass(newName); toast.success("Class created"); setShowCreate(false); setNewName(""); load(); }
        catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const loadClassDetails = async (cls, session) => {
        if (!session || !session.id) return;
        // Open modal immediately with loading state — don't wait for data
        setSelectedClass({ ...cls, classSessionId: null });
        setClassSubjects([]);
        setTerms([]);
        setStudents([]);
        setActiveTab("subjects");
        setLoadingClassDetails(true);
        setShowClassDetail(true);

        const r = await api.getClassSessions(session.id).catch(() => ({ data: [] }));
        const cs = (r.data || []).find(x => Number(x.classId) === Number(cls.id));
        if (!cs) {
            toast.warn("This class hasn't been opened in the current session yet.");
            setLoadingClassDetails(false);
            setShowClassDetail(false);
            return;
        }

        const [subj, tm, stu] = await Promise.all([
            api.getClassSubjects(cs.id),
            api.getTerms(cs.id),
            api.getStudentsByClass(cs.id),
        ]);

        setClassSubjects(subj.data || []);
        setTerms(tm.data || []);
        setStudents(stu.data || []);
        setSelectedClass({ ...cls, classSessionId: cs.id });
        setLoadingClassDetails(false);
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

    const handleToggleSubjectType = async (classSubjectId, currentlyElective) => {
        try {
            await api.updateSubjectType(classSubjectId, !currentlyElective);
            toast.success(`Subject changed to ${!currentlyElective ? "elective" : "compulsory"}`);
            const r = await api.getClassSubjects(selectedClass.classSessionId);
            setClassSubjects(r.data || []);
        } catch (e) { toast.error(e.message); }
    };

    const handleCreateTerm = async (termNumber) => {
        if (!selectedClass?.classSessionId) return;
        try { await api.createTerm(selectedClass.classSessionId, termNumber); toast.success(`Term ${termNumber} created`); const r = await api.getTerms(selectedClass.classSessionId); setTerms(r.data || []); }
        catch (e) { toast.error(e.message); }
    };

    const currentSession = sessions.find(s => s.isCurrent) || sessions[0];

    return (
        <div className="fade-up">
            <SectionHeader title="Classes" subtitle={`${classes.length} classes`}
                action={<Btn onClick={() => setShowCreate(true)} icon="+" size="sm">New</Btn>} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 10 }}>
                {loading ? Array(4).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 56, borderRadius: "var(--radius)" }} />) :
                    classes.map(cls => (
                        <button key={cls.id} onClick={() => { if (currentSession) loadClassDetails(cls, currentSession); else toast.warn("No active session set"); }}
                            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: selectedClass?.id === cls.id ? "var(--accent-dim)" : "var(--bg-1)", border: `1px solid ${selectedClass?.id === cls.id ? "var(--accent)" : "var(--border)"}`, borderRadius: "var(--radius)", cursor: "pointer", width: "100%", color: selectedClass?.id === cls.id ? "var(--accent)" : "var(--text)", fontFamily: "var(--font-body)", fontSize: 14, fontWeight: 500, transition: "all .15s", minHeight: 52 }}>
                            <span>🏛 {cls.name}</span>
                            <span style={{ fontSize: 12, color: "var(--text-3)" }}>→</span>
                        </button>
                    ))}
            </div>

            {/* Class detail as modal on all screen sizes for simplicity */}
            <Modal open={showClassDetail} onClose={() => setShowClassDetail(false)} title={selectedClass?.name || "Class Details"} width={680}>
                {selectedClass && (
                    <div>
                        <p style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 14 }}>{currentSession?.sessionName}</p>
                        <div className="tab-bar" style={{ display: "flex", gap: 4, marginBottom: 18, background: "var(--bg-2)", padding: 4, borderRadius: "var(--radius)", width: "fit-content", overflowX: "auto" }}>
                            {["subjects", "terms", "students"].map(tab => (
                                <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: "7px 16px", borderRadius: 8, border: "none", cursor: "pointer", background: activeTab === tab ? "var(--bg-1)" : "transparent", color: activeTab === tab ? "var(--text)" : "var(--text-2)", fontSize: 13, fontWeight: activeTab === tab ? 600 : 400, textTransform: "capitalize", fontFamily: "var(--font-body)", whiteSpace: "nowrap", minHeight: 36 }}>{tab}</button>
                            ))}
                        </div>
                        {loadingClassDetails ? (
                            <ModalLoader rows={5} />
                        ) : (
                            <>
                                {activeTab === "subjects" && (
                                    <div>
                                        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                                            <Select style={{ flex: 1, minWidth: 160, height: 36, fontSize: 12 }} onChange={e => { if (e.target.value) handleAddSubject(e.target.value, false); }}>
                                                <option value="">+ Compulsory subject</option>
                                                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                            </Select>
                                            <Select style={{ flex: 1, minWidth: 160, height: 36, fontSize: 12 }} onChange={e => { if (e.target.value) handleAddSubject(e.target.value, true); }}>
                                                <option value="">+ Elective subject</option>
                                                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                            </Select>
                                        </div>
                                        <Table columns={[
                                            { label: "Subject", render: r => <span style={{ fontWeight: 500 }}>{r.subjectName}</span> },
                                            { label: "Type", render: r => <Badge color={r.isElective ? "warn" : "blue"}>{r.isElective ? "Elective" : "Compulsory"}</Badge> },
                                            { label: "Teacher", render: r => r.teacherName || <span style={{ color: "var(--text-3)" }}>Unassigned</span> },
                                            { label: "Toggle", render: r => <Btn size="sm" variant="ghost" onClick={() => handleToggleSubjectType(r.id, r.isElective)}>→ {r.isElective ? "Compulsory" : "Elective"}</Btn> },
                                        ]} data={classSubjects} emptyMsg="No subjects added yet" />
                                    </div>
                                )}
                                {activeTab === "terms" && (
                                    <div>
                                        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                                            {[1, 2, 3].filter(n => !terms.find(t => t.termNumber === n)).map(n => (
                                                <Btn key={n} size="sm" variant="ghost" onClick={() => handleCreateTerm(n)}>+ Term {n}</Btn>
                                            ))}
                                        </div>
                                        {terms.length === 0 ? <EmptyState icon="📅" title="No terms created" desc="Create up to 3 terms" /> :
                                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                                                {terms.map(t => <Card key={t.id} style={{ flex: "1 1 120px", textAlign: "center", padding: 16 }}>
                                                    <div style={{ fontSize: 24, fontWeight: 800, color: "var(--accent)" }}>T{t.termNumber}</div>
                                                    <div style={{ fontSize: 13, fontWeight: 600 }}>Term {t.termNumber}</div>
                                                </Card>)}
                                            </div>}
                                    </div>
                                )}
                                {activeTab === "students" && (
                                    <div>
                                        <p style={{ fontSize: 12, color: "var(--text-2)", marginBottom: 12 }}>{students.length} students enrolled</p>
                                        <Table columns={[
                                            { label: "Name", render: r => <span style={{ fontWeight: 500 }}>{r.fullName || `${r.surname}, ${r.otherNames}`}</span> },
                                            { label: "Email", render: r => r.email || <span style={{ color: "var(--text-3)" }}>—</span> },
                                        ]} data={students} emptyMsg="No students enrolled" />
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )
                }
            </Modal >

            <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create New Class">
                <Input label="Class Name" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. JSS 1, SS 3A" />
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Btn>
                    <Btn loading={creating} onClick={handleCreate}>Create Class</Btn>
                </div>
            </Modal>
        </div >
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
        try { await api.createSubject(newName); toast.success("Subject created"); setNewName(""); load(); }
        catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Subjects" subtitle="Manage school-level subjects" />
            <Card style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", gap: 10 }}>
                    <div style={{ flex: 1 }}>
                        <Input label="Subject Name" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Mathematics" onKeyDown={e => e.key === "Enter" && handleCreate()} />
                    </div>
                    <div style={{ display: "flex", alignItems: "flex-end" }}>
                        <Btn loading={creating} onClick={handleCreate}>Add</Btn>
                    </div>
                </div>
            </Card>
            <Card>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {loading ? Array(8).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 36, width: 120, borderRadius: 99 }} />) :
                        subjects.length === 0 ? <EmptyState icon="📚" title="No subjects yet" desc="Add your first subject" /> :
                            subjects.map(s => (
                                <div key={s.id} style={{ padding: "8px 16px", background: "var(--bg-2)", border: "1px solid var(--border)", borderRadius: 99, fontSize: 13, fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
                                    📚 {s.name}
                                    <span style={{ fontSize: 11, color: "var(--text-3)", background: "var(--bg-3)", padding: "2px 6px", borderRadius: 99 }}>#{subjects.indexOf(s) + 1}</span>
                                </div>
                            ))}
                </div>
            </Card>
        </div>
    );
}

const downloadCredentials = (accounts) => {
    const rows = [
        ["Email", "Temporary Password"],
        ...accounts.map(a => [a.email, a.temporaryPassword]),
    ];
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "student_credentials.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
};

async function triggerDownload(url) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${_token}` } });
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = res.headers.get('Content-Disposition')?.match(/filename="(.+)"/)?.[1] ?? 'template.xlsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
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
    const [assignForm, setAssignForm] = useState({ classSessionId: "", selectedSubjectIds: [], isFormTeacher: false, reassign: false, setAsFormTeacher: true });
    const [assigning, setAssigning] = useState(false);
    const [createUserForm, setCreateUserForm] = useState({ password: "" });
    const [showCreateUser, setShowCreateUser] = useState(null);
    const [viewTeacher, setViewTeacher] = useState(null);
    const [viewTeacherLoading, setViewTeacherLoading] = useState(false);
    const [loadingClassSessions, setLoadingClassSessions] = useState(false);
    const [loadingClassSubjects, setLoadingClassSubjects] = useState(false);
    const [viewTeacherClasses, setViewTeacherClasses] = useState([]);
    const [viewTeacherSubjects, setViewTeacherSubjects] = useState([]);
    const toast = useToast();

    const load = async () => {
        setLoading(true);
        try {
            const [t, s] = await Promise.all([api.getTeachers(), api.getSessions()]);
            setTeachers(t.data || []); setSessions(s.data || []);
        } catch { toast.error("Failed to load"); }
        setLoading(false);
    };
    useEffect(() => { load(); }, []);

    const handleCreate = async () => {
        setCreating(true);
        try {
            const r = await api.createTeacher(form);
            toast.success("Teacher registered");
            setShowCreate(false); setForm({ surname: "", otherNames: "", email: "" });
            setShowCreateUser({ teacherId: extractId(r.data), email: form.email }); load();
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const handleCreateUser = async () => {
        if (!showCreateUser) return;
        setCreating(true);
        try {
            await api.createUser(user.schoolId, { email: showCreateUser.email, password: createUserForm.password, role: "TEACHER", profileId: showCreateUser.teacherId });
            toast.success("Teacher login account created"); setShowCreateUser(null); setCreateUserForm({ password: "" });
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const closeAssignModal = () => {
        setShowAssign(null);
        setClassSessions([]);
        setClassSubjects([]);
        setLoadingClassSessions(false);
        setLoadingClassSubjects(false);
        setAssignForm({ classSessionId: "", selectedSubjectIds: [], isFormTeacher: false, reassign: false, setAsFormTeacher: true });
    };
    const loadClassSessions = async (sessionId) => {
        if (!sessionId) { setClassSessions([]); return; }
        setLoadingClassSessions(true);
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(r.data || []);
        setLoadingClassSessions(false);
    };

    const loadClassSubjects = async (classSessionId) => {
        if (!classSessionId) { setClassSubjects([]); return; }
        setLoadingClassSubjects(true);
        const r = await api.getClassSubjects(classSessionId).catch(() => ({ data: [] }));
        setClassSubjects(r.data || []);
        setLoadingClassSubjects(false);
    };

    const handleAssign = async () => {
        setAssigning(true);
        try {
            if (assignForm.classSessionId) await api.assignTeacherToClass(showAssign.id, assignForm.classSessionId, assignForm.isFormTeacher);
            if (assignForm.selectedSubjectIds.length > 0) {
                if (assignForm.reassign) { for (const id of assignForm.selectedSubjectIds) await api.reassignTeacherToSubject(showAssign.id, id); }
                else {
                    const r = await api.bulkAssignTeacherToSubjects(showAssign.id, assignForm.selectedSubjectIds);
                    if (r.data?.skippedOtherTeacher > 0) toast.warn(`${r.data.skippedOtherTeacher} subject(s) skipped — already have teachers.`);
                }
            }
            toast.success("Teacher assigned"); closeAssignModal();
        } catch (e) { toast.error(e.message); }
        setAssigning(false);
    };

    const handleAssignAll = async () => {
        if (!assignForm.classSessionId) return;
        setAssigning(true);
        try {
            const r = await api.assignFormTeacherToAllSubjects(showAssign.id, assignForm.classSessionId, assignForm.setAsFormTeacher ?? true);
            const { assigned, alreadyOwned, skippedOtherTeacher } = r.data;
            if (skippedOtherTeacher > 0) toast.warn(`Assigned ${assigned}. ${skippedOtherTeacher} skipped (specialist already assigned).`);
            else toast.success(`Assigned to all ${assigned} subject(s)${alreadyOwned > 0 ? ` (${alreadyOwned} already owned)` : ""}.`);
            closeAssignModal();
        } catch (e) { toast.error(e.message); }
        setAssigning(false);
    };

    const handleUnassignSubject = async (classSubjectId, subjectName) => {
        try {
            await api.unassignTeacherFromSubject(showAssign.id, classSubjectId);
            toast.success(`Unassigned from ${subjectName}`);
            if (assignForm.classSessionId) { const r = await api.getClassSubjects(assignForm.classSessionId).catch(() => ({ data: [] })); setClassSubjects(r.data || []); }
            setAssignForm(f => ({ ...f, selectedSubjectIds: f.selectedSubjectIds.filter(id => id !== classSubjectId) }));
        } catch (e) { toast.error(e.message); }
    };

    const handleToggleUserStatus = async (teacher) => {
        if (!teacher.userId) { toast.warn("No login account linked to this teacher."); return; }
        try {
            if (teacher.accountStatus === "ACTIVE") { await api.deactivateUser(teacher.userId); toast.success(`${teacher.surname}'s account deactivated`); }
            else { await api.reactivateUser(teacher.userId); toast.success(`${teacher.surname}'s account reactivated`); }
            load();
        } catch (e) { toast.error(e.message); }
    };

    const handleViewTeacher = async (id) => {
        setViewTeacherLoading(true);
        setViewTeacher({ id });
        setViewTeacherClasses([]);
        setViewTeacherSubjects([]);
        try {
            const r = await api.getTeacher(id);
            setViewTeacher(r.data);
            // Fetch current session then load classes + subjects
            const sessRes = await api.getCurrentSession().catch(() => null);
            const sessId = sessRes?.data?.id;
            if (sessId) {
                const [cls, subj] = await Promise.all([
                    api.getTeacherClasses(id, sessId).catch(() => ({ data: [] })),
                    api.getTeacherSubjects(id, sessId).catch(() => ({ data: [] })),
                ]);
                setViewTeacherClasses(cls.data || []);
                setViewTeacherSubjects(subj.data || []);
            }
        } catch (e) { toast.error(e.message); setViewTeacher(null); }
        setViewTeacherLoading(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Teachers" subtitle={`${teachers.length} registered teachers`}
                action={<Btn onClick={() => setShowCreate(true)} icon="+" size="sm">Add Teacher</Btn>} />
            <Card>
                <Table loading={loading} columns={[
                    { label: "Name", render: r => <span style={{ fontWeight: 600 }}>{r.surname}, {r.otherNames}</span> },
                    { label: "Email", render: r => r.email || <span style={{ color: "var(--text-3)" }}>—</span> },
                    { label: "Status", render: r => { if (!r.userId) return <Badge color="default">No account</Badge>; return <Badge color={r.accountStatus === "ACTIVE" ? "green" : r.accountStatus === "INACTIVE" ? "red" : "warn"}>{r.accountStatus}</Badge>; } },
                    {
                        label: "Actions", render: r => (
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                <Btn size="sm" variant="ghost" onClick={() => handleViewTeacher(r.id)}>View</Btn>
                                <Btn size="sm" variant="ghost" onClick={() => { setShowAssign(r); setClassSessions([]); setClassSubjects([]); setAssignForm({ classSessionId: "", selectedSubjectIds: [], isFormTeacher: false, reassign: false, setAsFormTeacher: true }); }}>Assign</Btn>
                                {r.userId && <Btn size="sm" variant={r.accountStatus === "ACTIVE" ? "danger" : "success"} onClick={() => handleToggleUserStatus(r)}>{r.accountStatus === "ACTIVE" ? "Deactivate" : "Activate"}</Btn>}
                            </div>
                        )
                    },
                ]} data={teachers} emptyMsg="No teachers registered yet" />
            </Card>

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

            <Modal open={!!showCreateUser} onClose={() => setShowCreateUser(null)} title="Create Login Account">
                <div style={{ padding: "12px 14px", background: "var(--accent-2-dim)", borderRadius: "var(--radius)", marginBottom: 16, fontSize: 13, color: "var(--accent-2)" }}>
                    ✓ Teacher profile created (ID: {showCreateUser?.teacherId}). Now create their login account.
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Input label="Email" value={showCreateUser?.email || ""} disabled />
                    <Input label="Temporary Password" type="password" value={createUserForm.password} onChange={e => setCreateUserForm(f => ({ ...f, password: e.target.value }))} placeholder="Min. 8 characters" />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                    <Btn variant="ghost" onClick={() => setShowCreateUser(null)}>Skip</Btn>
                    <Btn loading={creating} onClick={handleCreateUser}>Create Account</Btn>
                </div>
            </Modal>

            <Modal open={!!showAssign} onClose={closeAssignModal} title={`Assign: ${showAssign?.surname || ""}`} width={540}>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <Select label="Session" onChange={e => { loadClassSessions(e.target.value); }}>
                        <option value="">Select session</option>
                        {sessions.map(s => <option key={s.id} value={s.id}>{s.sessionName}</option>)}
                    </Select>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <div style={{ flex: 1, minWidth: 160 }}>
                            {loadingClassSessions ? (
                                <SelectLoader label="Class" />
                            ) : (
                                <Select label="Class" value={assignForm.classSessionId}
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
                            )}
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-2)", cursor: "pointer", height: 42 }}>
                                <input type="checkbox" checked={assignForm.isFormTeacher} onChange={e => setAssignForm(f => ({ ...f, isFormTeacher: e.target.checked }))} />
                                Form Teacher
                            </label>
                        </div>
                    </div>

                    {assignForm.classSessionId && (
                        <div style={{ padding: "14px 16px", background: "var(--accent-dim)", border: "1px solid rgba(79,142,247,0.3)", borderRadius: "var(--radius)", display: "flex", flexDirection: "column", gap: 10 }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--accent)" }}>Assign All Subjects at Once</div>
                            <div style={{ fontSize: 12, color: "var(--text-2)" }}>Assigns to every unowned subject. Subjects with specialist teachers are preserved.</div>
                            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-2)", cursor: "pointer" }}>
                                    <input type="checkbox" checked={assignForm.setAsFormTeacher ?? true} onChange={e => setAssignForm(f => ({ ...f, setAsFormTeacher: e.target.checked }))} />
                                    Set as form teacher
                                </label>
                                <Btn size="sm" variant="primary" loading={assigning} onClick={handleAssignAll} style={{ marginLeft: "auto" }}>Assign All Subjects</Btn>
                            </div>
                        </div>
                    )}

                    {(loadingClassSubjects || classSubjects.length > 0) && (
                        <div>
                            <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-2)", letterSpacing: "0.03em", display: "block", marginBottom: 6 }}>
                                Specific Subjects
                            </label>
                            {loadingClassSubjects ? (
                                <ChecklistLoader rows={5} />
                            ) : (
                                <div style={{ maxHeight: 200, overflowY: "auto", display: "flex", flexDirection: "column", gap: 2, background: "var(--bg-2)", borderRadius: "var(--radius)", padding: "6px 10px" }}>
                                    {classSubjects.map(cs => {
                                        const checked = assignForm.selectedSubjectIds.includes(cs.id);
                                        return (
                                            <div key={cs.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 4px", borderBottom: "1px solid var(--border)", flexWrap: "wrap" }}>
                                                <input type="checkbox" checked={checked}
                                                    onChange={() => setAssignForm(f => ({
                                                        ...f,
                                                        selectedSubjectIds: checked
                                                            ? f.selectedSubjectIds.filter(id => id !== cs.id)
                                                            : [...f.selectedSubjectIds, cs.id],
                                                    }))} />
                                                <span style={{ flex: 1, fontSize: 13, minWidth: 80 }}>{cs.subjectName}</span>
                                                {cs.teacherName && <span style={{ fontSize: 11, color: "var(--text-3)" }}>{cs.teacherName}</span>}
                                                {cs.teacherName && (
                                                    <Btn size="sm" variant="danger" onClick={() => handleUnassignSubject(cs.id, cs.subjectName)}>
                                                        Unassign
                                                    </Btn>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                            {!loadingClassSubjects && assignForm.selectedSubjectIds.length > 0 && (
                                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--text-2)", cursor: "pointer", marginTop: 8, padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                                    <input type="checkbox" checked={assignForm.reassign}
                                        onChange={e => setAssignForm(f => ({ ...f, reassign: e.target.checked }))} />
                                    Force reassign (PUT) for subjects that already have teachers
                                </label>
                            )}
                        </div>
                    )}
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24, flexWrap: "wrap" }}>
                    <Btn variant="ghost" onClick={closeAssignModal}>Cancel</Btn>
                    <Btn loading={assigning} onClick={handleAssign} disabled={!assignForm.classSessionId && assignForm.selectedSubjectIds.length === 0}>Assign Selected</Btn>
                </div>
            </Modal>

            <Modal open={!!viewTeacher} onClose={() => { setViewTeacher(null); setViewTeacherClasses([]); setViewTeacherSubjects([]); }}
                title={viewTeacher?.surname ? `${viewTeacher.surname}, ${viewTeacher.otherNames}` : "Teacher Details"} width={520}>
                {viewTeacherLoading ? (
                    <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Spinner size={28} /></div>
                ) : viewTeacher && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                        {[
                            ["Surname", viewTeacher.surname || "—"],
                            ["Other Names", viewTeacher.otherNames || "—"],
                            ["Email", viewTeacher.email || "—"],
                        ].map(([label, value], i) => (
                            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                                <span style={{ fontSize: 13, color: "var(--text-2)" }}>{label}</span>
                                <span style={{ fontSize: 13, fontWeight: 500 }}>{value}</span>
                            </div>
                        ))}

                        {/* Classes */}
                        <div style={{ paddingTop: 16 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", letterSpacing: "0.06em", marginBottom: 10 }}>CLASSES (CURRENT SESSION)</div>
                            {viewTeacherClasses.length === 0 ? (
                                <p style={{ fontSize: 13, color: "var(--text-3)" }}>No classes assigned</p>
                            ) : (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                    {viewTeacherClasses.map(c => (
                                        <div key={c.classSessionId} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 12px", background: "var(--accent-dim)", borderRadius: 99, fontSize: 12, fontWeight: 500, color: "var(--accent)" }}>
                                            🏛 {c.className}
                                            {c.isFormTeacher && <Badge color="purple" style={{ fontSize: 10 }}>Form</Badge>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Subjects */}
                        <div style={{ paddingTop: 16 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", letterSpacing: "0.06em", marginBottom: 10 }}>SUBJECTS (CURRENT SESSION)</div>
                            {viewTeacherSubjects.length === 0 ? (
                                <p style={{ fontSize: 13, color: "var(--text-3)" }}>No subjects assigned</p>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                    {viewTeacherSubjects.map(s => (
                                        <div key={s.classSubjectId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                                            <div>
                                                <div style={{ fontSize: 13, fontWeight: 500 }}>{s.subjectName}</div>
                                                <div style={{ fontSize: 11, color: "var(--text-3)" }}>{s.className}</div>
                                            </div>
                                            <Badge color={s.isElective ? "warn" : "blue"}>{s.isElective ? "Elective" : "Compulsory"}</Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => { setViewTeacher(null); setViewTeacherClasses([]); setViewTeacherSubjects([]); }}>Close</Btn>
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
    const [showElectives, setShowElectives] = useState(null);
    const [electiveSubjects, setElectiveSubjects] = useState([]);
    const [enrolledSubjectIds, setEnrolledSubjectIds] = useState(new Set());
    const [viewStudent, setViewStudent] = useState(null);
    const [viewStudentLoading, setViewStudentLoading] = useState(false);
    const [loadingClassSessions, setLoadingClassSessions] = useState(false);
    const [loadingElectives, setLoadingElectives] = useState(false);
    const [showImport, setShowImport] = useState(false);
    const [importFile, setImportFile] = useState(null);
    const [importing, setImporting] = useState(false);
    const [importResult, setImportResult] = useState(null);
    const [importCreateAccounts, setImportCreateAccounts] = useState(true);
    const toast = useToast();

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [r, s] = await Promise.all([api.getStudents(search, page, 20), api.getSessions()]);
            setStudents(r.data?.content || []); setTotal(r.data?.totalElements || 0); setSessions(s.data || []);
        } catch { toast.error("Failed to load students"); }
        setLoading(false);
    }, [search, page]);
    useEffect(() => { load(); }, [load]);

    const handleCreate = async () => {
        setCreating(true);
        try {
            const r = await api.createStudent(form);
            toast.success("Student registered"); setShowCreate(false); setForm({ surname: "", otherNames: "", email: "" });
            setShowCreateUser({ studentId: extractId(r.data), email: form.email }); load();
        } catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const handleEnroll = async () => {
        if (!enrollForm.classSessionId) return;
        setEnrolling(true);
        try { await api.enrollStudentInClass(showEnroll.id, enrollForm.classSessionId); toast.success("Student enrolled"); setShowEnroll(null); }
        catch (e) { toast.error(e.message); }
        setEnrolling(false);
    };

    const loadCSForSession = async (sessionId) => {
        setLoadingClassSessions(true);
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(r.data || []);
        setLoadingClassSessions(false);
    };

    const handleCreateUser = async () => {
        setCreating(true);
        try { await api.createUser(user.schoolId, { email: showCreateUser.email, password: createUserPw, role: "STUDENT", profileId: showCreateUser.studentId }); toast.success("Student login created"); setShowCreateUser(null); setCreateUserPw(""); }
        catch (e) { toast.error(e.message); }
        setCreating(false);
    };

    const handleOpenElectives = async (student, classSessionId) => {
        setShowElectives({ student, classSessionId });
        setLoadingElectives(true);
        try {
            const [electives, enrolled] = await Promise.all([
                api.getElectiveSubjects(classSessionId),
                api.getStudentSubjects(student.id, classSessionId),
            ]);
            setElectiveSubjects(electives.data || []);
            setEnrolledSubjectIds(new Set((enrolled.data || []).filter(s => s.isElective).map(s => s.classSubjectId)));
        } catch (e) { toast.error(e.message); }
        setLoadingElectives(false);
    };

    const handleToggleElective = async (classSubjectId) => {
        if (!showElectives) return;
        const { student, classSessionId } = showElectives;
        const enrolled = enrolledSubjectIds.has(classSubjectId);
        try {
            if (enrolled) { await api.unenrollStudentFromSubject(student.id, classSubjectId); toast.success("Unenrolled from elective"); }
            else { await api.enrollStudentInSubject(student.id, classSubjectId); toast.success("Enrolled in elective"); }
            const r = await api.getStudentSubjects(student.id, classSessionId);
            setEnrolledSubjectIds(new Set((r.data || []).filter(s => s.isElective).map(s => s.classSubjectId)));
        } catch (e) { toast.error(e.message); }
    };

    const handleViewStudent = async (id) => {
        setViewStudentLoading(true); setViewStudent({ id });
        try { const r = await api.getStudent(id); setViewStudent(r.data); }
        catch (e) { toast.error(e.message); setViewStudent(null); }
        setViewStudentLoading(false);
    };

    const handleImportStudents = async () => {
        if (!importFile) return;
        setImporting(true);
        setImportResult(null);
        try {
            const fd = new FormData();
            fd.append("file", importFile);
            const res = await fetch(
                `${BASE_URL}/students/import${importCreateAccounts ? "?createAccounts=true" : ""}`,
                { method: "POST", headers: { Authorization: `Bearer ${getToken()}` }, body: fd }
            );
            const r = await res.json();
            setImportResult(r.data ?? r);
            toast.success("Import complete");
            load();
        } catch (e) { toast.error(e.message ?? "Import failed"); }
        setImporting(false);
    };



    return (
        <div className="fade-up">
            <SectionHeader
                title="Students"
                subtitle={`${total} students enrolled`}
                action={
                    <div style={{ display: "flex", gap: 8 }}>
                        <Btn variant="ghost" size="sm" icon="⬇" onClick={() => api.downloadStudentTemplate()}>
                            Template
                        </Btn>
                        <Btn variant="ghost" size="sm" icon="⬆" onClick={() => { setShowImport(true); setImportFile(null); setImportResult(null); }}>
                            Import
                        </Btn>
                        <Btn size="sm" icon="+" onClick={() => setShowCreate(true)}>Add Student</Btn>
                    </div>
                } />
            <Card>
                <div style={{ marginBottom: 14 }}>
                    <Input icon="🔍" placeholder="Search students by name…" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
                </div>
                <Table loading={loading} columns={[
                    { label: "Name", render: r => <span style={{ fontWeight: 600 }}>{r.fullName || `${r.surname}, ${r.otherNames}`}</span> },
                    { label: "Email", render: r => r.email || <span style={{ color: "var(--text-3)" }}>—</span> },
                    {
                        label: "Actions", render: r => (
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                <Btn size="sm" variant="ghost" onClick={() => handleViewStudent(r.id)}>View</Btn>
                                <Btn size="sm" variant="ghost" onClick={() => { setShowEnroll(r); setEnrollForm({ classSessionId: "" }); }}>Enroll</Btn>
                            </div>
                        )
                    },
                ]} data={students} emptyMsg="No students found" />
                {total > 20 && (
                    <div className="pagination" style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
                        <Btn variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</Btn>
                        <span style={{ fontSize: 12, color: "var(--text-2)" }}>Page {page + 1} of {Math.ceil(total / 20)}</span>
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
                    {loadingClassSessions ? (
                        <SelectLoader label="Class-Session" />
                    ) : (
                        <Select label="Class-Session" value={enrollForm.classSessionId}
                            onChange={e => setEnrollForm(f => ({ ...f, classSessionId: e.target.value }))}>
                            <option value="">Select class</option>
                            {classSessions.map(cs => (
                                <option key={cs.id} value={cs.id}>
                                    {cs.className}{cs.sessionName ? ` — ${cs.sessionName}` : ""}
                                </option>
                            ))}
                        </Select>
                    )}
                    <div style={{ fontSize: 12, color: "var(--text-2)", background: "var(--bg-2)", padding: "10px 12px", borderRadius: "var(--radius)" }}>
                        ℹ Compulsory subjects will be auto-enrolled. Electives must be added separately.
                    </div>
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24, flexWrap: "wrap" }}>
                    <Btn variant="ghost" onClick={() => setShowEnroll(null)}>Cancel</Btn>
                    <Btn loading={enrolling} onClick={handleEnroll}>Enroll Student</Btn>
                    {enrollForm.classSessionId && <Btn variant="ghost" onClick={() => { handleOpenElectives(showEnroll, enrollForm.classSessionId); setShowEnroll(null); }}>+ Add Electives</Btn>}
                </div>
            </Modal>

            <Modal open={!!showElectives} onClose={() => setShowElectives(null)} title={`Electives: ${showElectives?.student?.surname || ""}`} width={480}>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 360, overflowY: "auto" }}>
                    {loadingElectives ? (
                        <ModalLoader rows={5} />
                    ) : electiveSubjects.length === 0 ? (
                        <EmptyState icon="📚" title="No elective subjects" desc="No elective subjects defined for this class-session" />
                    ) : (
                        electiveSubjects.map(s => {
                            const isEnrolled = enrolledSubjectIds.has(s.id);
                            return (
                                <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: "var(--bg-2)", borderRadius: "var(--radius)", border: `1px solid ${isEnrolled ? "rgba(52,211,153,.3)" : "var(--border)"}` }}>
                                    <div style={{ minWidth: 0, marginRight: 10 }}>
                                        <div style={{ fontSize: 13, fontWeight: 500 }}>{s.subjectName}</div>
                                        {s.teacherName && <div style={{ fontSize: 11, color: "var(--text-3)" }}>{s.teacherName}</div>}
                                    </div>
                                    <Btn size="sm" variant={isEnrolled ? "danger" : "success"}
                                        onClick={() => handleToggleElective(s.id)}>
                                        {isEnrolled ? "Unenroll" : "Enroll"}
                                    </Btn>
                                </div>
                            );
                        })
                    )}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setShowElectives(null)}>Done</Btn>
                </div>
            </Modal>

            <Modal open={!!viewStudent} onClose={() => setViewStudent(null)} title={viewStudent?.surname ? `${viewStudent.surname}, ${viewStudent.otherNames}` : "Student Details"} width={460}>
                {viewStudentLoading ? <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Spinner size={28} /></div> : viewStudent && (
                    <div>
                        {[["Surname", viewStudent.surname || "—"], ["Other Names", viewStudent.otherNames || "—"], ["Email", viewStudent.email || "—"]].map(([label, value], i) => (
                            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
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
            <Modal
                open={showImport}
                onClose={() => { setShowImport(false); setImportFile(null); setImportResult(null); setImportCreateAccounts(false); }}
                title="Import Students"
                width={480}
            >
                {!importResult ? (
                    <>
                        <div style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 16, padding: "10px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                            Upload an <strong>.xlsx</strong> file using the template format.
                            <span
                                style={{ marginLeft: 8, color: "var(--accent)", cursor: "pointer", textDecoration: "underline", fontSize: 12 }}
                                onClick={() => api.downloadStudentTemplate()}
                            >
                                Download template
                            </span>
                        </div>

                        <input
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={e => setImportFile(e.target.files?.[0] ?? null)}
                            style={{ display: "block", width: "100%", marginBottom: 16, fontSize: 13, color: "var(--text-1)" }}
                        />

                        {/* createAccounts toggle */}
                        <label style={{
                            display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer",
                            padding: "12px 14px", background: "var(--bg-2)", borderRadius: "var(--radius)",
                            border: `1px solid ${importCreateAccounts ? "rgba(79,142,247,0.4)" : "var(--border)"}`,
                            marginBottom: 20, transition: "border-color .15s",
                        }}>
                            <input
                                type="checkbox"
                                checked={importCreateAccounts}
                                onChange={e => setImportCreateAccounts(e.target.checked)}
                                style={{ marginTop: 2, flexShrink: 0 }}
                            />
                            <div>
                                <div style={{ fontSize: 13, fontWeight: 500, color: importCreateAccounts ? "var(--accent)" : "var(--text)" }}>
                                    Auto-create login accounts
                                </div>
                                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 3, lineHeight: 1.5 }}>
                                    Backend generates a temporary password for each student. A credentials CSV will be available to download after import.
                                </div>
                            </div>
                        </label>

                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                            <Btn variant="ghost" onClick={() => setShowImport(false)}>Cancel</Btn>
                            <Btn loading={importing} disabled={!importFile} onClick={handleImportStudents}>
                                Upload & Import
                            </Btn>
                        </div>
                    </>
                ) : (
                    <>
                        {/* Stats */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
                            {[
                                { label: "Total rows", value: importResult.totalRows ?? "—", color: "var(--accent)" },
                                { label: "Imported", value: importResult.successCount ?? "—", color: "var(--accent-2)" },
                                { label: "Failed", value: importResult.failureCount ?? "—", color: "var(--danger)" },
                            ].map((s, i) => (
                                <div key={i} style={{ padding: "12px 14px", background: "var(--bg-2)", borderRadius: "var(--radius)", textAlign: "center" }}>
                                    <div style={{ fontSize: 24, fontWeight: 800, fontFamily: "var(--font-head)", color: s.color }}>{s.value}</div>
                                    <div style={{ fontSize: 11, color: "var(--text-2)", marginTop: 3 }}>{s.label}</div>
                                </div>
                            ))}
                        </div>

                        {/* Credentials download — only shown when accounts were created */}
                        {importResult.createdAccounts?.length > 0 && (
                            <div style={{
                                display: "flex", alignItems: "center", justifyContent: "space-between",
                                padding: "10px 14px", background: "var(--accent-2-dim)",
                                border: "1px solid rgba(52,211,153,0.3)", borderRadius: "var(--radius)", marginBottom: 16,
                            }}>
                                <div>
                                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--accent-2)" }}>
                                        ✓ {importResult.createdAccounts.length} login account{importResult.createdAccounts.length !== 1 ? "s" : ""} created
                                    </div>
                                    <div style={{ fontSize: 11, color: "var(--text-2)", marginTop: 2 }}>
                                        Download credentials now — temporary passwords won't be shown again.
                                    </div>
                                </div>
                                <Btn size="sm" variant="success" icon="⬇" onClick={() => downloadCredentials(importResult.createdAccounts)}>
                                    Credentials CSV
                                </Btn>
                            </div>
                        )}

                        {/* Row errors */}
                        {importResult.errors?.length > 0 && (
                            <div style={{ maxHeight: 160, overflowY: "auto", marginBottom: 16, display: "flex", flexDirection: "column", gap: 4 }}>
                                {importResult.errors.map((err, i) => (
                                    <div key={i} style={{
                                        fontSize: 12, color: "var(--danger)", padding: "6px 10px",
                                        background: "var(--danger-dim)", borderRadius: "var(--radius)",
                                        display: "flex", gap: 8,
                                    }}>
                                        <span style={{ fontWeight: 600, flexShrink: 0 }}>Row {err.row}:</span>
                                        <span>{err.reason}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                            <Btn variant="ghost" onClick={() => { setImportFile(null); setImportResult(null); setImportCreateAccounts(false); }}>
                                Import Another
                            </Btn>
                            <Btn onClick={() => { setShowImport(false); setImportResult(null); setImportCreateAccounts(false); }}>Done</Btn>
                        </div>
                    </>
                )}
            </Modal>
        </div>
    );
}

// ─────────────────────────────────────────────
// SHARED: Import Scores Modal
// ─────────────────────────────────────────────
function ImportScoresModal({ open, onClose, exam, scoreType, effectiveTestMax, effectiveExamMax, onImported }) {
    const [file, setFile] = useState(null);
    const [importing, setImporting] = useState(false);
    const [result, setResult] = useState(null);
    const toast = useToast();
    const fileInputRef = useRef(null);

    // Reset state when modal opens
    useEffect(() => {
        if (open) { setFile(null); setResult(null); setImporting(false); }
    }, [open]);

    const maxScore = scoreType === "CA" ? effectiveTestMax(exam) : effectiveExamMax(exam);

    const handleImport = async () => {
        if (!file || !exam) return;
        setImporting(true);
        setResult(null);
        try {
            const r = scoreType === "CA"
                ? await api.importCaScores(exam.id, file)
                : await api.importScores(exam.id, scoreType, file);
            setResult(r.data ?? r);
            toast.success("Import complete");
            if (onImported) onImported();
        } catch (e) {
            toast.error(e.message ?? "Import failed");
        }
        setImporting(false);
    };

    const templateNote = scoreType === "CA"
        ? "Template columns: Student ID | Student Name | CA1/10 | CA2/20 | CA3/10\nEdit the CA column headers to match your school's actual CA breakdown before distributing to teachers. The numbers after / are the max for that component."
        : "Template columns: Student ID | Student Name | Exam Score\nDo not rename the Exam Score column.";

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Import ${scoreType === "CA" ? "CA" : "Exam"} Scores${exam ? ` — ${exam.subjectName}` : ""}`}
            width={500}
        >
            {!result ? (
                <>
                    {/* Info banner */}
                    <div style={{
                        padding: "12px 14px", background: "var(--bg-2)", borderRadius: "var(--radius)",
                        marginBottom: 18, fontSize: 12, color: "var(--text-2)", lineHeight: 1.7,
                    }}>
                        <div style={{ fontWeight: 600, color: "var(--text)", marginBottom: 6, fontSize: 13 }}>
                            How to import
                        </div>
                        {templateNote.split("\n").map((line, i) => (
                            <div key={i} style={{ marginBottom: i === 0 ? 4 : 0 }}>{line}</div>
                        ))}
                        <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                            Max score for this {scoreType === "CA" ? "CA" : "exam"}: <strong style={{ color: "var(--text)" }}>{maxScore} pts</strong>
                        </div>
                    </div>

                    {/* Download template */}
                    <div style={{ marginBottom: 16 }}>
                        <button
                            onClick={() => scoreType === "CA" ? api.downloadCaTemplate() : api.downloadExamTemplate()}
                            style={{
                                display: "inline-flex", alignItems: "center", gap: 8,
                                padding: "8px 16px", borderRadius: "var(--radius)",
                                border: "1px solid var(--border)", background: "var(--bg-2)",
                                color: "var(--accent)", fontSize: 12, fontWeight: 500,
                                cursor: "pointer", fontFamily: "var(--font-body)",
                                transition: "all .15s",
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background = "var(--accent-dim)"; }}
                            onMouseLeave={e => { e.currentTarget.style.background = "var(--bg-2)"; }}
                        >
                            ⬇ Download Template
                        </button>
                        <span style={{ fontSize: 11, color: "var(--text-3)", marginLeft: 10 }}>
                            Fill this in, then upload below
                        </span>
                    </div>

                    {/* File input */}
                    <div
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                            border: `2px dashed ${file ? "var(--accent)" : "var(--border)"}`,
                            borderRadius: "var(--radius)",
                            padding: "24px 20px",
                            textAlign: "center",
                            cursor: "pointer",
                            background: file ? "var(--accent-dim)" : "var(--bg-2)",
                            transition: "all .15s",
                            marginBottom: 20,
                        }}
                        onDragOver={e => e.preventDefault()}
                        onDrop={e => {
                            e.preventDefault();
                            const dropped = e.dataTransfer.files?.[0];
                            if (dropped) setFile(dropped);
                        }}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            style={{ display: "none" }}
                            onChange={e => setFile(e.target.files?.[0] ?? null)}
                        />
                        {file ? (
                            <>
                                <div style={{ fontSize: 24, marginBottom: 6 }}>📄</div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--accent)" }}>{file.name}</div>
                                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
                                    {(file.size / 1024).toFixed(1)} KB · Click to change
                                </div>
                            </>
                        ) : (
                            <>
                                <div style={{ fontSize: 24, marginBottom: 6 }}>⬆</div>
                                <div style={{ fontSize: 13, color: "var(--text-2)" }}>
                                    Click to choose or drag &amp; drop
                                </div>
                                <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 4 }}>
                                    .xlsx, .xls, or .csv
                                </div>
                            </>
                        )}
                    </div>

                    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
                        <Btn
                            loading={importing}
                            disabled={!file}
                            variant={scoreType === "CA" ? "warn" : "success"}
                            onClick={handleImport}
                        >
                            Upload &amp; Import
                        </Btn>
                    </div>
                </>
            ) : (
                <>
                    {/* Result summary */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
                        {[
                            { label: "Total Rows", value: result.totalRows ?? "—", color: "var(--accent)" },
                            { label: "Imported", value: result.successCount ?? "—", color: "var(--accent-2)" },
                            { label: "Failed", value: result.failureCount ?? "—", color: result.failureCount > 0 ? "var(--danger)" : "var(--text-3)" },
                        ].map((s, i) => (
                            <div key={i} style={{
                                padding: "14px", background: "var(--bg-2)",
                                borderRadius: "var(--radius)", textAlign: "center",
                            }}>
                                <div style={{ fontSize: 26, fontWeight: 800, fontFamily: "var(--font-head)", color: s.color }}>
                                    {s.value}
                                </div>
                                <div style={{ fontSize: 11, color: "var(--text-2)", marginTop: 4 }}>{s.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Per-row errors */}
                    {result.errors?.length > 0 && (
                        <div style={{ marginBottom: 18 }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--danger)", marginBottom: 8 }}>
                                Row errors ({result.errors.length})
                            </div>
                            <div style={{
                                maxHeight: 180, overflowY: "auto",
                                display: "flex", flexDirection: "column", gap: 4,
                            }}>
                                {result.errors.map((err, i) => (
                                    <div key={i} style={{
                                        fontSize: 12, color: "var(--danger)",
                                        padding: "7px 10px",
                                        background: "var(--danger-dim)",
                                        borderRadius: 8,
                                        display: "flex", gap: 8, alignItems: "flex-start",
                                    }}>
                                        <span style={{ fontWeight: 600, flexShrink: 0, color: "var(--danger)" }}>
                                            Row {err.row}:
                                        </span>
                                        <span style={{ color: "var(--text-2)" }}>{err.reason}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {result.failureCount === 0 && (
                        <div style={{
                            padding: "10px 14px", background: "var(--accent-2-dim)",
                            border: "1px solid rgba(52,211,153,.3)", borderRadius: "var(--radius)",
                            fontSize: 13, color: "var(--accent-2)", marginBottom: 18,
                        }}>
                            ✓ All scores imported successfully.
                        </div>
                    )}

                    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                        <Btn variant="ghost" onClick={() => { setFile(null); setResult(null); }}>Import Another</Btn>
                        <Btn onClick={onClose}>Done</Btn>
                    </div>
                </>
            )}
        </Modal>
    );
}


/* =========================================================
   EXAMINATION SPREADSHEET HELPERS
   Place immediately above ExaminationsPage.
   ========================================================= */

const getNormalizedEmail = (email) =>
    String(email || "").trim().toLowerCase();

const parseScoreSpreadsheet = (
    workbook,
    enrolledStudents,
    caWeight,
    examWeight
) => {
    const sheet = workbook.Sheets[workbook.SheetNames[0]];

    if (!sheet) {
        throw new Error("The spreadsheet is empty.");
    }

    const rows = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: "",
        raw: true,
    });

    if (rows.length < 2) {
        throw new Error("The spreadsheet contains no student scores.");
    }

    const headers = rows[0].map(h => String(h ?? "").trim());

    const emailIndex = headers.findIndex(
        h => /^student\s*email$/i.test(h)
    );

    if (emailIndex === -1) {
        throw new Error('Missing required "Student Email" column.');
    }

    const caColumns = [];
    let examColumn = null;

    headers.forEach((header, index) => {
        const match = header.match(
            /^(.+?)\s*\/\s*(\d+(?:\.\d+)?)$/
        );

        if (!match) return;

        const name = match[1].trim();
        const maxScore = Number(match[2]);

        if (!Number.isFinite(maxScore) || maxScore <= 0) {
            throw new Error(`Invalid maximum score in "${header}".`);
        }

        if (/^exam$/i.test(name)) {
            if (examColumn) {
                throw new Error("Only one Exam column is allowed.");
            }

            examColumn = { index, name, maxScore };
        } else {
            caColumns.push({ index, name, maxScore });
        }
    });

    if (!caColumns.length) {
        throw new Error("At least one CA assessment column is required.");
    }

    if (!examColumn) {
        throw new Error('Missing examination column. Expected "Exam /60".');
    }

    const totalCAMax = caColumns.reduce(
        (total, col) => total + col.maxScore,
        0
    );

    if (!Number.isFinite(totalCAMax) || totalCAMax <= 0) {
        throw new Error("Invalid total CA assessment score.");
    }

    const studentMap = new Map();

    enrolledStudents.forEach(student => {
        const email = getNormalizedEmail(student.email);

        if (!email) {
            throw new Error(
                `An enrolled student has no email address (student ID: ${student.id}).`
            );
        }

        if (studentMap.has(email)) {
            throw new Error(`Duplicate enrolled student email: ${email}`);
        }

        studentMap.set(email, student);
    });

    const seenEmails = new Set();
    const results = [];

    rows.slice(1).forEach((row, index) => {
        const rowNumber = index + 2;

        const email = getNormalizedEmail(row[emailIndex]);

        // Ignore completely empty spreadsheet rows.
        if (!email && row.every(value => value === "" || value == null)) {
            return;
        }

        if (!email) {
            throw new Error(`Missing student email on row ${rowNumber}.`);
        }

        if (seenEmails.has(email)) {
            throw new Error(
                `Duplicate email "${email}" on row ${rowNumber}.`
            );
        }

        seenEmails.add(email);

        if (!studentMap.has(email)) {
            throw new Error(
                `${email} is not enrolled in this subject (row ${rowNumber}).`
            );
        }

        const readScore = column => {
            const value = row[column.index];

            if (value === "" || value == null) {
                throw new Error(
                    `Missing ${column.name} score for ${email} (row ${rowNumber}).`
                );
            }

            const score = Number(value);

            if (
                !Number.isFinite(score) ||
                score < 0 ||
                score > column.maxScore
            ) {
                throw new Error(
                    `Invalid ${column.name} score for ${email}. ` +
                    `Expected a value between 0 and ${column.maxScore} (row ${rowNumber}).`
                );
            }

            return score;
        };

        const rawCA = caColumns.reduce(
            (total, column) => total + readScore(column),
            0
        );

        const rawExam = readScore(examColumn);

        // Convert raw CA scores into the school's configured CA distribution.
        const normalizedCA = Number(
            ((rawCA / totalCAMax) * caWeight).toFixed(2)
        );

        // Normalize examination score to the configured examination weight.
        const normalizedExam = Number(
            ((rawExam / examColumn.maxScore) * examWeight).toFixed(2)
        );

        results.push({
            email,
            studentId: studentMap.get(email).id,
            caScore: normalizedCA,
            examScore: normalizedExam,
            rawCA,
            totalCAMax,
            rawExam,
            examMax: examColumn.maxScore,
        });
    });

    if (!results.length) {
        throw new Error("No valid student records were found.");
    }

    // Require every enrolled student to appear exactly once.
    const missingEmails = [...studentMap.keys()].filter(
        email => !seenEmails.has(email)
    );

    if (missingEmails.length) {
        const preview = missingEmails.slice(0, 5).join(", ");

        throw new Error(
            `${missingEmails.length} enrolled student(s) are missing from the spreadsheet: ` +
            preview +
            (missingEmails.length > 5 ? "..." : "")
        );
    }

    return {
        entries: results,
        caColumns,
        examColumn,
        totalCAMax,
    };
};


/* =========================================================
   EXAMINATIONS PAGE
   ========================================================= */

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

    const [scoreConfig, setScoreConfig] = useState({
        caWeight: 40,
        examWeight: 60,
    });

    const [showCreate, setShowCreate] = useState(false);
    const [creating, setCreating] = useState(false);

    const [examForm, setExamForm] = useState({
        termId: "",
        classSubjectId: "",
        examDate: "",
        examStartTime: "",
        durationMinutes: "",
        testMaxScore: "",
        examMaxScore: "",
    });

    // Existing manual entry state.
    const [showBulkResults, setShowBulkResults] = useState(null);
    const [showBulkTestScores, setShowBulkTestScores] = useState(null);

    const [students, setStudents] = useState([]);
    const [scores, setScores] = useState({});
    const [testScores, setTestScores] = useState({});

    const [existingResultIds, setExistingResultIds] = useState({});
    const [existingTestScoreIds, setExistingTestScoreIds] = useState({});

    const [submitting, setSubmitting] = useState(false);

    const [showEdit, setShowEdit] = useState(null);

    const [editForm, setEditForm] = useState({
        examDate: "",
        examStartTime: "",
        durationMinutes: "",
        testMaxScore: "",
        examMaxScore: "",
    });

    const [editing, setEditing] = useState(false);

    const [loadingStudents, setLoadingStudents] = useState(false);
    const [loadingClassSessions, setLoadingClassSessions] = useState(false);
    const [loadingTerms, setLoadingTerms] = useState(false);

    // Combined spreadsheet upload.
    const [showCombinedImport, setShowCombinedImport] = useState(null);
    const [combinedFile, setCombinedFile] = useState(null);
    const [combinedPreview, setCombinedPreview] = useState(null);
    const [preparingImport, setPreparingImport] = useState(false);

    const [importProgress, setImportProgress] = useState("");
    const [importErrors, setImportErrors] = useState([]);

    const combinedFileInputRef = useRef(null);

    const toast = useToast();


    /* =====================================================
       INITIAL DATA
       ===================================================== */

    useEffect(() => {
        let mounted = true;

        Promise.all([
            api.getSessions(),
            api.getScoreConfig().catch(() => ({
                data: {
                    caWeight: 40,
                    examWeight: 60,
                },
            })),
        ])
            .then(([sessionRes, configRes]) => {
                if (!mounted) return;

                setSessions(sessionRes.data || []);

                if (configRes.data) {
                    setScoreConfig({
                        caWeight: Number(configRes.data.caWeight ?? 40),
                        examWeight: Number(configRes.data.examWeight ?? 60),
                    });
                }
            })
            .catch(() => {
                if (mounted) {
                    toast.error("Failed to load examination configuration.");
                }
            });

        return () => {
            mounted = false;
        };
    }, []);


    /* =====================================================
       EFFECTIVE SCORE WEIGHTS
       ===================================================== */

    const effectiveTestMax = exam =>
        Number(exam?.testMaxScore ?? scoreConfig.caWeight ?? 40);

    const effectiveExamMax = exam =>
        Number(exam?.examMaxScore ?? scoreConfig.examWeight ?? 60);


    /* =====================================================
       SESSION / CLASS / TERM SELECTION
       ===================================================== */

    const handleSelectSession = async sessionId => {
        setSelectedSession(sessionId);

        setSelectedCS("");
        setSelectedTerm("");

        setExams([]);
        setClassSessions([]);
        setTerms([]);
        setClassSubjects([]);

        if (!sessionId) return;

        setLoadingClassSessions(true);

        try {
            const response = await api.getClassSessions(sessionId);
            setClassSessions(response.data || []);
        } catch {
            toast.error("Failed to load classes.");
        } finally {
            setLoadingClassSessions(false);
        }
    };


    const handleSelectCS = async csId => {
        setSelectedCS(csId);

        setSelectedTerm("");
        setExams([]);
        setStudents([]);

        setTerms([]);
        setClassSubjects([]);

        if (!csId) return;

        setLoadingTerms(true);

        try {
            const [termRes, subjectRes] = await Promise.all([
                api.getTerms(csId),
                api.getClassSubjects(csId),
            ]);

            setTerms(termRes.data || []);
            setClassSubjects(subjectRes.data || []);
        } catch {
            toast.error("Failed to load class subjects and terms.");
        } finally {
            setLoadingTerms(false);
        }
    };


    const handleSelectTerm = async termId => {
        setSelectedTerm(termId);

        setExams([]);

        if (!termId) return;

        setLoading(true);

        try {
            const response = await api.getExaminationsByTerm(termId);
            setExams(response.data || []);
        } catch {
            toast.error("Failed to load examinations.");
        } finally {
            setLoading(false);
        }
    };


    /* =====================================================
       CREATE EXAMINATION
       ===================================================== */

    const handleCreateExam = async () => {
        if (!examForm.termId || !examForm.classSubjectId) {
            toast.warn("Select a subject.");
            return;
        }

        setCreating(true);

        try {
            const payload = {
                termId: parseInt(examForm.termId, 10),
                classSubjectId: parseInt(examForm.classSubjectId, 10),
            };

            if (examForm.examDate) {
                payload.examDate = examForm.examDate;
            }

            if (examForm.examStartTime) {
                payload.examStartTime = examForm.examStartTime;
            }

            if (examForm.durationMinutes) {
                payload.durationMinutes = parseInt(
                    examForm.durationMinutes,
                    10
                );
            }

            if (examForm.testMaxScore !== "") {
                payload.testMaxScore = parseFloat(examForm.testMaxScore);
            }

            if (examForm.examMaxScore !== "") {
                payload.examMaxScore = parseFloat(examForm.examMaxScore);
            }

            await api.createExamination(payload);

            toast.success("Examination created.");

            setShowCreate(false);

            if (selectedTerm) {
                await handleSelectTerm(selectedTerm);
            }
        } catch (error) {
            toast.error(error.message || "Failed to create examination.");
        } finally {
            setCreating(false);
        }
    };


    /* =====================================================
       UPDATE EXAMINATION
       ===================================================== */

    const handleUpdateExam = async () => {
        if (!showEdit) return;

        setEditing(true);

        try {
            const payload = {};

            if (editForm.examDate) {
                payload.examDate = editForm.examDate;
            }

            if (editForm.examStartTime) {
                payload.examStartTime = editForm.examStartTime;
            }

            if (editForm.durationMinutes) {
                payload.durationMinutes = parseInt(
                    editForm.durationMinutes,
                    10
                );
            }

            if (editForm.testMaxScore !== "") {
                payload.testMaxScore = parseFloat(editForm.testMaxScore);
            }

            if (editForm.examMaxScore !== "") {
                payload.examMaxScore = parseFloat(editForm.examMaxScore);
            }

            await api.updateExamination(showEdit.id, payload);

            toast.success("Examination updated.");

            setShowEdit(null);

            if (selectedTerm) {
                await handleSelectTerm(selectedTerm);
            }
        } catch (error) {
            toast.error(error.message || "Failed to update examination.");
        } finally {
            setEditing(false);
        }
    };


    /* =====================================================
       OPEN MANUAL EXAM RESULTS
       ===================================================== */

    const handleOpenBulk = async exam => {
        setShowBulkResults(exam);

        setScores({});
        setExistingResultIds({});

        setLoadingStudents(true);

        try {
            const [studentsRes, existingRes] = await Promise.all([
                api.getStudentsBySubject(exam.classSubjectId),
                api.getExistingScores(exam.id),
            ]);

            const enrolled = studentsRes.data || [];

            const examScores = existingRes.data?.examScores || {};
            const resultIds = existingRes.data?.resultIds || {};

            const normalizedIds = Object.fromEntries(
                Object.entries(resultIds).map(([key, value]) => [
                    String(key),
                    value,
                ])
            );

            const normalizedScores = Object.fromEntries(
                Object.entries(examScores).map(([key, value]) => [
                    String(key),
                    value,
                ])
            );

            setStudents(enrolled);
            setExistingResultIds(normalizedIds);

            const initial = {};

            enrolled.forEach(student => {
                const value = normalizedScores[String(student.id)];

                initial[student.id] =
                    value != null ? String(value) : "";
            });

            setScores(initial);
        } catch {
            toast.error("Failed to load enrolled students.");
        } finally {
            setLoadingStudents(false);
        }
    };


    /* =====================================================
       OPEN MANUAL CA ENTRY
       ===================================================== */

    const handleOpenBulkTestScores = async exam => {
        setShowBulkTestScores(exam);

        setTestScores({});
        setExistingTestScoreIds({});

        setLoadingStudents(true);

        try {
            const [studentsRes, existingRes] = await Promise.all([
                api.getStudentsBySubject(exam.classSubjectId),
                api.getExistingScores(exam.id),
            ]);

            const enrolled = studentsRes.data || [];

            const caScores = existingRes.data?.testScores || {};
            const testScoreIds = existingRes.data?.testScoreIds || {};

            const normalizedIds = Object.fromEntries(
                Object.entries(testScoreIds).map(([key, value]) => [
                    String(key),
                    value,
                ])
            );

            const normalizedScores = Object.fromEntries(
                Object.entries(caScores).map(([key, value]) => [
                    String(key),
                    value,
                ])
            );

            setStudents(enrolled);
            setExistingTestScoreIds(normalizedIds);

            const initial = {};

            enrolled.forEach(student => {
                const value = normalizedScores[String(student.id)];

                initial[student.id] =
                    value != null ? String(value) : "";
            });

            setTestScores(initial);
        } catch {
            toast.error("Failed to load enrolled students.");
        } finally {
            setLoadingStudents(false);
        }
    };


    /* =====================================================
       MANUAL EXAM RESULTS SUBMISSION
       ===================================================== */

    const handleBulkSubmit = async () => {
        if (!showBulkResults) return;

        const entries = Object.entries(scores).filter(
            ([, value]) =>
                value !== "" &&
                Number.isFinite(Number(value))
        );

        if (!entries.length) {
            toast.warn("Enter at least one examination score.");
            return;
        }

        const max = effectiveExamMax(showBulkResults);

        const invalid = entries.find(
            ([, value]) => Number(value) < 0 || Number(value) > max
        );

        if (invalid) {
            toast.error(`Examination scores must be between 0 and ${max}.`);
            return;
        }

        setSubmitting(true);

        try {
            const updates = entries.filter(
                ([studentId]) =>
                    existingResultIds[String(studentId)] != null
            );

            const inserts = entries.filter(
                ([studentId]) =>
                    existingResultIds[String(studentId)] == null
            );

            const operations = [
                ...updates.map(([studentId, score]) =>
                    api.updateResult(
                        existingResultIds[String(studentId)],
                        { score: Number(score) }
                    )
                ),
            ];

            if (inserts.length) {
                operations.push(
                    api.bulkRecordResults(
                        showBulkResults.id,
                        inserts.map(([studentId, score]) => ({
                            studentId: parseInt(studentId, 10),
                            score: Number(score),
                        }))
                    )
                );
            }

            await Promise.all(operations);

            toast.success(
                `${entries.length} examination result(s) saved successfully.`
            );

            setShowBulkResults(null);

            if (selectedTerm) {
                await handleSelectTerm(selectedTerm);
            }
        } catch (error) {
            toast.error(
                error.message ||
                "Some examination results could not be saved."
            );
        } finally {
            setSubmitting(false);
        }
    };


    /* =====================================================
       MANUAL CA SUBMISSION
       ===================================================== */

    const handleBulkTestScoreSubmit = async () => {
        if (!showBulkTestScores) return;

        const entries = Object.entries(testScores).filter(
            ([, value]) =>
                value !== "" &&
                Number.isFinite(Number(value))
        );

        if (!entries.length) {
            toast.warn("Enter at least one CA score.");
            return;
        }

        const max = effectiveTestMax(showBulkTestScores);

        const invalid = entries.find(
            ([, value]) => Number(value) < 0 || Number(value) > max
        );

        if (invalid) {
            toast.error(`CA scores must be between 0 and ${max}.`);
            return;
        }

        setSubmitting(true);

        try {
            const updates = entries.filter(
                ([studentId]) =>
                    existingTestScoreIds[String(studentId)] != null
            );

            const inserts = entries.filter(
                ([studentId]) =>
                    existingTestScoreIds[String(studentId)] == null
            );

            const operations = [
                ...updates.map(([studentId, score]) =>
                    api.updateTestScore(
                        existingTestScoreIds[String(studentId)],
                        { score: Number(score) }
                    )
                ),
            ];

            if (inserts.length) {
                operations.push(
                    api.bulkRecordTestScores(
                        showBulkTestScores.id,
                        inserts.map(([studentId, score]) => ({
                            studentId: parseInt(studentId, 10),
                            score: Number(score),
                        }))
                    )
                );
            }

            await Promise.all(operations);

            toast.success(
                `${entries.length} CA score(s) saved successfully.`
            );

            setShowBulkTestScores(null);

            if (selectedTerm) {
                await handleSelectTerm(selectedTerm);
            }
        } catch (error) {
            toast.error(
                error.message || "Some CA scores could not be saved."
            );
        } finally {
            setSubmitting(false);
        }
    };


    /* =====================================================
       COMBINED IMPORT: RESET STATE
       ===================================================== */

    const resetCombinedImport = () => {
        setCombinedFile(null);
        setCombinedPreview(null);
        setImportProgress("");
        setImportErrors([]);

        if (combinedFileInputRef.current) {
            combinedFileInputRef.current.value = "";
        }
    };


    const closeCombinedImport = () => {
        if (submitting || preparingImport) return;

        setShowCombinedImport(null);
        resetCombinedImport();
    };


    /* =====================================================
       COMBINED IMPORT: OPEN
       ===================================================== */

    const handleOpenCombinedImport = exam => {
        resetCombinedImport();
        setShowCombinedImport(exam);
    };


    /* =====================================================
       COMBINED IMPORT: DOWNLOAD TEMPLATE
       ===================================================== */

    const handleDownloadCombinedTemplate = async () => {
        if (!showCombinedImport) return;

        try {
            setPreparingImport(true);

            const response = await api.getStudentsBySubject(
                showCombinedImport.classSubjectId
            );

            const enrolled = response.data || [];

            if (!enrolled.length) {
                throw new Error("No students are enrolled in this subject.");
            }

            const studentsWithoutEmail = enrolled.filter(
                student => !getNormalizedEmail(student.email)
            );

            if (studentsWithoutEmail.length) {
                throw new Error(
                    `${studentsWithoutEmail.length} enrolled student(s) have no email address.`
                );
            }

            const emails = enrolled.map(student => [
                getNormalizedEmail(student.email),
            ]);

            const headers = [
                "Student Email",
                "CA1 /10",
                "CA2 /10",
                "CA3 /10",
                `Exam /${effectiveExamMax(showCombinedImport)}`,
            ];

            const worksheet = XLSX.utils.aoa_to_sheet([
                headers,
                ...emails.map(email => [...email, "", "", "", ""]),
            ]);

            worksheet["!cols"] = [
                { wch: 32 },
                { wch: 14 },
                { wch: 14 },
                { wch: 14 },
                { wch: 18 },
            ];

            worksheet["!freeze"] = {
                xSplit: 1,
                ySplit: 1,
                topLeftCell: "B2",
                activePane: "bottomRight",
                state: "frozen",
            };

            const workbook = XLSX.utils.book_new();

            XLSX.utils.book_append_sheet(
                workbook,
                worksheet,
                "Student Scores"
            );

            XLSX.writeFile(
                workbook,
                `${String(showCombinedImport.subjectName || "Subject")
                    .replace(/[^a-z0-9-_]/gi, "_")}_Scores_Template.xlsx`
            );

            toast.success(
                "Spreadsheet template downloaded. Edit the CA headers to match your assessment structure."
            );
        } catch (error) {
            toast.error(error.message || "Failed to download template.");
        } finally {
            setPreparingImport(false);
        }
    };


    /* =====================================================
       COMBINED IMPORT: PREPARE AND VALIDATE
       ===================================================== */

    const handlePrepareCombinedImport = async file => {
        if (!file || !showCombinedImport) return;

        const extension = file.name.split(".").pop()?.toLowerCase();

        if (!["xlsx", "xls", "csv"].includes(extension)) {
            toast.error("Upload an Excel or CSV spreadsheet.");
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            toast.error("File size must not exceed 10 MB.");
            return;
        }

        setCombinedFile(file);
        setCombinedPreview(null);
        setImportErrors([]);

        setPreparingImport(true);

        try {
            // Retrieve the complete enrolled student list.
            const studentsRes = await api.getStudentsBySubject(
                showCombinedImport.classSubjectId
            );

            const enrolled = studentsRes.data || [];

            if (!enrolled.length) {
                throw new Error("No students are enrolled in this subject.");
            }

            // Read workbook.
            const buffer = await file.arrayBuffer();

            const workbook = XLSX.read(buffer, {
                type: "array",
                cellDates: false,
            });

            // Validate all records and calculate normalized scores.
            const parsed = parseScoreSpreadsheet(
                workbook,
                enrolled,
                effectiveTestMax(showCombinedImport),
                effectiveExamMax(showCombinedImport)
            );

            setCombinedPreview({
                ...parsed,
                students: enrolled,
                fileName: file.name,
            });

            toast.success(
                `${parsed.entries.length} student records validated successfully.`
            );
        } catch (error) {
            setCombinedPreview(null);

            setImportErrors([error.message || "Spreadsheet validation failed."]);

            toast.error(
                error.message || "Spreadsheet validation failed."
            );
        } finally {
            setPreparingImport(false);
        }
    };


    /* =====================================================
       COMBINED IMPORT: SAFE PERSISTENCE
       ===================================================== */

    const persistScoreBatch = async (
        exam,
        entries,
        scoreType
    ) => {
        /*
         * Always fetch fresh IDs before persisting.
         *
         * This is important for retries: if a previous upload
         * partially completed, records already created will be
         * identified and updated instead of inserted again.
         */

        const existingRes = await api.getExistingScores(exam.id);

        const idMap = scoreType === "CA"
            ? existingRes.data?.testScoreIds || {}
            : existingRes.data?.resultIds || {};

        const updates = [];
        const inserts = [];

        entries.forEach(entry => {
            const studentId = Number(entry.studentId);

            const score = scoreType === "CA"
                ? entry.caScore
                : entry.examScore;

            const existingId = idMap[String(studentId)];

            if (existingId != null) {
                updates.push({
                    id: existingId,
                    score,
                });
            } else {
                inserts.push({
                    studentId,
                    score,
                });
            }
        });

        /*
         * Process updates in small batches to avoid flooding
         * the API with hundreds of simultaneous requests.
         */

        const updateBatchSize = 10;

        let updatedCount = 0;

        for (
            let i = 0;
            i < updates.length;
            i += updateBatchSize
        ) {
            const batch = updates.slice(i, i + updateBatchSize);

            const settled = await Promise.allSettled(
                batch.map(item =>
                    scoreType === "CA"
                        ? api.updateTestScore(item.id, {
                            score: item.score,
                        })
                        : api.updateResult(item.id, {
                            score: item.score,
                        })
                )
            );

            const failed = settled.filter(
                result => result.status === "rejected"
            );

            if (failed.length) {
                throw new Error(
                    `${scoreType}: ${failed.length} existing score update(s) failed. ` +
                    `The upload is incomplete. Please retry.`
                );
            }

            updatedCount += batch.length;
        }

        /*
         * Insert new records using the existing bulk APIs.
         */

        let insertedCount = 0;

        if (inserts.length) {
            if (scoreType === "CA") {
                await api.bulkRecordTestScores(
                    exam.id,
                    inserts
                );
            } else {
                await api.bulkRecordResults(
                    exam.id,
                    inserts
                );
            }

            insertedCount = inserts.length;
        }

        return {
            total: entries.length,
            updated: updatedCount,
            inserted: insertedCount,
        };
    };


    /* =====================================================
       COMBINED IMPORT: SUBMIT
       ===================================================== */

    const handleCombinedImport = async () => {
        if (!showCombinedImport || !combinedPreview) {
            toast.warn("Prepare and validate a spreadsheet first.");
            return;
        }

        const exam = showCombinedImport;
        const entries = combinedPreview.entries;

        setSubmitting(true);
        setImportErrors([]);

        let caSaved = false;
        let examSaved = false;

        try {
            /*
             * PHASE 1: SAVE CA SCORES
             *
             * CA is saved first because it is the first
             * component of the combined upload.
             */

            setImportProgress("Saving normalized CA scores...");

            const caResult = await persistScoreBatch(
                exam,
                entries,
                "CA"
            );

            caSaved = true;

            /*
             * PHASE 2: SAVE EXAMINATION RESULTS
             *
             * This phase only begins after CA persistence
             * has completed successfully.
             */

            setImportProgress("Saving examination scores...");

            const examResult = await persistScoreBatch(
                exam,
                entries,
                "EXAM"
            );

            examSaved = true;

            /*
             * PHASE 3: SUCCESS
             */

            setImportProgress("Refreshing examination records...");

            toast.success(
                `Upload completed! ${entries.length} students processed.`
            );

            setShowCombinedImport(null);
            resetCombinedImport();

            if (selectedTerm) {
                await handleSelectTerm(selectedTerm);
            }

        } catch (error) {
            const message = error.message || "Score upload failed.";

            setImportErrors([message]);

            if (caSaved && !examSaved) {
                toast.error(
                    "CA scores were saved, but examination scores were not fully saved. " +
                    "You can safely retry the same spreadsheet."
                );
            } else {
                toast.error(message);
            }
        } finally {
            setImportProgress("");
            setSubmitting(false);
        }
    };


    /* =====================================================
       RENDER
       ===================================================== */

    return (
        <div className="fade-up">

            <SectionHeader
                title="Examinations"
                subtitle="Create examinations and record student results"
            />

            {/* SESSION / CLASS / TERM SELECTION */}

            <Card style={{ marginBottom: 18 }}>
                <div
                    className="grid-3col"
                    style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr 1fr",
                        gap: 12,
                    }}
                >
                    <Select
                        label="Session"
                        value={selectedSession}
                        onChange={e => handleSelectSession(e.target.value)}
                    >
                        <option value="">Select session</option>

                        {sessions.map(session => (
                            <option
                                key={session.id}
                                value={session.id}
                            >
                                {session.sessionName}
                            </option>
                        ))}
                    </Select>

                    {loadingClassSessions ? (
                        <SelectLoader label="Class" />
                    ) : (
                        <Select
                            label="Class"
                            value={selectedCS}
                            onChange={e => handleSelectCS(e.target.value)}
                            disabled={!selectedSession}
                        >
                            <option value="">Select class</option>

                            {classSessions.map(classSession => (
                                <option
                                    key={classSession.id}
                                    value={classSession.id}
                                >
                                    {classSession.className}
                                </option>
                            ))}
                        </Select>
                    )}

                    {loadingTerms ? (
                        <SelectLoader label="Term" />
                    ) : (
                        <Select
                            label="Term"
                            value={selectedTerm}
                            onChange={e => handleSelectTerm(e.target.value)}
                            disabled={!selectedCS}
                        >
                            <option value="">Select term</option>

                            {terms.map(term => (
                                <option
                                    key={term.id}
                                    value={term.id}
                                >
                                    Term {term.termNumber}
                                </option>
                            ))}
                        </Select>
                    )}
                </div>
            </Card>


            {/* SCHOOL SCORE CONFIGURATION */}

            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 12,
                    flexWrap: "wrap",
                }}
            >
                <Badge color="blue">
                    CA: {scoreConfig.caWeight} pts
                </Badge>

                <Badge color="purple">
                    Exam: {scoreConfig.examWeight} pts
                </Badge>
            </div>


            {/* EXAMINATION TABLE */}

            {selectedTerm && (
                <div className="fade-up-1">

                    <div
                        style={{
                            display: "flex",
                            justifyContent: "flex-end",
                            marginBottom: 10,
                        }}
                    >
                        <Btn
                            onClick={() => {
                                setShowCreate(true);

                                setExamForm({
                                    termId: selectedTerm,
                                    classSubjectId: "",
                                    examDate: "",
                                    examStartTime: "",
                                    durationMinutes: "",
                                    testMaxScore: "",
                                    examMaxScore: "",
                                });
                            }}
                            size="sm"
                            icon="+"
                        >
                            Create Examination
                        </Btn>
                    </div>

                    <Card>
                        <Table
                            loading={loading}
                            columns={[
                                {
                                    label: "Subject",
                                    render: row => (
                                        <span style={{ fontWeight: 600 }}>
                                            {row.subjectName}
                                        </span>
                                    ),
                                },
                                {
                                    label: "Term",
                                    render: row =>
                                        row.termNumber
                                            ? (
                                                <Badge color="blue">
                                                    Term {row.termNumber}
                                                </Badge>
                                            )
                                            : "—",
                                },
                                {
                                    label: "Exam Date",
                                    render: row =>
                                        row.examDate
                                            ? new Date(row.examDate).toLocaleDateString()
                                            : (
                                                <span style={{ color: "var(--text-3)" }}>
                                                    TBD
                                                </span>
                                            ),
                                },
                                {
                                    label: "CA / Exam",
                                    render: row => (
                                        <span
                                            style={{
                                                fontSize: 11,
                                                color: "var(--text-2)",
                                            }}
                                        >
                                            {effectiveTestMax(row)} / {effectiveExamMax(row)}
                                        </span>
                                    ),
                                },
                                {
                                    label: "Actions",
                                    render: row => (
                                        <div
                                            style={{
                                                display: "flex",
                                                gap: 6,
                                                flexWrap: "wrap",
                                            }}
                                        >
                                            <Btn
                                                size="sm"
                                                variant="warn"
                                                onClick={() =>
                                                    handleOpenBulkTestScores(row)
                                                }
                                            >
                                                CA Scores
                                            </Btn>

                                            <Btn
                                                size="sm"
                                                variant="success"
                                                onClick={() =>
                                                    handleOpenBulk(row)
                                                }
                                            >
                                                Exam Results
                                            </Btn>

                                            <Btn
                                                size="sm"
                                                variant="primary"
                                                icon="⬆"
                                                onClick={() =>
                                                    handleOpenCombinedImport(row)
                                                }
                                            >
                                                Upload Scores
                                            </Btn>

                                            <Btn
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => {
                                                    setShowEdit(row);

                                                    setEditForm({
                                                        examDate: row.examDate || "",
                                                        examStartTime: "",
                                                        durationMinutes: "",
                                                        testMaxScore: effectiveTestMax(row),
                                                        examMaxScore: effectiveExamMax(row),
                                                    });
                                                }}
                                            >
                                                Edit
                                            </Btn>
                                        </div>
                                    ),
                                },
                            ]}
                            data={exams}
                            emptyMsg="No examinations created for this term"
                        />
                    </Card>
                </div>
            )}


            {/* =================================================
                COMBINED CA + EXAM SPREADSHEET IMPORT
               ================================================= */}

            <Modal
                open={!!showCombinedImport}
                onClose={closeCombinedImport}
                title={`Upload Scores: ${showCombinedImport?.subjectName || ""}`}
                width={580}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 16,
                    }}
                >

                    {/* INFORMATION */}

                    <div
                        style={{
                            padding: 14,
                            background: "var(--accent-dim)",
                            border: "1px solid rgba(79,142,247,.2)",
                            borderRadius: "var(--radius)",
                        }}
                    >
                        <div
                            style={{
                                fontWeight: 700,
                                fontSize: 14,
                                marginBottom: 6,
                            }}
                        >
                            One upload. All student scores.
                        </div>

                        <div
                            style={{
                                fontSize: 12,
                                color: "var(--text-2)",
                                lineHeight: 1.7,
                            }}
                        >
                            Upload a single spreadsheet containing every
                            student's email, all continuous assessment scores,
                            and the examination score for this subject.
                            Both CA and examination records will be saved
                            automatically.
                        </div>
                    </div>


                    {/* SCORE CONFIGURATION */}

                    <div
                        style={{
                            display: "flex",
                            gap: 8,
                            flexWrap: "wrap",
                        }}
                    >
                        <Badge color="blue">
                            CA weight: {effectiveTestMax(showCombinedImport)}
                        </Badge>

                        <Badge color="purple">
                            Exam weight: {effectiveExamMax(showCombinedImport)}
                        </Badge>
                    </div>


                    {/* TEMPLATE DOWNLOAD */}

                    <div
                        style={{
                            padding: 14,
                            background: "var(--bg-2)",
                            borderRadius: "var(--radius)",
                            border: "1px solid var(--border)",
                        }}
                    >
                        <div
                            style={{
                                fontWeight: 600,
                                marginBottom: 5,
                            }}
                        >
                            Step 1: Download the spreadsheet template
                        </div>

                        <div
                            style={{
                                fontSize: 12,
                                color: "var(--text-2)",
                                marginBottom: 12,
                            }}
                        >
                            The template automatically includes all enrolled
                            students' email addresses. No student names or
                            IDs need to be entered.
                        </div>

                        <Btn
                            size="sm"
                            variant="secondary"
                            loading={preparingImport}
                            disabled={submitting}
                            onClick={handleDownloadCombinedTemplate}
                            icon="⬇"
                        >
                            Download Excel Template
                        </Btn>
                    </div>


                    {/* SPREADSHEET FORMAT */}

                    <div
                        style={{
                            padding: 14,
                            background: "var(--bg-2)",
                            borderRadius: "var(--radius)",
                            border: "1px solid var(--border)",
                        }}
                    >
                        <div
                            style={{
                                fontWeight: 600,
                                marginBottom: 8,
                            }}
                        >
                            Step 2: Fill in student scores
                        </div>

                        <div
                            style={{
                                fontSize: 12,
                                color: "var(--text-2)",
                                lineHeight: 1.8,
                            }}
                        >
                            Example spreadsheet columns:

                            <div
                                style={{
                                    overflowX: "auto",
                                    marginTop: 8,
                                }}
                            >
                                <table
                                    style={{
                                        width: "100%",
                                        borderCollapse: "collapse",
                                        fontSize: 11,
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    <thead>
                                        <tr>
                                            {[
                                                "Student Email",
                                                "CA1 /5",
                                                "CA2 /10",
                                                "CA3 /5",
                                                "Exam /60",
                                            ].map(header => (
                                                <th
                                                    key={header}
                                                    style={{
                                                        padding: "8px 10px",
                                                        textAlign: "left",
                                                        background: "var(--bg-3)",
                                                        border: "1px solid var(--border)",
                                                        color: "var(--text)",
                                                    }}
                                                >
                                                    {header}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>

                                    <tbody>
                                        <tr>
                                            {[
                                                "student@email.com",
                                                "5",
                                                "9",
                                                "5",
                                                "52",
                                            ].map((value, index) => (
                                                <td
                                                    key={index}
                                                    style={{
                                                        padding: "8px 10px",
                                                        border: "1px solid var(--border)",
                                                        color: "var(--text-2)",
                                                    }}
                                                >
                                                    {value}
                                                </td>
                                            ))}
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <div style={{ marginTop: 10 }}>
                                <strong>Important:</strong> The numbers
                                following the slash define the maximum score
                                for that assessment. You can add, remove or
                                rename CA columns, provided their headers
                                follow the same format.
                            </div>
                        </div>
                    </div>


                    {/* FILE UPLOAD */}

                    <div>
                        <div
                            style={{
                                fontWeight: 600,
                                fontSize: 13,
                                marginBottom: 8,
                            }}
                        >
                            Step 3: Upload completed spreadsheet
                        </div>

                        <input
                            ref={combinedFileInputRef}
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            disabled={submitting || preparingImport}
                            onChange={e => {
                                const file = e.target.files?.[0];

                                if (file) {
                                    handlePrepareCombinedImport(file);
                                }
                            }}
                            style={{
                                width: "100%",
                                padding: 12,
                                background: "var(--bg-2)",
                                border: "1px dashed var(--border-strong)",
                                borderRadius: "var(--radius)",
                                color: "var(--text-2)",
                                fontSize: 12,
                            }}
                        />

                        {combinedFile && (
                            <div
                                style={{
                                    marginTop: 8,
                                    fontSize: 12,
                                    color: "var(--text-2)",
                                }}
                            >
                                Selected file: <strong>{combinedFile.name}</strong>
                            </div>
                        )}
                    </div>


                    {/* VALIDATION LOADER */}

                    {preparingImport && (
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                                padding: 12,
                                background: "var(--bg-2)",
                                borderRadius: "var(--radius)",
                                fontSize: 12,
                                color: "var(--text-2)",
                            }}
                        >
                            <Spinner size={16} />

                            Validating student emails and scores...
                        </div>
                    )}


                    {/* VALIDATION ERRORS */}

                    {importErrors.length > 0 && (
                        <div
                            style={{
                                padding: 12,
                                background: "var(--danger-dim)",
                                border: "1px solid rgba(244,63,94,.25)",
                                borderRadius: "var(--radius)",
                            }}
                        >
                            <div
                                style={{
                                    fontSize: 13,
                                    fontWeight: 600,
                                    color: "var(--danger)",
                                    marginBottom: 6,
                                }}
                            >
                                Upload validation / persistence issue
                            </div>

                            {importErrors.map((error, index) => (
                                <div
                                    key={index}
                                    style={{
                                        fontSize: 12,
                                        color: "var(--text-2)",
                                    }}
                                >
                                    {error}
                                </div>
                            ))}
                        </div>
                    )}


                    {/* PREVIEW */}

                    {combinedPreview && (
                        <div
                            style={{
                                padding: 14,
                                background: "var(--accent-2-dim)",
                                border: "1px solid rgba(52,211,153,.25)",
                                borderRadius: "var(--radius)",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    marginBottom: 12,
                                    gap: 8,
                                }}
                            >
                                <div style={{ fontWeight: 700 }}>
                                    Spreadsheet validated
                                </div>

                                <Badge color="green">
                                    Ready to upload
                                </Badge>
                            </div>

                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(2, 1fr)",
                                    gap: 10,
                                    marginBottom: 12,
                                }}
                            >
                                <div>
                                    <div style={{ fontSize: 11, color: "var(--text-2)" }}>
                                        Students
                                    </div>

                                    <div style={{ fontSize: 20, fontWeight: 700 }}>
                                        {combinedPreview.entries.length}
                                    </div>
                                </div>

                                <div>
                                    <div style={{ fontSize: 11, color: "var(--text-2)" }}>
                                        CA assessments
                                    </div>

                                    <div style={{ fontSize: 20, fontWeight: 700 }}>
                                        {combinedPreview.caColumns.length}
                                    </div>
                                </div>
                            </div>

                            <div
                                style={{
                                    fontSize: 12,
                                    color: "var(--text-2)",
                                    marginBottom: 10,
                                }}
                            >
                                Normalized scores will be saved as follows:
                            </div>

                            <div style={{ fontSize: 12, lineHeight: 1.9 }}>
                                <div>
                                    CA: {combinedPreview.totalCAMax} raw points
                                    → {effectiveTestMax(showCombinedImport)} configured points
                                </div>

                                <div>
                                    Exam: {combinedPreview.examColumn.maxScore} raw points
                                    → {effectiveExamMax(showCombinedImport)} configured points
                                </div>
                            </div>

                            {/* Sample normalized records */}

                            <div
                                style={{
                                    marginTop: 12,
                                    paddingTop: 12,
                                    borderTop: "1px solid var(--border)",
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: 12,
                                        fontWeight: 600,
                                        marginBottom: 8,
                                    }}
                                >
                                    Preview of normalized scores
                                </div>

                                <div style={{ overflowX: "auto" }}>
                                    <table
                                        style={{
                                            width: "100%",
                                            borderCollapse: "collapse",
                                            fontSize: 11,
                                            whiteSpace: "nowrap",
                                        }}
                                    >
                                        <thead>
                                            <tr>
                                                {[
                                                    "Student Email",
                                                    "Normalized CA",
                                                    "Normalized Exam",
                                                ].map(header => (
                                                    <th
                                                        key={header}
                                                        style={{
                                                            padding: 7,
                                                            textAlign: "left",
                                                            borderBottom: "1px solid var(--border)",
                                                        }}
                                                    >
                                                        {header}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {combinedPreview.entries.slice(0, 5).map(entry => (
                                                <tr key={entry.studentId}>
                                                    <td style={{ padding: 7 }}>
                                                        {entry.email}
                                                    </td>

                                                    <td style={{ padding: 7 }}>
                                                        {entry.caScore}
                                                    </td>

                                                    <td style={{ padding: 7 }}>
                                                        {entry.examScore}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {combinedPreview.entries.length > 5 && (
                                    <div
                                        style={{
                                            fontSize: 11,
                                            color: "var(--text-2)",
                                            marginTop: 6,
                                        }}
                                    >
                                        Showing 5 of {combinedPreview.entries.length} students.
                                    </div>
                                )}
                            </div>
                        </div>
                    )}


                    {/* UPLOAD PROGRESS */}

                    {submitting && (
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                                padding: 12,
                                background: "var(--bg-2)",
                                borderRadius: "var(--radius)",
                            }}
                        >
                            <Spinner size={16} />

                            <span style={{ fontSize: 12 }}>
                                {importProgress || "Processing scores..."}
                            </span>
                        </div>
                    )}


                    {/* ACTIONS */}

                    <div
                        style={{
                            display: "flex",
                            justifyContent: "flex-end",
                            gap: 10,
                            flexWrap: "wrap",
                            marginTop: 4,
                        }}
                    >
                        <Btn
                            variant="ghost"
                            disabled={submitting || preparingImport}
                            onClick={closeCombinedImport}
                        >
                            Cancel
                        </Btn>

                        <Btn
                            variant="success"
                            disabled={
                                !combinedPreview ||
                                submitting ||
                                preparingImport
                            }
                            loading={submitting}
                            onClick={handleCombinedImport}
                        >
                            Upload CA & Exam Scores
                        </Btn>
                    </div>

                </div>
            </Modal>


            {/* =================================================
                CREATE EXAMINATION MODAL
               ================================================= */}

            <Modal
                open={showCreate}
                onClose={() => setShowCreate(false)}
                title="Create Examination"
                width={520}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 14,
                    }}
                >
                    <Select
                        label="Subject"
                        value={examForm.classSubjectId}
                        onChange={e =>
                            setExamForm(f => ({
                                ...f,
                                classSubjectId: e.target.value,
                            }))
                        }
                    >
                        <option value="">Select subject</option>

                        {classSubjects.map(subject => (
                            <option
                                key={subject.id}
                                value={subject.id}
                            >
                                {subject.subjectName}
                            </option>
                        ))}
                    </Select>

                    <div
                        className="form-grid-2"
                        style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: 12,
                        }}
                    >
                        <Input
                            label="Exam Date (optional)"
                            type="date"
                            value={examForm.examDate}
                            onChange={e =>
                                setExamForm(f => ({
                                    ...f,
                                    examDate: e.target.value,
                                }))
                            }
                        />

                        <Input
                            label="Start Time (optional)"
                            type="time"
                            value={examForm.examStartTime}
                            onChange={e =>
                                setExamForm(f => ({
                                    ...f,
                                    examStartTime: e.target.value,
                                }))
                            }
                        />
                    </div>

                    <Input
                        label="Duration (minutes, optional)"
                        type="number"
                        placeholder="e.g. 90"
                        value={examForm.durationMinutes}
                        onChange={e =>
                            setExamForm(f => ({
                                ...f,
                                durationMinutes: e.target.value,
                            }))
                        }
                    />

                    <div
                        style={{
                            paddingTop: 8,
                            borderTop: "1px solid var(--border)",
                        }}
                    >
                        <div
                            style={{
                                fontSize: 12,
                                color: "var(--text-2)",
                                marginBottom: 10,
                            }}
                        >
                            Override score weights (optional)
                        </div>

                        <div
                            className="form-grid-2"
                            style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                                gap: 12,
                            }}
                        >
                            <Input
                                label={`CA Max (default: ${scoreConfig.caWeight})`}
                                type="number"
                                placeholder={String(scoreConfig.caWeight)}
                                value={examForm.testMaxScore}
                                onChange={e =>
                                    setExamForm(f => ({
                                        ...f,
                                        testMaxScore: e.target.value,
                                    }))
                                }
                            />

                            <Input
                                label={`Exam Max (default: ${scoreConfig.examWeight})`}
                                type="number"
                                placeholder={String(scoreConfig.examWeight)}
                                value={examForm.examMaxScore}
                                onChange={e =>
                                    setExamForm(f => ({
                                        ...f,
                                        examMaxScore: e.target.value,
                                    }))
                                }
                            />
                        </div>
                    </div>
                </div>

                <div
                    style={{
                        display: "flex",
                        gap: 10,
                        justifyContent: "flex-end",
                        marginTop: 24,
                    }}
                >
                    <Btn
                        variant="ghost"
                        onClick={() => setShowCreate(false)}
                    >
                        Cancel
                    </Btn>

                    <Btn
                        loading={creating}
                        onClick={handleCreateExam}
                    >
                        Create
                    </Btn>
                </div>
            </Modal>


            {/* =================================================
                EDIT EXAMINATION MODAL
               ================================================= */}

            <Modal
                open={!!showEdit}
                onClose={() => setShowEdit(null)}
                title={`Edit: ${showEdit?.subjectName || ""}`}
                width={480}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 14,
                    }}
                >
                    <div
                        className="form-grid-2"
                        style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: 12,
                        }}
                    >
                        <Input
                            label="Exam Date"
                            type="date"
                            value={editForm.examDate}
                            onChange={e =>
                                setEditForm(f => ({
                                    ...f,
                                    examDate: e.target.value,
                                }))
                            }
                        />

                        <Input
                            label="Start Time"
                            type="time"
                            value={editForm.examStartTime}
                            onChange={e =>
                                setEditForm(f => ({
                                    ...f,
                                    examStartTime: e.target.value,
                                }))
                            }
                        />
                    </div>

                    <Input
                        label="Duration (minutes)"
                        type="number"
                        value={editForm.durationMinutes}
                        onChange={e =>
                            setEditForm(f => ({
                                ...f,
                                durationMinutes: e.target.value,
                            }))
                        }
                    />

                    <div
                        className="form-grid-2"
                        style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: 12,
                        }}
                    >
                        <Input
                            label="CA Max Score"
                            type="number"
                            value={editForm.testMaxScore}
                            onChange={e =>
                                setEditForm(f => ({
                                    ...f,
                                    testMaxScore: e.target.value,
                                }))
                            }
                        />

                        <Input
                            label="Exam Max Score"
                            type="number"
                            value={editForm.examMaxScore}
                            onChange={e =>
                                setEditForm(f => ({
                                    ...f,
                                    examMaxScore: e.target.value,
                                }))
                            }
                        />
                    </div>
                </div>

                <div
                    style={{
                        display: "flex",
                        gap: 10,
                        justifyContent: "flex-end",
                        marginTop: 24,
                    }}
                >
                    <Btn
                        variant="ghost"
                        onClick={() => setShowEdit(null)}
                    >
                        Cancel
                    </Btn>

                    <Btn
                        loading={editing}
                        onClick={handleUpdateExam}
                    >
                        Save Changes
                    </Btn>
                </div>
            </Modal>


            {/* =================================================
                MANUAL EXAM RESULTS MODAL
               ================================================= */}

            <Modal
                open={!!showBulkResults}
                onClose={() => !submitting && setShowBulkResults(null)}
                title={`Exam Results: ${showBulkResults?.subjectName || ""}`}
                width={520}
            >
                <div
                    style={{
                        fontSize: 12,
                        color: "var(--text-2)",
                        marginBottom: 12,
                        padding: "8px 12px",
                        background: "var(--bg-2)",
                        borderRadius: "var(--radius)",
                    }}
                >
                    Examination score — max {effectiveExamMax(showBulkResults)} pts
                </div>

                <div
                    style={{
                        maxHeight: 360,
                        overflowY: "auto",
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                    }}
                >
                    {loadingStudents ? (
                        <ScoreInputSkeleton rows={6} />
                    ) : students.length === 0 ? (
                        <EmptyState
                            icon="🎓"
                            title="No students enrolled"
                            desc="No students are enrolled in this subject."
                        />
                    ) : (
                        students.map(student => {
                            const max = effectiveExamMax(showBulkResults);
                            const raw = parseFloat(scores[student.id]);

                            return (
                                <div
                                    key={student.id}
                                    className="score-row"
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        padding: "8px 12px",
                                        background: "var(--bg-2)",
                                        borderRadius: "var(--radius)",
                                        gap: 8,
                                    }}
                                >
                                    <div
                                        style={{
                                            fontSize: 13,
                                            fontWeight: 500,
                                            minWidth: 0,
                                            flex: 1,
                                        }}
                                    >
                                        {student.surname}, {student.otherNames}
                                    </div>

                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 8,
                                            flexShrink: 0,
                                        }}
                                    >
                                        <Input
                                            type="number"
                                            placeholder={`0–${max}`}
                                            value={scores[student.id] || ""}
                                            onChange={e =>
                                                setScores(prev => ({
                                                    ...prev,
                                                    [student.id]: e.target.value,
                                                }))
                                            }
                                            style={{
                                                width: 80,
                                                height: 36,
                                                textAlign: "center",
                                            }}
                                        />

                                        {scores[student.id] !== "" &&
                                            Number.isFinite(raw) && (
                                                <Badge
                                                    color={gradeColor(
                                                        gradeScore(raw / max * 100)
                                                    )}
                                                >
                                                    {gradeScore(raw / max * 100)}
                                                </Badge>
                                            )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div
                    style={{
                        display: "flex",
                        gap: 10,
                        justifyContent: "flex-end",
                        marginTop: 20,
                    }}
                >
                    <Btn
                        variant="ghost"
                        disabled={submitting}
                        onClick={() => setShowBulkResults(null)}
                    >
                        Cancel
                    </Btn>

                    <Btn
                        loading={submitting}
                        disabled={loadingStudents || !students.length}
                        onClick={handleBulkSubmit}
                        variant="success"
                    >
                        {Object.values(existingResultIds).some(id => id != null)
                            ? "Update Results"
                            : "Submit Results"}
                    </Btn>
                </div>
            </Modal>


            {/* =================================================
                MANUAL CA SCORES MODAL
               ================================================= */}

            <Modal
                open={!!showBulkTestScores}
                onClose={() => !submitting && setShowBulkTestScores(null)}
                title={`CA Scores: ${showBulkTestScores?.subjectName || ""}`}
                width={520}
            >
                <div
                    style={{
                        fontSize: 12,
                        color: "var(--warn)",
                        marginBottom: 12,
                        padding: "8px 12px",
                        background: "var(--warn-dim)",
                        borderRadius: "var(--radius)",
                    }}
                >
                    CA/test score — max {effectiveTestMax(showBulkTestScores)} pts
                </div>

                <div
                    style={{
                        maxHeight: 360,
                        overflowY: "auto",
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                    }}
                >
                    {loadingStudents ? (
                        <ScoreInputSkeleton rows={6} />
                    ) : students.length === 0 ? (
                        <EmptyState
                            icon="🎓"
                            title="No students enrolled"
                            desc="No students are enrolled in this subject."
                        />
                    ) : (
                        students.map(student => (
                            <div
                                key={student.id}
                                className="score-row"
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: "8px 12px",
                                    background: "var(--bg-2)",
                                    borderRadius: "var(--radius)",
                                    gap: 8,
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: 13,
                                        fontWeight: 500,
                                        minWidth: 0,
                                        flex: 1,
                                    }}
                                >
                                    {student.surname}, {student.otherNames}
                                </div>

                                <Input
                                    type="number"
                                    placeholder={`0–${effectiveTestMax(showBulkTestScores)}`}
                                    value={testScores[student.id] || ""}
                                    onChange={e =>
                                        setTestScores(prev => ({
                                            ...prev,
                                            [student.id]: e.target.value,
                                        }))
                                    }
                                    style={{
                                        width: 80,
                                        height: 36,
                                        textAlign: "center",
                                        flexShrink: 0,
                                    }}
                                />
                            </div>
                        ))
                    )}
                </div>

                <div
                    style={{
                        display: "flex",
                        gap: 10,
                        justifyContent: "flex-end",
                        marginTop: 20,
                    }}
                >
                    <Btn
                        variant="ghost"
                        disabled={submitting}
                        onClick={() => setShowBulkTestScores(null)}
                    >
                        Cancel
                    </Btn>

                    <Btn
                        loading={submitting}
                        disabled={loadingStudents || !students.length}
                        onClick={handleBulkTestScoreSubmit}
                        variant="warn"
                    >
                        {Object.values(existingTestScoreIds).some(id => id != null)
                            ? "Update CA Scores"
                            : "Submit CA Scores"}
                    </Btn>
                </div>
            </Modal>

        </div>
    );
}

// ─────────────────────────────────────────────
// TIMETABLE GRID COMPONENT
// ─────────────────────────────────────────────

function getTimeFrames(timetable) {
    const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
    const seen = new Map(); // key: "HH:MM|HH:MM" → { startTime, endTime }

    DAYS.forEach(day => {
        (timetable.schedule?.[day] || []).forEach(slot => {
            const key = `${slot.startTime}|${slot.endTime}`;
            if (!seen.has(key)) {
                seen.set(key, { startTime: slot.startTime, endTime: slot.endTime });
            }
        });
    });

    // Sort chronologically by startTime, then endTime as tiebreaker
    return Array.from(seen.values()).sort((a, b) => {
        const cmp = a.startTime.localeCompare(b.startTime);
        return cmp !== 0 ? cmp : a.endTime.localeCompare(b.endTime);
    });
}

const TimetableGrid = ({ timetable }) => {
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

    /**
     * ===============================
     * DYNAMIC DAYS FROM API
     * ===============================
     */
    const DAYS = Object.keys(timetable?.schedule || {});

    /**
     * ===============================
     * COLLECT ALL UNIQUE TIME FRAMES
     * ===============================
     */
    const timeFrames = (() => {
        const map = new Map();

        DAYS.forEach(day => {
            (timetable.schedule?.[day] || []).forEach(slot => {
                const key = `${slot.startTime}|${slot.endTime}`;

                if (!map.has(key)) {
                    map.set(key, {
                        startTime: slot.startTime,
                        endTime: slot.endTime,
                    });
                }
            });
        });

        return Array.from(map.values()).sort((a, b) =>
            a.startTime.localeCompare(b.startTime)
        );
    })();

    if (!timeFrames.length || !DAYS.length) return null;

    /**
     * ===============================
     * SUBJECT COLOR MAPPING
     * ===============================
     */
    const subjectColorMap = (() => {
        const map = {};
        let idx = 0;

        DAYS.forEach(day => {
            (timetable.schedule?.[day] || []).forEach(slot => {
                const key =
                    slot.subjectName ||
                    slot.activityLabel ||
                    slot.slotType;

                if (key && !(key in map)) {
                    map[key] = idx++ % SUBJECT_COLORS.length;
                }
            });
        });

        return map;
    })();

    /**
     * ===============================
     * SLOT LOOKUP
     * ===============================
     */
    const slotLookup = (() => {
        const lookup = {};

        DAYS.forEach(day => {
            lookup[day] = {};

            (timetable.schedule?.[day] || []).forEach(slot => {
                lookup[day][`${slot.startTime}|${slot.endTime}`] = slot;
            });
        });

        return lookup;
    })();

    /**
     * ===============================
     * HELPERS
     * ===============================
     */
    const border = "1px solid var(--border)";

    const fmtTime = (time) => {
        if (!time) return "";

        const [hour, minute] = time.split(":");
        const h = Number(hour);

        const suffix = h >= 12 ? "PM" : "AM";
        const displayHour = h % 12 || 12;

        return `${displayHour}:${minute} ${suffix}`;
    };

    return (
        <div
            style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
            }}
        >
            <div
                className="timetable-scroll"
                style={{
                    overflowX: "auto",
                    WebkitOverflowScrolling: "touch",
                    borderRadius: "var(--radius)",
                    border: "1px solid var(--border-strong)",
                    background: "var(--bg-1)",
                }}
            >
                <table
                    style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        minWidth: 720,
                    }}
                >
                    <colgroup>
                        <col style={{ width: 70 }} />

                        {timeFrames.map((_, i) => (
                            <col key={i} />
                        ))}
                    </colgroup>

                    {/* ================= HEADER ================= */}
                    <thead>
                        <tr>
                            <th
                                style={{
                                    padding: "10px 12px",
                                    fontSize: 10,
                                    fontWeight: 700,
                                    color: "var(--text-3)",
                                    background: "var(--bg-2)",
                                    borderBottom: border,
                                    borderRight: border,
                                    textAlign: "left",
                                    whiteSpace: "nowrap",
                                    letterSpacing: "0.08em",
                                    position: "sticky",
                                    left: 0,
                                    zIndex: 3,
                                }}
                            >
                                DAY
                            </th>

                            {timeFrames.map((tf, i) => (
                                <th
                                    key={i}
                                    style={{
                                        padding: "10px 8px",
                                        fontSize: 10,
                                        fontWeight: 600,
                                        color: "var(--text-2)",
                                        background: "var(--bg-2)",
                                        borderBottom: border,
                                        borderRight:
                                            i < timeFrames.length - 1
                                                ? border
                                                : "none",
                                        textAlign: "center",
                                        whiteSpace: "nowrap",
                                        minWidth: 110,
                                    }}
                                >
                                    <div
                                        style={{
                                            fontWeight: 700,
                                            fontSize: 11,
                                        }}
                                    >
                                        {fmtTime(tf.startTime)}
                                    </div>

                                    <div
                                        style={{
                                            fontSize: 9,
                                            color: "var(--text-3)",
                                            marginTop: 3,
                                        }}
                                    >
                                        – {fmtTime(tf.endTime)}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>

                    {/* ================= BODY ================= */}
                    <tbody>
                        {DAYS.map((day, rowIndex) => (
                            <tr key={day}>
                                {/* DAY COLUMN */}
                                <td
                                    style={{
                                        padding: "12px 10px",
                                        fontSize: 10,
                                        fontWeight: 700,
                                        letterSpacing: "0.08em",
                                        color: "var(--text-2)",
                                        background: "var(--bg-2)",
                                        borderRight: border,
                                        borderTop:
                                            rowIndex > 0 ? border : "none",
                                        whiteSpace: "nowrap",
                                        verticalAlign: "middle",
                                        position: "sticky",
                                        left: 0,
                                        zIndex: 2,
                                    }}
                                >
                                    {day.slice(0, 3)}
                                </td>

                                {/* CELLS */}
                                {timeFrames.map((tf, colIndex) => {
                                    const slot =
                                        slotLookup[day]?.[
                                            `${tf.startTime}|${tf.endTime}`
                                        ];

                                    const label = slot
                                        ? slot.subjectName ||
                                          slot.activityLabel ||
                                          slot.slotType ||
                                          ""
                                        : null;

                                    const colorIdx =
                                        label != null
                                            ? subjectColorMap[label] ?? 0
                                            : null;

                                    const color =
                                        colorIdx != null
                                            ? SUBJECT_COLORS[colorIdx]
                                            : null;

                                    return (
                                        <td
                                            key={colIndex}
                                            style={{
                                                padding: 0,
                                                borderRight:
                                                    colIndex <
                                                    timeFrames.length - 1
                                                        ? border
                                                        : "none",
                                                borderTop:
                                                    rowIndex > 0
                                                        ? border
                                                        : "none",
                                                background: color
                                                    ? color.bg
                                                    : "var(--bg-1)",
                                                minWidth: 110,
                                                height: 70,
                                                transition:
                                                    "background .2s ease",
                                            }}
                                        >
                                            {label ? (
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent:
                                                            "center",
                                                        minHeight: 70,
                                                        padding: "10px 8px",
                                                        borderLeft: `4px solid ${color.border}`,
                                                        height: "100%",
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            fontSize: 11,
                                                            fontWeight: 700,
                                                            color: color.text,
                                                            textAlign: "center",
                                                            lineHeight: 1.35,
                                                            fontFamily:
                                                                "var(--font-head)",
                                                            wordBreak:
                                                                "break-word",
                                                        }}
                                                    >
                                                        {label}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div
                                                    style={{
                                                        minHeight: 70,
                                                    }}
                                                />
                                            )}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* ================= LEGEND ================= */}
            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    marginTop: 4,
                }}
            >
                {Object.entries(subjectColorMap).map(
                    ([label, colorIdx]) => {
                        const color = SUBJECT_COLORS[colorIdx];

                        return (
                            <div
                                key={label}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    padding: "5px 12px",
                                    background: color.bg,
                                    border: `1px solid ${color.border}`,
                                    borderRadius: 999,
                                    fontSize: 11,
                                    fontWeight: 600,
                                    color: color.text,
                                }}
                            >
                                <div
                                    style={{
                                        width: 6,
                                        height: 6,
                                        borderRadius: "50%",
                                        background: color.text,
                                        flexShrink: 0,
                                    }}
                                />

                                {label}
                            </div>
                        );
                    }
                )}
            </div>
        </div>
    );
};

const TIMETABLE_DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];

// Converts a saved timetable back into the grid editor's state shape
function buildGridFromTimetable(timetable) {
    // FIX: use updated getTimeFrames that covers all days
    const frames = getTimeFrames(timetable);
    const grid = {};
    TIMETABLE_DAYS.forEach(day => {
        // FIX: build a composite-keyed lookup for this day
        const dayLookup = {};
        (timetable.schedule?.[day] || []).forEach(slot => {
            dayLookup[`${slot.startTime}|${slot.endTime}`] = slot;
        });

        grid[day] = frames.map(tf => {
            const slot = dayLookup[`${tf.startTime}|${tf.endTime}`];
            return slot
                ? {
                    slotType: slot.slotType || "SUBJECT",
                    classSubjectId: slot.classSubjectId ? String(slot.classSubjectId) : "",
                    activityLabel: slot.activityLabel || "",
                }
                : { slotType: "SUBJECT", classSubjectId: "", activityLabel: "" };
        });
    });
    return { frames, grid };
}

// Converts the grid editor's state back to the flat slots[] the API expects
function buildSlotsPayload(timeFrames, slotGrid) {
    const slots = [];
    TIMETABLE_DAYS.forEach(day => {
        (slotGrid[day] || []).forEach((cell, fi) => {
            const tf = timeFrames[fi];
            if (!tf?.startTime || !tf?.endTime) return; // skip incomplete frames
            slots.push({
                dayOfWeek: day,
                startTime: tf.startTime,
                endTime: tf.endTime,
                slotType: cell.slotType || "SUBJECT",
                classSubjectId: cell.classSubjectId ? parseInt(cell.classSubjectId, 10) : undefined,
                activityLabel: cell.activityLabel || undefined,
                sortOrder: slots.length + 1,
            });
        });
    });
    return slots;
}

// Immutably update one cell in slotGrid
function updateGridCell(prev, day, fi, field, value) {
    return {
        ...prev,
        [day]: (prev[day] || []).map((cell, i) =>
            i === fi ? { ...cell, [field]: value } : cell
        ),
    };
}

// Add a new time frame column to both timeFrames and slotGrid
function addTimeFrameToGrid(timeFrames, slotGrid) {
    const newFrames = [...timeFrames, { startTime: "", endTime: "" }];
    const newGrid = { ...slotGrid };
    TIMETABLE_DAYS.forEach(day => {
        newGrid[day] = [...(slotGrid[day] || []), { slotType: "SUBJECT", classSubjectId: "", activityLabel: "" }];
    });
    return { newFrames, newGrid };
}

// Remove a time frame column (by index) from both timeFrames and slotGrid
function removeTimeFrameFromGrid(fi, timeFrames, slotGrid) {
    const newFrames = timeFrames.filter((_, i) => i !== fi);
    const newGrid = { ...slotGrid };
    TIMETABLE_DAYS.forEach(day => {
        newGrid[day] = (slotGrid[day] || []).filter((_, i) => i !== fi);
    });
    return { newFrames, newGrid };
}

// Empty initial grid state
function emptyGrid() {
    const grid = {};
    TIMETABLE_DAYS.forEach(d => {
        grid[d] = [{ slotType: "SUBJECT", classSubjectId: "", activityLabel: "" }];
    });
    return grid;
}

function TimetablePublishModal({
    open, onClose, isUpdating, publishNotes, setPublishNotes,
    publishing, onPublish, timeFrames, setTimeFrames,
    slotGrid, setSlotGrid, classSubjects,
}) {
    // Validate time frames
    const timeFrameErrors = timeFrames.map((tf, i) => {
        if (!tf.startTime || !tf.endTime) return null; // incomplete — shown as empty, not error
        if (tf.endTime <= tf.startTime) return "End must be after start";
        if (i > 0) {
            const prev = timeFrames[i - 1];
            if (prev.endTime && tf.startTime < prev.endTime)
                return `Must start at or after ${prev.endTime}`;
        }
        return null;
    });
    const hasErrors = timeFrameErrors.some(Boolean);
    const hasCompleteFrames = timeFrames.some(tf => tf.startTime && tf.endTime) && !hasErrors;

    const handleAddFrame = () => {
        const { newFrames, newGrid } = addTimeFrameToGrid(timeFrames, slotGrid);
        setTimeFrames(newFrames);
        setSlotGrid(newGrid);
    };

    const handleRemoveFrame = (fi) => {
        const { newFrames, newGrid } = removeTimeFrameFromGrid(fi, timeFrames, slotGrid);
        setTimeFrames(newFrames);
        setSlotGrid(newGrid);
    };

    const handleUpdateFrame = (fi, field, value) => {
        setTimeFrames(prev => prev.map((tf, i) => i === fi ? { ...tf, [field]: value } : tf));
    };

    const handleUpdateCell = (day, fi, field, value) => {
        setSlotGrid(prev => updateGridCell(prev, day, fi, field, value));
    };

    const timeInputStyle = (hasErr) => ({
        height: 36, width: "100%", background: "var(--bg-1)",
        border: `1px solid ${hasErr ? "var(--danger)" : "var(--border)"}`,
        borderRadius: "var(--radius)", color: "var(--text)",
        padding: "0 10px", fontSize: 13,
        fontFamily: "var(--font-body)", outline: "none",
    });

    return (
        <Modal open={open} onClose={onClose}
            title={isUpdating ? "Update Timetable" : "Publish Timetable"} width={780}>

            {/* Notes */}
            <div style={{ marginBottom: 20 }}>
                <Input label="Notes (optional)" value={publishNotes}
                    onChange={e => setPublishNotes(e.target.value)}
                    placeholder="e.g. Updated for third term" />
            </div>

            {/* ── Step 1: time frames ── */}
            <div style={{ marginBottom: 20 }}>
                <div style={{
                    fontSize: 11, fontWeight: 700, color: "var(--text-3)",
                    letterSpacing: "0.07em", marginBottom: 10,
                }}>
                    STEP 1 — DEFINE TIME SLOTS (shared across all days)
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {timeFrames.map((tf, fi) => (
                        <div key={fi} style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr auto",
                            gap: 10, alignItems: "end",
                            padding: "10px 12px", background: "var(--bg-2)",
                            borderRadius: "var(--radius)",
                            border: `1px solid ${timeFrameErrors[fi] ? "rgba(244,63,94,0.45)" : "var(--border)"}`,
                        }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <label style={{ fontSize: 11, fontWeight: 500, color: "var(--text-2)" }}>
                                    Start time
                                </label>
                                <input type="time" value={tf.startTime}
                                    onChange={e => handleUpdateFrame(fi, "startTime", e.target.value)}
                                    style={timeInputStyle(!!timeFrameErrors[fi])} />
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <label style={{ fontSize: 11, fontWeight: 500, color: "var(--text-2)" }}>
                                    End time
                                </label>
                                <input type="time" value={tf.endTime}
                                    onChange={e => handleUpdateFrame(fi, "endTime", e.target.value)}
                                    style={timeInputStyle(!!timeFrameErrors[fi])} />
                            </div>
                            <div style={{ display: "flex", alignItems: "flex-end" }}>
                                <Btn size="sm" variant="danger"
                                    onClick={() => handleRemoveFrame(fi)}
                                    disabled={timeFrames.length === 1}>✕</Btn>
                            </div>
                            {timeFrameErrors[fi] && (
                                <div style={{
                                    gridColumn: "1 / -1", fontSize: 11,
                                    color: "var(--danger)", paddingTop: 2,
                                }}>
                                    ⚠ {timeFrameErrors[fi]}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
                <div style={{ marginTop: 8 }}>
                    <Btn variant="ghost" size="sm" onClick={handleAddFrame}>+ Add Time Slot</Btn>
                </div>
            </div>

            {/* ── Step 2: subject/activity grid ── */}
            {hasCompleteFrames && (
                <div>
                    <div style={{
                        fontSize: 11, fontWeight: 700, color: "var(--text-3)",
                        letterSpacing: "0.07em", marginBottom: 10,
                    }}>
                        STEP 2 — ASSIGN SUBJECTS / ACTIVITIES PER DAY
                    </div>
                    <div style={{
                        overflowX: "auto", borderRadius: "var(--radius)",
                        border: "1px solid var(--border)",
                    }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 400 }}>
                            <thead>
                                <tr style={{ background: "var(--bg-2)" }}>
                                    <th style={{
                                        padding: "8px 12px", fontSize: 10, fontWeight: 700,
                                        color: "var(--text-3)", textAlign: "left",
                                        borderBottom: "1px solid var(--border)",
                                        borderRight: "1px solid var(--border)",
                                        whiteSpace: "nowrap", letterSpacing: "0.06em",
                                    }}>DAY</th>
                                    {timeFrames.filter(tf => tf.startTime && tf.endTime).map((tf, fi) => (
                                        <th key={fi} style={{
                                            padding: "8px 8px", fontSize: 10, fontWeight: 600,
                                            color: "var(--text-2)", textAlign: "center",
                                            borderBottom: "1px solid var(--border)",
                                            borderRight: fi < timeFrames.filter(t => t.startTime && t.endTime).length - 1
                                                ? "1px solid var(--border)" : "none",
                                            whiteSpace: "nowrap",
                                        }}>
                                            {fmtTime(tf.startTime)}
                                            <br />
                                            <span style={{ fontSize: 9, color: "var(--text-3)" }}>
                                                – {fmtTime(tf.endTime)}
                                            </span>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {TIMETABLE_DAYS.map((day, di) => {
                                    // Only show complete frames in the grid
                                    const completeFrames = timeFrames
                                        .map((tf, fi) => ({ tf, fi }))
                                        .filter(({ tf }) => tf.startTime && tf.endTime);

                                    return (
                                        <tr key={day} style={{
                                            borderTop: di > 0 ? "1px solid var(--border)" : "none",
                                        }}>
                                            <td style={{
                                                padding: "8px 12px", fontSize: 11, fontWeight: 700,
                                                color: "var(--text-2)", background: "var(--bg-2)",
                                                borderRight: "1px solid var(--border)",
                                                whiteSpace: "nowrap", verticalAlign: "middle",
                                            }}>
                                                {day.slice(0, 3)}
                                            </td>
                                            {completeFrames.map(({ fi }, ci) => {
                                                const cell = (slotGrid[day] || [])[fi]
                                                    || { slotType: "SUBJECT", classSubjectId: "", activityLabel: "" };
                                                const isLast = ci === completeFrames.length - 1;

                                                return (
                                                    <td key={fi} style={{
                                                        padding: "6px 6px", verticalAlign: "top",
                                                        borderRight: !isLast ? "1px solid var(--border)" : "none",
                                                        minWidth: 120,
                                                    }}>
                                                        {/* Compact type toggle */}
                                                        <div style={{ display: "flex", gap: 3, marginBottom: 5 }}>
                                                            {["SUBJECT", "ACTIVITY"].map(type => (
                                                                <button key={type}
                                                                    onClick={() => handleUpdateCell(day, fi, "slotType", type)}
                                                                    style={{
                                                                        flex: 1, padding: "2px 0",
                                                                        fontSize: 9, fontWeight: 600,
                                                                        borderRadius: 4, border: "none",
                                                                        cursor: "pointer",
                                                                        fontFamily: "var(--font-body)",
                                                                        background: cell.slotType === type
                                                                            ? "var(--accent)" : "var(--bg-3)",
                                                                        color: cell.slotType === type
                                                                            ? "#fff" : "var(--text-3)",
                                                                        transition: "all .1s",
                                                                    }}>
                                                                    {type === "SUBJECT" ? "Subj" : "Act"}
                                                                </button>
                                                            ))}
                                                        </div>

                                                        {/* Subject dropdown or activity text input */}
                                                        {cell.slotType === "SUBJECT" ? (
                                                            <select value={cell.classSubjectId}
                                                                onChange={e => handleUpdateCell(day, fi, "classSubjectId", e.target.value)}
                                                                style={{
                                                                    width: "100%", height: 30, fontSize: 11,
                                                                    background: "var(--bg-1)",
                                                                    border: "1px solid var(--border)",
                                                                    borderRadius: 6, color: "var(--text)",
                                                                    padding: "0 6px", cursor: "pointer",
                                                                    fontFamily: "var(--font-body)", outline: "none",
                                                                }}>
                                                                <option value="">— free —</option>
                                                                {classSubjects.map(s => (
                                                                    <option key={s.id} value={s.id}>{s.subjectName}</option>
                                                                ))}
                                                            </select>
                                                        ) : (
                                                            <input type="text" value={cell.activityLabel}
                                                                onChange={e => handleUpdateCell(day, fi, "activityLabel", e.target.value)}
                                                                placeholder="e.g. Break"
                                                                style={{
                                                                    width: "100%", height: 30, fontSize: 11,
                                                                    background: "var(--bg-1)",
                                                                    border: "1px solid var(--border)",
                                                                    borderRadius: 6, color: "var(--text)",
                                                                    padding: "0 6px", outline: "none",
                                                                    fontFamily: "var(--font-body)",
                                                                }} />
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {hasErrors && (
                <div style={{
                    marginTop: 12, padding: "10px 14px",
                    background: "var(--danger-dim)",
                    border: "1px solid rgba(244,63,94,0.3)",
                    borderRadius: "var(--radius)", fontSize: 12, color: "var(--danger)",
                }}>
                    ⚠ Fix the time slot errors above before assigning subjects.
                </div>
            )}

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24, flexWrap: "wrap" }}>
                <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
                <Btn loading={publishing} onClick={onPublish} disabled={hasErrors}>
                    {isUpdating ? "Update Timetable" : "Publish Timetable"}
                </Btn>
            </div>
        </Modal>
    );
}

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
    //const [slots, setSlots] = useState([{ dayOfWeek: "MONDAY", startTime: "", endTime: "", slotType: "SUBJECT", classSubjectId: "", activityLabel: "", sortOrder: 1 }]);
    const [loadingClassSessions, setLoadingClassSessions] = useState(false);
    // FIX: conflicts state
    const [conflicts, setConflicts] = useState([]);
    const [checkingConflicts, setCheckingConflicts] = useState(false);
    const [showConflicts, setShowConflicts] = useState(false);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const [timeFrames, setTimeFrames] = useState([{ startTime: "", endTime: "" }]);
    const [slotGrid, setSlotGrid] = useState(emptyGrid());
    const [showGenerate, setShowGenerate] = useState(false);
    const toast = useToast();
    const { user } = useAuth();

    const [teachers, setTeachers] = useState([]);



    useEffect(() => { api.getSessions().then(r => setSessions(r.data || [])).catch(() => { }); }, []);

    const handleSelectSession = async (sessionId) => {
        setSelectedSession(sessionId); setSelectedCS(""); setActiveTimetable(null); setHistory([]);
        setConflicts([]); setShowConflicts(false);
        if (!sessionId) return;
        setLoadingClassSessions(true);
        const r = await api.getClassSessions(sessionId).catch(() => ({ data: [] }));
        setClassSessions(r.data || []);
        setLoadingClassSessions(false);
    };

    const handleSelectCS = async (csId) => {
        setSelectedCS(csId); setActiveTimetable(null); setHistory([]);
        setConflicts([]); setShowConflicts(false);
        if (!csId) return;
        setLoadingActive(true);

        try {
            const [active, hist, subj, tchr] = await Promise.all([
                api.getActiveTimetable(csId).catch(() => null),
                api.getTimetableHistory(csId).catch(() => ({ data: [] })),
                api.getClassSubjects(csId).catch(() => ({ data: [] })),
                api.getTeachers().catch(() => ({ data: [] }))
            ]);
            setActiveTimetable(active?.data || null);
            setHistory(hist.data || []);
            setClassSubjects(subj.data || []);
            setTeachers(tchr.data || []);
        } catch (e) { toast.error(e.message); }
        setLoadingActive(false);
    };

    const handleOpenModal = () => {
        if (activeTimetable) {
            setIsUpdating(true);
            setPublishNotes(activeTimetable.notes || "");
            const { frames, grid } = buildGridFromTimetable(activeTimetable);
            setTimeFrames(frames.length > 0 ? frames : [{ startTime: "", endTime: "" }]);
            setSlotGrid(grid);
        } else {
            setIsUpdating(false);
            setPublishNotes("");
            setTimeFrames([{ startTime: "", endTime: "" }]);
            setSlotGrid(emptyGrid());
        }
        setShowPublish(true);
    };

    const handlePublish = async () => {
        const slots = buildSlotsPayload(timeFrames, slotGrid);

        if (!slots.length) {
            toast.warn("Add at least one complete slot");
            return;
        }

        // if (hasSlotErrors) {
        //     toast.warn("Fix all time conflicts before saving.");
        //     return;
        // }

        const payload = {
            notes: publishNotes || undefined,
            slots: slots.map((s, i) => ({
                dayOfWeek: s.dayOfWeek,
                startTime: s.startTime,
                endTime: s.endTime,
                slotType: s.slotType,
                classSubjectId: s.classSubjectId
                    ? Number(s.classSubjectId)
                    : undefined,
                activityLabel: s.activityLabel || undefined,
                sortOrder: i + 1,
            })),
        };

        setPublishing(true);

        try {
            await api.publishTimetable(selectedCS, payload);

            toast.success(
                isUpdating
                    ? "Timetable updated"
                    : "Timetable published"
            );

            setShowPublish(false);
            handleSelectCS(selectedCS);
        } catch (e) {
            toast.error(e.message || "Failed to publish timetable");
        } finally {
            setPublishing(false);
        }
    };

    const handleDeleteVersion = async (timetableId) => {
        try { await api.deleteTimetable(timetableId); toast.success("Timetable version deleted"); handleSelectCS(selectedCS); }
        catch (e) { toast.error(e.message); }
    };

    // FIX: new handler — GET /timetables/class-sessions/{id}/conflicts
    const handleCheckConflicts = async () => {
        if (!selectedCS) return;
        setCheckingConflicts(true);
        try {
            const r = await api.getTimetableConflicts(selectedCS);
            const found = r.data || [];
            setConflicts(found);
            setShowConflicts(true);
            if (found.length === 0) toast.success("No teacher conflicts detected.");
            else toast.warn(`${found.length} conflict${found.length !== 1 ? "s" : ""} found.`);
        } catch (e) { toast.error(e.message || "Failed to check conflicts"); }
        setCheckingConflicts(false);
    };

    // const addSlot = () => setSlots(prev => [...prev, { dayOfWeek: "MONDAY", startTime: "", endTime: "", slotType: "SUBJECT", classSubjectId: "", activityLabel: "", sortOrder: prev.length + 1 }]);
    // const removeSlot = (i) => setSlots(prev => prev.filter((_, idx) => idx !== i));
    // const updateSlot = (i, field, value) => setSlots(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));

    return (
        <div className="fade-up">
            <SectionHeader title="Timetables" subtitle="Publish and manage weekly timetables" />
            <Card style={{ marginBottom: 18 }}>
                <div className="grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <Select label="Session" value={selectedSession} onChange={e => handleSelectSession(e.target.value)}>
                        <option value="">Select session</option>
                        {sessions.map(s => <option key={s.id} value={s.id}>{s.sessionName}</option>)}
                    </Select>
                    {loadingClassSessions ? <SelectLoader label="Class" /> : (
                        <Select label="Class" value={selectedCS} onChange={e => handleSelectCS(e.target.value)} disabled={!selectedSession}>
                            <option value="">Select class</option>
                            {classSessions.map(cs => <option key={cs.id} value={cs.id}>{cs.className}</option>)}
                        </Select>
                    )}
                </div>
            </Card>

            {selectedCS && (
                <div className="fade-up-1">
                    {loadingActive ? <div className="skeleton" style={{ height: 100, borderRadius: "var(--radius-lg)" }} /> : (
                        <>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                                {/* FIX: Check Conflicts button — was missing entirely */}
                                {activeTimetable && (
                                    <Btn size="sm" variant="ghost" icon="⚠" loading={checkingConflicts} onClick={handleCheckConflicts}>
                                        Check Conflicts
                                    </Btn>
                                )}
                                {activeTimetable && (
                                    <Btn size="sm" variant="ghost" icon={downloadingPdf ? undefined : "⬇"} loading={downloadingPdf}
                                        onClick={async () => { setDownloadingPdf(true); await exportTimetablePDF({ timetable: activeTimetable, schoolName: user?.schoolName }); setDownloadingPdf(false); }}>
                                        {downloadingPdf ? "Preparing…" : "Download PDF"}
                                    </Btn>
                                )}

                                <Btn size="sm" variant="ghost" icon="✦"
                                    onClick={() => setShowGenerate(true)}>
                                    Auto-Generate
                                </Btn>
                                <Btn size="sm" onClick={handleOpenModal} icon={activeTimetable ? "✏" : "+"}>
                                    {activeTimetable ? "Update Timetable" : "Publish New"}
                                </Btn>
                            </div>

                            {/* FIX: conflicts results panel */}
                            {showConflicts && (
                                <Card className="fade-up" style={{ marginBottom: 16, border: conflicts.length > 0 ? "1px solid rgba(244,63,94,0.35)" : "1px solid rgba(52,211,153,0.35)", background: conflicts.length > 0 ? "var(--danger-dim)" : "var(--accent-2-dim)" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: conflicts.length > 0 ? 12 : 0 }}>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: conflicts.length > 0 ? "var(--danger)" : "var(--accent-2)" }}>
                                            {conflicts.length === 0 ? "✓ No teacher conflicts detected" : `⚠ ${conflicts.length} teacher conflict${conflicts.length !== 1 ? "s" : ""} detected`}
                                        </div>
                                        <Btn size="sm" variant="ghost" onClick={() => setShowConflicts(false)}>×</Btn>
                                    </div>
                                    {conflicts.length > 0 && (
                                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                            {conflicts.map((c, i) => (
                                                <div key={i} style={{ padding: "10px 12px", background: "var(--bg-1)", borderRadius: "var(--radius)", fontSize: 12, border: "1px solid rgba(244,63,94,0.2)" }}>
                                                    <div style={{ fontWeight: 600, color: "var(--danger)", marginBottom: 4 }}>{c.teacherName}</div>
                                                    <div style={{ color: "var(--text-2)", lineHeight: 1.6 }}>
                                                        <span style={{ color: "var(--text)" }}>{c.subjectBeingPublished}</span>
                                                        {" conflicts with "}
                                                        <span style={{ color: "var(--text)" }}>{c.subjectAlreadyScheduled}</span>
                                                        {" in "}
                                                        <span style={{ color: "var(--text)" }}>{c.conflictingClassName}</span>
                                                        {" on "}
                                                        <span style={{ color: "var(--text)" }}>{c.dayOfWeek}</span>
                                                        {` (${fmtTime(c.conflictingStart)}–${fmtTime(c.conflictingEnd)})`}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </Card>
                            )}

                            {activeTimetable ? (
                                <Card style={{ padding: 18 }}>
                                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
                                        <div>
                                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                                                <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)" }}>{activeTimetable.className}</h3>
                                                <Badge color="green">v{activeTimetable.version} · Active</Badge>
                                            </div>
                                            <div style={{ fontSize: 12, color: "var(--text-3)" }}>{activeTimetable.sessionName} · Published {new Date(activeTimetable.createdAt).toLocaleDateString()}</div>
                                        </div>
                                    </div>
                                    <TimetableGrid timetable={activeTimetable} />
                                </Card>
                            ) : <EmptyState icon="🗓" title="No active timetable" desc="Publish a timetable for this class-session" />}

                            {history.length > 0 && (
                                <Card style={{ marginTop: 14 }}>
                                    <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Version History</h3>
                                    <Table columns={[
                                        { label: "Version", render: r => <Badge color={r.isActive ? "green" : "default"}>v{r.version}</Badge> },
                                        { label: "Notes", render: r => r.notes || <span style={{ color: "var(--text-3)" }}>—</span> },
                                        { label: "Published", render: r => new Date(r.createdAt).toLocaleDateString() },
                                        { label: "Actions", render: r => !r.isActive ? <Btn size="sm" variant="danger" onClick={() => handleDeleteVersion(r.id)}>Delete</Btn> : <Badge color="green">Active</Badge> },
                                    ]} data={history} />
                                </Card>
                            )}
                        </>
                    )}
                </div>
            )}

            <TimetablePublishModal
                open={showPublish}
                onClose={() => setShowPublish(false)}
                isUpdating={isUpdating}
                publishNotes={publishNotes}
                setPublishNotes={setPublishNotes}
                publishing={publishing}
                onPublish={handlePublish}
                timeFrames={timeFrames}
                setTimeFrames={setTimeFrames}
                slotGrid={slotGrid}
                setSlotGrid={setSlotGrid}
                classSubjects={classSubjects}
            />

            <GenerateTimetableModal
                open={showGenerate}
                onClose={() => setShowGenerate(false)}
                classSessionId={selectedCS}
                classSubjects={classSubjects}
                teachers={teachers}
                onGenerated={() => handleSelectCS(selectedCS)}
            />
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
        api.getCurrentSession().then(r => {
            const sess = r.data; setCurrentSession(sess);
            if (!sess?.id) return Promise.all([Promise.resolve({ data: [] }), Promise.resolve({ data: [] })]);
            return Promise.all([api.getTeacherClasses(user.profileId, sess.id), api.getTeacherSubjects(user.profileId, sess.id)]);
        }).then(([c, s]) => { setClasses(c.data || []); setSubjects(s.data || []); })
            .catch(() => toast.error("Failed to load dashboard")).finally(() => setLoading(false));
    }, []);

    return (
        <div className="fade-up">
            <SectionHeader title="Teacher Dashboard" subtitle={currentSession ? `Session: ${currentSession.sessionName}` : "Loading..."} />
            <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginBottom: 28 }}>
                <StatCard label="My Classes" value={loading ? "—" : classes.length} icon="🏛" color="blue" />
                <StatCard label="My Subjects" value={loading ? "—" : subjects.length} icon="📚" color="green" />
                <StatCard label="Form Teacher" value={loading ? "—" : classes.filter(c => c.isFormTeacher).length > 0 ? "Yes" : "No"} icon="🏅" color="purple" />
            </div>
            <div className="grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 14 }}>My Classes</h3>
                    {loading ? <div className="skeleton" style={{ height: 100 }} /> : classes.length === 0 ? <EmptyState icon="🏛" title="No classes assigned" /> :
                        classes.map(c => (
                            <div key={c.classSessionId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--border)", flexWrap: "wrap", gap: 6 }}>
                                <div>
                                    <div style={{ fontSize: 14, fontWeight: 600 }}>{c.className}</div>
                                    <div style={{ fontSize: 11, color: "var(--text-3)" }}>{c.sessionName}</div>
                                </div>
                                {c.isFormTeacher && <Badge color="purple">Form Teacher</Badge>}
                            </div>
                        ))}
                </Card>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 14 }}>My Subjects</h3>
                    {loading ? <div className="skeleton" style={{ height: 100 }} /> : subjects.length === 0 ? <EmptyState icon="📚" title="No subjects assigned" /> :
                        subjects.map(s => (
                            <div key={s.classSubjectId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--border)", flexWrap: "wrap", gap: 6 }}>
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
        api.getCurrentSession().then(r => { const sess = r.data; setCurrentSession(sess); if (!sess?.id) return { data: [] }; return api.getTeacherClasses(user.profileId, sess.id); })
            .then(r => setClasses(r.data || [])).catch(() => toast.error("Failed to load classes")).finally(() => setLoading(false));
    }, []);

    return (
        <div className="fade-up">
            <SectionHeader title="My Classes" subtitle={currentSession ? `Session: ${currentSession.sessionName}` : "Loading..."} />
            {loading ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>{Array(3).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 100, borderRadius: "var(--radius-lg)" }} />)}</div> :
                classes.length === 0 ? <EmptyState icon="🏛" title="No classes assigned" desc="Ask your school admin to assign you to a class" /> :
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>
                        {classes.map(c => (
                            <Card key={c.classSessionId} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                                    <div style={{ fontSize: 26 }}>🏛</div>
                                    {c.isFormTeacher && <Badge color="purple">Form Teacher</Badge>}
                                </div>
                                <div>
                                    <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)" }}>{c.className}</div>
                                    <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>{c.sessionName}</div>
                                </div>
                            </Card>
                        ))}
                    </div>}
        </div>
    );
}

function TeacherSubjectsPage({ user }) {
    const [currentSession, setCurrentSession] = useState(null);
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const toast = useToast();

    useEffect(() => {
        api.getCurrentSession().then(r => { const sess = r.data; setCurrentSession(sess); if (!sess?.id) return { data: [] }; return api.getTeacherSubjects(user.profileId, sess.id); })
            .then(r => setSubjects(r.data || [])).catch(() => toast.error("Failed to load subjects")).finally(() => setLoading(false));
    }, []);

    return (
        <div className="fade-up">
            <SectionHeader title="My Subjects" subtitle={currentSession ? `Session: ${currentSession.sessionName}` : "Loading..."} />
            {loading ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>{Array(4).fill(0).map((_, i) => <div key={i} className="skeleton" style={{ height: 100, borderRadius: "var(--radius-lg)" }} />)}</div> :
                subjects.length === 0 ? <EmptyState icon="📚" title="No subjects assigned" desc="Ask your school admin to assign you to a subject" /> :
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>
                        {subjects.map(s => (
                            <Card key={s.classSubjectId} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                                    <div style={{ fontSize: 26 }}>📚</div>
                                    <Badge color={s.isElective ? "warn" : "blue"}>{s.isElective ? "Elective" : "Compulsory"}</Badge>
                                </div>
                                <div>
                                    <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)" }}>{s.subjectName}</div>
                                    <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 2 }}>{s.className}</div>
                                    <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 1 }}>{s.sessionName}</div>
                                </div>
                            </Card>
                        ))}
                    </div>}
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
    const [loadingTerms, setLoadingTerms] = useState(false);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [showImportScores, setShowImportScores] = useState(null);
    const [teacherSubjects, setTeacherSubjects] = useState([]);
    const [loadingExams, setLoadingExams] = useState(false);
    const toast = useToast();

    useEffect(() => {
        const load = async () => {
            try {
                const [sessRes, cfgRes] = await Promise.all([
                    api.getCurrentSession(),
                    api.getScoreConfig().catch(() => ({ data: { caWeight: 40, examWeight: 60 } })),
                ]);
                const sess = sessRes.data;
                setCurrentSession(sess);
                if (cfgRes.data) setScoreConfig(cfgRes.data);
                if (!sess?.id) return;

                const [cls, subj] = await Promise.all([
                    api.getTeacherClasses(user.profileId, sess.id),
                    api.getTeacherSubjects(user.profileId, sess.id),
                ]);
                setTeacherClasses(cls.data || []);
                setTeacherSubjects(subj.data || []);
            } catch (e) {
                toast.error(e.message || "Failed to load your classes");
            }
        };
        load();
    }, []);

    const effectiveTestMax = (exam) => exam?.testMaxScore ?? scoreConfig.caWeight ?? 40;
    const effectiveExamMax = (exam) => exam?.examMaxScore ?? scoreConfig.examWeight ?? 60;

    const handleSelectCS = async (csId) => {
        setSelectedCS(csId); setSelectedTerm(""); setExams([]); setStudents([]);
        setTerms([]);
        if (!csId) return;
        setLoadingTerms(true);
        const t = await api.getTerms(csId).catch(() => ({ data: [] }));
        setTerms(t.data || []);
        setLoadingTerms(false);
    };

    const handleSelectTerm = async (termId) => {
        setSelectedTerm(termId);
        setExams([]);
        if (!termId) return;
        setLoadingExams(true);
        try {
            const r = await api.getExaminationsByTerm(termId);
            const mine = new Set(teacherSubjects.map(s => s.classSubjectId));
            setExams((r.data || []).filter(e => mine.has(e.classSubjectId)));
        } catch (e) {
            toast.error(e.message || "Failed to load examinations");
        } finally {
            setLoadingExams(false);
        }
    };

    const handleOpenBulk = async (exam) => {
        setShowBulk(exam); setScores({}); setExistingResultIds({});
        setLoadingStudents(true);
        try {
            const [studentsRes, existingRes] = await Promise.all([api.getStudentsBySubject(exam.classSubjectId), api.getExistingScores(exam.id)]);
            const enrolled = studentsRes.data || [];
            const examScores = existingRes.data?.examScores || {};
            const resultIds = existingRes.data?.resultIds || {};
            setStudents(enrolled); setExistingResultIds(resultIds);
            const init = {}; enrolled.forEach(s => { init[s.id] = examScores[s.id] != null ? String(examScores[s.id]) : ""; }); setScores(init);
        } catch { toast.error("Failed to load enrolled students"); }
        setLoadingStudents(false);
    };

    const handleOpenBulkTest = async (exam) => {
        setShowBulkTest(exam); setTestScores({}); setExistingTestScoreIds({});
        setLoadingStudents(true);
        try {
            const [studentsRes, existingRes] = await Promise.all([api.getStudentsBySubject(exam.classSubjectId), api.getExistingScores(exam.id)]);
            const enrolled = studentsRes.data || [];
            const caScores = existingRes.data?.testScores || {};
            const testScoreIds = existingRes.data?.testScoreIds || {};
            setStudents(enrolled); setExistingTestScoreIds(testScoreIds);
            const init = {}; enrolled.forEach(s => { init[s.id] = caScores[s.id] != null ? String(caScores[s.id]) : ""; }); setTestScores(init);
        } catch { toast.error("Failed to load enrolled students"); }
        setLoadingStudents(false);
    };

    const handleSubmit = async () => {
        const entries = Object.entries(scores).filter(([, v]) => v !== "" && !isNaN(parseFloat(v)));
        if (!entries.length) { toast.warn("Enter at least one score"); return; }
        setSubmitting(true);
        try {
            const updates = entries.filter(([sid]) => existingResultIds[sid] != null || existingResultIds[String(sid)] != null);
            const inserts = entries.filter(([sid]) => existingResultIds[sid] == null && existingResultIds[String(sid)] == null);

            const getResultId = (sid) => existingResultIds[sid] ?? existingResultIds[String(sid)];

            const promises = [
                ...updates.map(([sid, sc]) =>
                    api.updateResult(getResultId(sid), { score: parseFloat(sc) })
                ),
            ];

            if (inserts.length > 0) {
                promises.push(
                    api.bulkRecordResults(
                        showBulk.id,
                        inserts.map(([sid, sc]) => ({
                            studentId: parseInt(sid),
                            score: parseFloat(sc),
                        }))
                    )
                );
            }

            await Promise.all(promises);
            toast.success(`${entries.length} exam result${entries.length !== 1 ? "s" : ""} saved`);
            setShowBulk(null);
        } catch (e) { toast.error(e.message); }
        setSubmitting(false);
    };

    const handleTestSubmit = async () => {
        const entries = Object.entries(testScores).filter(([, v]) => v !== "" && !isNaN(parseFloat(v)));
        if (!entries.length) { toast.warn("Enter at least one score"); return; }
        const isUpdate = Object.values(existingTestScoreIds).some(id => id != null);
        setSubmitting(true);
        try {
            const updates = entries.filter(([sid]) => existingTestScoreIds[sid] != null);
            const inserts = entries.filter(([sid]) => existingTestScoreIds[sid] == null);
            await Promise.all([
                ...updates.map(([sid, sc]) => api.updateTestScore(existingTestScoreIds[sid], { score: parseFloat(sc) })),
                inserts.length > 0 && api.bulkRecordTestScores(showBulkTest.id,
                    inserts.map(([sid, sc]) => ({ studentId: parseInt(sid), score: parseFloat(sc), testScoreId: null }))
                ),
            ].filter(Boolean));
            toast.success(`${entries.length} CA score${entries.length !== 1 ? "s" : ""} ${isUpdate ? "updated" : "saved"}`);
            setShowBulkTest(null);
        } catch (e) { toast.error(e.message); }
        setSubmitting(false);
    };

    return (
        <div className="fade-up">
            <SectionHeader title="Enter Results" subtitle="Record exam and CA scores" />
            <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                <Badge color="blue">CA max: {scoreConfig.caWeight}</Badge>
                <Badge color="purple">Exam max: {scoreConfig.examWeight}</Badge>
            </div>
            <Card style={{ marginBottom: 18 }}>
                <div className="grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <Select label="My Class" value={selectedCS} onChange={e => handleSelectCS(e.target.value)}>
                        <option value="">Select class</option>
                        {teacherClasses.map(c => (
                            <option key={c.classSessionId} value={c.classSessionId}>{c.className}</option>
                        ))}
                    </Select>

                    {loadingTerms ? (
                        <SelectLoader label="Term" />
                    ) : (
                        <Select label="Term" value={selectedTerm}
                            onChange={e => handleSelectTerm(e.target.value)}
                            disabled={!selectedCS}>
                            <option value="">Select term</option>
                            {terms.map(t => (
                                <option key={t.id} value={t.id}>Term {t.termNumber}</option>
                            ))}
                        </Select>
                    )}
                </div>
            </Card>
            {selectedTerm && (
                <Card>
                    <Table columns={[
                        { label: "Subject", render: r => <span style={{ fontWeight: 600 }}>{r.subjectName}</span> },
                        { label: "Exam Date", render: r => r.examDate ? new Date(r.examDate).toLocaleDateString() : <span style={{ color: "var(--text-3)" }}>TBD</span> },
                        { label: "CA/Exam", render: r => <span style={{ fontSize: 11 }}>{effectiveTestMax(r)}/{effectiveExamMax(r)}</span> },
                        {
                            label: "Action", render: r => (
                                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                    <Btn size="sm" variant="warn" onClick={() => handleOpenBulkTest(r)}>CA Scores</Btn>
                                    <Btn size="sm" variant="ghost" icon="⬆" onClick={() => setShowImportScores({ exam: r, scoreType: "CA" })}>Import CA</Btn>
                                    <Btn size="sm" variant="success" onClick={() => handleOpenBulk(r)}>Exam Results</Btn>
                                    <Btn size="sm" variant="ghost" icon="⬆" onClick={() => setShowImportScores({ exam: r, scoreType: "EXAM" })}>Import Exam</Btn>
                                </div>
                            )
                        },
                    ]} data={exams} emptyMsg="No examinations found for this term" />
                </Card>
            )}

            <Modal open={!!showBulk} onClose={() => setShowBulk(null)} title={`Exam Results: ${showBulk?.subjectName}`} width={520}>
                <div style={{ fontSize: 12, color: "var(--text-2)", marginBottom: 12, padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)" }}>
                    Exam score — max {effectiveExamMax(showBulk)} pts
                </div>
                <div style={{ maxHeight: 360, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
                    {loadingStudents ? (
                        <ScoreInputSkeleton rows={6} />
                    ) : students.length === 0 ? (
                        <EmptyState icon="🎓" title="No students enrolled" desc="No students are enrolled in this subject" />
                    ) : (students.map(s => {
                        const max = effectiveExamMax(showBulk); const raw = parseFloat(scores[s.id]);
                        return (
                            <div key={s.id} className="score-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)", gap: 8 }}>
                                <span style={{ fontSize: 13, fontWeight: 500, flex: 1, minWidth: 0 }}>{s.fullName || `${s.surname}, ${s.otherNames}`}</span>
                                <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
                                    <Input type="number" placeholder={`0–${max}`} value={scores[s.id] || ""} onChange={e => setScores(p => ({ ...p, [s.id]: e.target.value }))} style={{ width: 80, height: 36, textAlign: "center" }} />
                                    {scores[s.id] !== "" && !isNaN(raw) && <Badge color={gradeColor(gradeScore(raw / max * 100))}>{gradeScore(raw / max * 100)}</Badge>}
                                </div>
                            </div>
                        );
                    }))}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setShowBulk(null)}>Cancel</Btn>
                    <Btn loading={submitting} variant="success" onClick={handleSubmit}>
                        {Object.values(existingResultIds).some(id => id != null) ? "Update Results" : "Submit Results"}
                    </Btn>
                </div>
            </Modal>

            <Modal open={!!showBulkTest} onClose={() => setShowBulkTest(null)} title={`CA Scores: ${showBulkTest?.subjectName}`} width={520}>
                <div style={{ fontSize: 12, color: "var(warn)", marginBottom: 12, padding: "8px 12px", background: "var(--warn-dim)", borderRadius: "var(--radius)" }}>
                    CA/test score — max {effectiveTestMax(showBulkTest)} pts
                </div>
                <div style={{ maxHeight: 360, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
                    {loadingStudents ? (
                        <ScoreInputSkeleton rows={6} />
                    ) : students.length === 0 ? (
                        <EmptyState icon="🎓" title="No students enrolled" desc="No students are enrolled in this subject" />
                    ) : (students.map(s => (
                        <div key={s.id} className="score-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "var(--bg-2)", borderRadius: "var(--radius)", gap: 8 }}>
                            <span style={{ fontSize: 13, fontWeight: 500, flex: 1, minWidth: 0 }}>{s.fullName || `${s.surname}, ${s.otherNames}`}</span>
                            <Input type="number" placeholder={`0–${effectiveTestMax(showBulkTest)}`} value={testScores[s.id] || ""} onChange={e => setTestScores(p => ({ ...p, [s.id]: e.target.value }))} style={{ width: 80, height: 36, textAlign: "center", flexShrink: 0 }} />
                        </div>
                    )))}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                    <Btn variant="ghost" onClick={() => setShowBulkTest(null)}>Cancel</Btn>
                    <Btn loading={submitting} variant="warn" onClick={handleTestSubmit}>
                        {Object.values(existingTestScoreIds).some(id => id != null) ? "Update CA Scores" : "Submit CA Scores"}
                    </Btn>
                </div>
            </Modal>
            <ImportScoresModal
                open={!!showImportScores}
                onClose={() => setShowImportScores(null)}
                exam={showImportScores?.exam ?? null}
                scoreType={showImportScores?.scoreType ?? "CA"}
                effectiveTestMax={effectiveTestMax}
                effectiveExamMax={effectiveExamMax}
                onImported={() => { if (selectedTerm) handleSelectTerm(selectedTerm); }}
            />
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
            <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginBottom: 28 }}>
                <StatCard label="Enrolled Subjects" value={loading ? "—" : subjects.length} icon="📚" color="blue" />
                <StatCard label="Compulsory" value={loading ? "—" : subjects.filter(s => !s.isElective).length} icon="📋" color="green" />
                <StatCard label="Elective" value={loading ? "—" : subjects.filter(s => s.isElective).length} icon="🎯" color="purple" />
            </div>
            <Card>
                <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 16 }}>My Subjects This Session</h3>
                {loading ? <div className="skeleton" style={{ height: 120 }} /> : subjects.length === 0 ? (
                    <EmptyState icon="📚" title="No subjects yet" desc="You haven't been enrolled in any subjects" />
                ) : (
                    <div className="grid-auto-fill" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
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
    const [enrolledCS, setEnrolledCS] = useState(null); // the single class-session the student is in
    const [terms, setTerms] = useState([]);
    const [selectedTerm, setSelectedTerm] = useState("");
    const [reportCard, setReportCard] = useState(null);
    const [loading, setLoading] = useState(false);
    const [initLoading, setInitLoading] = useState(true);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const toast = useToast();

    useEffect(() => {
        const init = async () => {
            try {
                const sessRes = await api.getCurrentSession();
                const sess = sessRes.data;
                setCurrentSession(sess);
                if (!sess?.id) return;

                // Get all class-sessions in this session, find the one the student is enrolled in
                const csRes = await api.getClassSessions(sess.id);
                const allCS = csRes.data || [];

                for (const cs of allCS) {
                    try {
                        const subjRes = await api.getStudentSubjects(user.profileId, cs.id);
                        if (subjRes.data && subjRes.data.length > 0) {
                            // Found their class — load its terms
                            setEnrolledCS(cs);
                            const termRes = await api.getTerms(cs.id);
                            setTerms(termRes.data || []);
                            return;
                        }
                    } catch { /* not in this class, try next */ }
                }
            } catch { }
            finally { setInitLoading(false); }
        };
        init();
    }, []);

    const handleSelectTerm = async (termId) => {
        setSelectedTerm(termId);
        setReportCard(null);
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
                {initLoading ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Spinner size={16} color="var(--accent)" />
                        <span style={{ fontSize: 13, color: "var(--text-2)" }}>Loading your class…</span>
                    </div>
                ) : !enrolledCS ? (
                    <div style={{ fontSize: 13, color: "var(--text-3)" }}>
                        You are not enrolled in any class for the current session.
                    </div>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "var(--accent-dim)", borderRadius: "var(--radius)", border: "1px solid rgba(79,142,247,0.25)" }}>
                            <span style={{ fontSize: 16 }}>🏛</span>
                            <div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--accent)" }}>{enrolledCS.className}</div>
                                <div style={{ fontSize: 11, color: "var(--text-2)" }}>{currentSession?.sessionName}</div>
                            </div>
                        </div>
                        <Select label="Select Term" value={selectedTerm} onChange={e => handleSelectTerm(e.target.value)}>
                            <option value="">Choose a term</option>
                            {terms.map(t => <option key={t.id} value={t.id}>Term {t.termNumber}</option>)}
                        </Select>
                    </div>
                )}
            </Card>

            {loading && <div style={{ textAlign: "center", padding: 40 }}><Spinner size={32} /></div>}

            {reportCard && !loading && (
                <div className="fade-up">
                    <Card style={{ marginBottom: 16, background: "linear-gradient(135deg, rgba(79,142,247,0.1), rgba(52,211,153,0.05))", borderColor: "var(--accent)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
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
                                        <span style={{ fontWeight: 700, color: "var(--accent)", marginLeft: 6 }}>#{reportCard.position ?? "—"}</span>
                                    </div>
                                ) : (
                                    <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: 4 }}>
                                        Average · Term Grade
                                        <span style={{ fontWeight: 700, color: "var(--accent-2)", marginLeft: 6 }}>{reportCard.termGrade ?? "—"}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </Card>
                    <Card>
                        <Table
                            columns={[
                                { label: "Subject", render: r => <span style={{ fontWeight: 600 }}>{r.subjectName}</span> },
                                {
                                    label: "CA Score", render: r => r.testScore != null
                                        ? <span>{fmtScore(r.testScore)}<span style={{ fontSize: 11, color: "var(--text-3)" }}>/{fmtScore(r.testMaxScore ?? 40)}</span></span>
                                        : <span style={{ color: "var(--text-3)" }}>—</span>
                                },
                                {
                                    label: "Exam Score", render: r => r.examScore != null
                                        ? <span>{fmtScore(r.examScore)}<span style={{ fontSize: 11, color: "var(--text-3)" }}>/{fmtScore(r.examMaxScore ?? 60)}</span></span>
                                        : <span style={{ color: "var(--text-3)" }}>—</span>
                                },
                                {
                                    label: "Total", render: r => r.combinedScore != null
                                        ? <span style={{ fontWeight: 700 }}>{fmtScore(r.combinedScore)}</span>
                                        : <span style={{ color: "var(--text-3)" }}>—</span>
                                },
                                { label: "Grade", render: r => r.grade ? <Badge color={gradeColor(r.grade)}>{r.grade}</Badge> : <span style={{ color: "var(--text-3)" }}>—</span> },
                            ]}
                            data={reportCard.entries || []}
                            emptyMsg="No results available"
                        />
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 20, padding: "16px 16px 0", borderTop: "1px solid var(--border)", marginTop: 16, flexWrap: "wrap" }}>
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
                            <Btn size="sm" variant="ghost"
                                icon={downloadingPdf ? undefined : "⬇"}
                                loading={downloadingPdf}
                                onClick={async () => {
                                    setDownloadingPdf(true);
                                    await exportReportCardPDF({ reportCard, schoolName: user?.schoolName });
                                    setDownloadingPdf(false);
                                }}>
                                {downloadingPdf ? "Preparing…" : "Download PDF"}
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
    const [downloadingPdf, setDownloadingPdf] = useState(false);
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
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
                            <div>
                                <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "var(--font-head)" }}>{transcript.studentName}</div>
                                <div style={{ color: "var(--text-2)", fontSize: 13 }}>Session: {transcript.sessionName}</div>
                                {transcript.sessionAveragePercentage != null && (
                                    <div style={{ fontSize: 13, color: "var(--accent)", marginTop: 4, fontWeight: 600 }}>
                                        Session Average: {transcript.sessionAveragePercentage.toFixed(1)}%
                                    </div>
                                )}
                            </div>
                            <Btn size="sm" variant="ghost" icon={downloadingPdf ? undefined : "⬇"}
                                loading={downloadingPdf}
                                onClick={async () => {
                                    setDownloadingPdf(true);
                                    await exportTranscriptPDF({ transcript, schoolName: user?.schoolName });
                                    setDownloadingPdf(false);
                                }}>
                                {downloadingPdf ? "Preparing…" : "Download PDF"}
                            </Btn>
                        </div>
                    </Card>
                    {(transcript.terms || []).map(term => (
                        <Card key={term.termNumber}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
                                <h3 style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-head)" }}>Term {term.termNumber}</h3>
                                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>Avg: {term.averageScore?.toFixed(1)}%</div>
                            </div>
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
            <div className="grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                <Card>
                    <h3 style={{ fontSize: 15, fontWeight: 700, fontFamily: "var(--font-head)", marginBottom: 6 }}>Account Info</h3>
                    <p style={{ fontSize: 13, color: "var(--text-2)", marginBottom: 20 }}>Your current account details</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                        {[
                            { label: "Email", value: user.email },
                            { label: "Role", value: user.role },
                            { label: "School", value: user.schoolName || "Platform Admin" },
                            { label: "School ID", value: user.schoolId || "N/A" },
                        ].map((item, i) => (
                            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)", flexWrap: "wrap", gap: 6 }}>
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
    const [page, setPageState] = useState(() => {
        return sessionStorage.getItem("bs_page") || "dashboard";
    });
    const [drawerOpen, setDrawerOpen] = useState(false);

    const setPage = useCallback((newPage) => {
        sessionStorage.setItem("bs_page", newPage);
        setPageState(newPage);
    }, []);

    const openDrawer = useCallback(() => setDrawerOpen(true), []);
    const closeDrawer = useCallback(() => setDrawerOpen(false), []);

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
            if (page === "report-cards") return <ReportCardsPage />;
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
        <MobileNavContext.Provider value={{ drawerOpen, openDrawer, closeDrawer }}>
            <div style={{ display: "flex", minHeight: "100vh", flexDirection: "column" }}>
                <MobileTopbar currentPage={page} role={user.role} />
                <div style={{ display: "flex", flex: 1 }}>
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
            </div>
        </MobileNavContext.Provider>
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
    const [showRegister, setShowRegister] = useState(false);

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

    return user ? <AppShell /> : (
        new URLSearchParams(window.location.search).get("view") === "register"
            ? <RegisterPage />
            : <LoginPage />
    );
}