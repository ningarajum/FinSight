const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5001/api";
const TOKEN_KEY = "finsight_token";
const USER_KEY = "finsight_user";

export function getStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const userRaw = localStorage.getItem(USER_KEY);
    const user = userRaw ? JSON.parse(userRaw) : null;
    return token && user ? { token, user } : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(path, options = {}) {
  const session = getStoredSession();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Unexpected response from server (HTTP ${res.status}).`);
  }

  if (!res.ok || data.success === false) {
    throw new Error(data.message || `Request failed (HTTP ${res.status})`);
  }

  return data;
}

async function downloadBlob(path) {
  const session = getStoredSession();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {}
  });
  if (!res.ok) {
    throw new Error(`Export failed (HTTP ${res.status})`);
  }
  return res.blob();
}

export const publicApi = {
  sendContact: (payload) => request("/public/contact", { method: "POST", body: JSON.stringify(payload) })
};

export const authApi = {
  login: (payload) => request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  register: (payload) => request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  launchDemo: () => request("/auth/demo", { method: "POST" }),
  updateSettings: (payload) => request("/auth/settings", { method: "PATCH", body: JSON.stringify(payload) }),
  updateProfile: (payload) => request("/auth/profile", { method: "PATCH", body: JSON.stringify(payload) }),
  changePassword: (payload) => request("/auth/change-password", { method: "POST", body: JSON.stringify(payload) })
};

export const transactionApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== "all") query.set(k, v);
    });
    const qs = query.toString();
    return request(`/transactions${qs ? `?${qs}` : ""}`);
  },
  create: (payload) => request("/transactions", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) => request(`/transactions/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  remove: (id) => request(`/transactions/${id}`, { method: "DELETE" }),
  downloadCsv: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== "all") query.set(k, v);
    });
    const qs = query.toString();
    return downloadBlob(`/transactions/export/csv${qs ? `?${qs}` : ""}`);
  }
};

export const budgetApi = {
  list: (month) => request(`/budgets${month ? `?month=${encodeURIComponent(month)}` : ""}`),
  upsert: (payload) => request("/budgets", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) => request(`/budgets/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  remove: (id) => request(`/budgets/${id}`, { method: "DELETE" })
};

export const analyticsApi = {
  overview: (month) => request(`/analytics/overview${month ? `?month=${encodeURIComponent(month)}` : ""}`),
  forecast: (months = 6) => request(`/analytics/forecast?months=${months}`),
  simulate: (payload) => request("/analytics/simulate", { method: "POST", body: JSON.stringify(payload) }),
  listScenarios: () => request("/analytics/scenarios"),
  saveScenario: (payload) => request("/analytics/scenarios", { method: "POST", body: JSON.stringify(payload) }),
  deleteScenario: (id) => request(`/analytics/scenarios/${id}`, { method: "DELETE" })
};

export const reportApi = {
  summary: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.set(k, v);
    });
    const qs = query.toString();
    return request(`/reports/summary${qs ? `?${qs}` : ""}`);
  },
  downloadCsv: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.set(k, v);
    });
    const qs = query.toString();
    return downloadBlob(`/reports/export/csv${qs ? `?${qs}` : ""}`);
  },
  downloadPdf: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.set(k, v);
    });
    const qs = query.toString();
    return downloadBlob(`/reports/export/pdf${qs ? `?${qs}` : ""}`);
  }
};

export const notificationApi = {
  list: () => request("/notifications"),
  sync: () => request("/notifications/sync", { method: "POST" }),
  markRead: (id, isRead = true) =>
    request(`/notifications/${id}/read`, { method: "PATCH", body: JSON.stringify({ isRead }) }),
  markAllRead: () => request("/notifications/read-all", { method: "PATCH" }),
  remove: (id) => request(`/notifications/${id}`, { method: "DELETE" })
};

export const recurringApi = {
  list: () => request("/recurring"),
  create: (payload) => request("/recurring", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) => request(`/recurring/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  toggle: (id) => request(`/recurring/${id}/toggle`, { method: "PATCH" }),
  processDue: () => request("/recurring/process-due", { method: "POST" }),
  remove: (id) => request(`/recurring/${id}`, { method: "DELETE" })
};

export const goalApi = {
  list: () => request("/goals"),
  create: (payload) => request("/goals", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) => request(`/goals/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  remove: (id) => request(`/goals/${id}`, { method: "DELETE" })
};

export const teamApi = {
  list: () => request("/team"),
  invite: (payload) => request("/team/invite", { method: "POST", body: JSON.stringify(payload) }),
  updateMember: (id, payload) => request(`/team/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  removeMember: (id) => request(`/team/${id}`, { method: "DELETE" })
};

export const activityApi = {
  list: (entityType = "all") =>
    request(`/activity${entityType && entityType !== "all" ? `?entityType=${encodeURIComponent(entityType)}` : ""}`)
};

export const businessApi = {
  get: () => request("/business"),
  update: (payload) => request("/business", { method: "PUT", body: JSON.stringify(payload) })
};
