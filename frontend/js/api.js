/**
 * API client for the Portfolio backend.
 * All frontend→backend calls go through this module.
 */

const API_BASE = 'http://localhost:8000';

/** Generic fetch wrapper with error handling. */
async function apiFetch(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, options);

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const json = await res.json();
      detail = json.detail || JSON.stringify(json);
    } catch (_) {}
    throw new Error(detail);
  }

  // 204 No Content
  if (res.status === 204) return null;

  return res.json();
}

// ---- Public endpoints ----

export const getProfile      = ()  => apiFetch('/api/profile');
export const getSkills       = ()  => apiFetch('/api/skills');
export const getProjects     = ()  => apiFetch('/api/projects');
export const getProject      = id  => apiFetch(`/api/projects/${id}`);
export const getExperience   = ()  => apiFetch('/api/experience');
export const getEducation    = ()  => apiFetch('/api/education');
export const getCertificates = ()  => apiFetch('/api/certificates');
export const getAchievements = ()  => apiFetch('/api/achievements');

export const sendContactMessage = body =>
  apiFetch('/api/contact/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

// ---- Auth ----

export async function login(username, password) {
  const form = new URLSearchParams();
  form.set('username', username);
  form.set('password', password);
  const data = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  if (data.access_token) {
    localStorage.setItem('admin_token', data.access_token);
    localStorage.setItem('admin_username', data.username || username);
  }
  return data;
}

export function logout() {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_username');
}

export function getToken() {
  return localStorage.getItem('admin_token');
}

export function isLoggedIn() {
  return !!getToken();
}

// ---- Authenticated helper ----

function authHeaders(extra = {}) {
  return { Authorization: `Bearer ${getToken()}`, ...extra };
}

function authFetch(path, options = {}) {
  options.headers = { ...authHeaders(), ...(options.headers || {}) };
  return apiFetch(path, options);
}

// ---- Admin endpoints ----

export const getStats = () => authFetch('/api/stats');
export const getMe    = () => authFetch('/api/auth/me');

export const changePassword = body =>
  authFetch('/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

// Profile
export const updateProfile = body =>
  authFetch('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const uploadProfilePhoto = formData =>
  authFetch('/api/profile/photo', { method: 'POST', body: formData });

export const uploadResume = formData =>
  authFetch('/api/profile/resume', { method: 'POST', body: formData });

// Skills
export const createSkill = body =>
  authFetch('/api/skills', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const updateSkill = (id, body) =>
  authFetch(`/api/skills/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const deleteSkill = id =>
  authFetch(`/api/skills/${id}`, { method: 'DELETE' });

// Projects
export const createProject = formData =>
  authFetch('/api/projects', { method: 'POST', body: formData });

export const updateProject = (id, formData) =>
  authFetch(`/api/projects/${id}`, { method: 'PUT', body: formData });

export const deleteProject = id =>
  authFetch(`/api/projects/${id}`, { method: 'DELETE' });

// Certificates
export const createCertificate = formData =>
  authFetch('/api/certificates', { method: 'POST', body: formData });

export const updateCertificate = (id, formData) =>
  authFetch(`/api/certificates/${id}`, { method: 'PUT', body: formData });

export const deleteCertificate = id =>
  authFetch(`/api/certificates/${id}`, { method: 'DELETE' });

// Education
export const createEducation = body =>
  authFetch('/api/education', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const updateEducation = (id, body) =>
  authFetch(`/api/education/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const deleteEducation = id =>
  authFetch(`/api/education/${id}`, { method: 'DELETE' });

// Experience
export const createExperience = body =>
  authFetch('/api/experience', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const updateExperience = (id, body) =>
  authFetch(`/api/experience/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const deleteExperience = id =>
  authFetch(`/api/experience/${id}`, { method: 'DELETE' });

// Achievements
export const createAchievement = body =>
  authFetch('/api/achievements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const updateAchievement = (id, body) =>
  authFetch(`/api/achievements/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const deleteAchievement = id =>
  authFetch(`/api/achievements/${id}`, { method: 'DELETE' });

// Contact messages
export const getMessages  = ()  => authFetch('/api/contact/messages');
export const markRead     = id  => authFetch(`/api/contact/messages/${id}/read`, { method: 'PUT' });
export const deleteMessage = id => authFetch(`/api/contact/messages/${id}`, { method: 'DELETE' });

// ---- URL helpers ----

export function fileUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_BASE}/static/${path}`;
}

export const RESUME_DOWNLOAD_URL = `${API_BASE}/api/profile/resume/download`;
