/**
 * Admin Dashboard – Main JavaScript
 */

import {
  isLoggedIn, logout, getToken, getMe,
  getStats, getProfile, updateProfile,
  uploadProfilePhoto, uploadResume,
  getSkills, createSkill, updateSkill, deleteSkill,
  getProjects, createProject, updateProject, deleteProject,
  getCertificates, createCertificate, updateCertificate, deleteCertificate,
  getEducation, createEducation, updateEducation, deleteEducation,
  getExperience, createExperience, updateExperience, deleteExperience,
  getAchievements, createAchievement, updateAchievement, deleteAchievement,
  getMessages, markRead, deleteMessage,
  changePassword, fileUrl,
} from '../../js/api.js';

const API_BASE = 'http://localhost:8000';

// ---- Auth guard ----
if (!isLoggedIn()) {
  window.location.href = 'login.html';
}

// ============================================================
// Navigation
// ============================================================

const pageMap = {
  overview:     'page-overview',
  profile:      'page-profile',
  skills:       'page-skills',
  projects:     'page-projects',
  experience:   'page-experience',
  education:    'page-education',
  certificates: 'page-certificates',
  achievements: 'page-achievements',
  messages:     'page-messages',
  settings:     'page-settings',
};

const pageTitles = {
  overview:     'Dashboard',
  profile:      'Profile Management',
  skills:       'Skills Management',
  projects:     'Projects',
  experience:   'Experience',
  education:    'Education',
  certificates: 'Certificates',
  achievements: 'Achievements',
  messages:     'Contact Messages',
  settings:     'Settings',
};

let currentPage = 'overview';

function navigate(page) {
  if (!pageMap[page]) return;

  // Hide all, show target
  document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageMap[page])?.classList.add('active');

  // Update sidebar active
  document.querySelectorAll('.sidebar-nav a').forEach(a => {
    a.classList.toggle('active', a.dataset.page === page);
  });

  // Update topbar title
  document.getElementById('topbar-title').textContent = pageTitles[page] || page;

  currentPage = page;

  // Load page data
  const loaders = {
    overview:     loadStats,
    profile:      loadProfilePage,
    skills:       loadSkillsPage,
    projects:     loadProjectsPage,
    experience:   loadExpPage,
    education:    loadEduPage,
    certificates: loadCertsPage,
    achievements: loadAchPage,
    messages:     loadMessagesPage,
  };
  if (loaders[page]) loaders[page]();

  // Close sidebar on mobile
  document.getElementById('sidebar')?.classList.remove('open');
}

// Make navigate global so buttons in HTML can call it
window.navigate = navigate;

// Sidebar nav click
document.querySelectorAll('.sidebar-nav a[data-page]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    navigate(a.dataset.page);
  });
});

// Mobile sidebar toggle
document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
  document.getElementById('sidebar')?.classList.toggle('open');
});

// Logout
document.getElementById('btn-logout')?.addEventListener('click', () => {
  logout();
  window.location.href = 'login.html';
});

// ============================================================
// Helpers
// ============================================================

function showAlert(id, type, msg, duration = 4000) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `alert alert-${type} show`;
  el.innerHTML = msg;
  if (duration) setTimeout(() => el.classList.remove('show'), duration);
}

function fmtDate(str) {
  if (!str) return '—';
  try { return new Date(str).toLocaleDateString('en-IN', { year: 'numeric', month: 'short' }); }
  catch { return str; }
}

// ============================================================
// Confirm dialog
// ============================================================

let _confirmResolve = null;

function confirm(title, message) {
  return new Promise(resolve => {
    _confirmResolve = resolve;
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    document.getElementById('confirm-overlay').classList.add('open');
  });
}

document.getElementById('confirm-ok')?.addEventListener('click', () => {
  document.getElementById('confirm-overlay').classList.remove('open');
  _confirmResolve?.(true);
});

document.getElementById('confirm-cancel')?.addEventListener('click', () => {
  document.getElementById('confirm-overlay').classList.remove('open');
  _confirmResolve?.(false);
});

// ============================================================
// Modal helpers
// ============================================================

function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

// Close buttons
document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.dataset.close));
});

// Close on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// ============================================================
// Tags input
// ============================================================

function setupTagsInput(wrapId, inputId, hiddenId) {
  const wrap    = document.getElementById(wrapId);
  const input   = document.getElementById(inputId);
  const hidden  = document.getElementById(hiddenId);
  if (!wrap || !input || !hidden) return;

  function getTags() {
    return JSON.parse(hidden.value || '[]');
  }

  function setTags(tags) {
    hidden.value = JSON.stringify(tags);
    renderTags(tags);
  }

  function renderTags(tags) {
    wrap.querySelectorAll('.tag-chip').forEach(c => c.remove());
    tags.forEach((tag, i) => {
      const chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.innerHTML = `${tag} <button type="button" data-i="${i}">×</button>`;
      chip.querySelector('button').addEventListener('click', () => {
        const t = getTags();
        t.splice(i, 1);
        setTags(t);
      });
      wrap.insertBefore(chip, input);
    });
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      const tags = getTags();
      if (!tags.includes(val)) {
        tags.push(val);
        setTags(tags);
      }
      input.value = '';
    }
  });

  // Return setTags so we can populate from data
  return setTags;
}

// ============================================================
// OVERVIEW / STATS
// ============================================================

async function loadStats() {
  const grid = document.getElementById('stats-grid');
  grid.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    const s = await getStats();

    const items = [
      { icon: '💻', label: 'Projects',      value: s.total_projects,      bg: '#DBEAFE', color: '#1E40AF' },
      { icon: '📜', label: 'Certificates',  value: s.total_certificates,  bg: '#EDE9FE', color: '#5B21B6' },
      { icon: '⚡', label: 'Skills',        value: s.total_skills,        bg: '#D1FAE5', color: '#065F46' },
      { icon: '⭐', label: 'Achievements',  value: s.total_achievements,  bg: '#FEF3C7', color: '#92400E' },
      { icon: '💼', label: 'Experience',    value: s.total_experience,    bg: '#FCE7F3', color: '#9D174D' },
      { icon: '✉️', label: 'Unread Msgs',   value: s.unread_messages,     bg: '#FEE2E2', color: '#991B1B' },
    ];

    grid.innerHTML = items.map(it => `
      <div class="stat-card">
        <div class="stat-icon" style="background:${it.bg}; color:${it.color}">${it.icon}</div>
        <div class="stat-info">
          <span>${it.label}</span>
          <strong>${it.value}</strong>
        </div>
      </div>
    `).join('');

    // Update unread badge
    const badge = document.getElementById('unread-badge');
    if (badge) {
      badge.textContent = s.unread_messages;
      badge.style.display = s.unread_messages > 0 ? 'inline-block' : 'none';
    }

  } catch (err) {
    grid.innerHTML = `<p style="color:var(--danger);padding:16px">${err.message}</p>`;
  }
}

// ============================================================
// PROFILE
// ============================================================

async function loadProfilePage() {
  try {
    const p = await getProfile();
    if (!p) return;

    const fields = ['full_name', 'professional_title', 'introduction', 'about_me', 'email', 'linkedin_url', 'github_url'];
    fields.forEach(f => {
      const el = document.getElementById(`p-${f}`);
      if (el) el.value = p[f] || '';
    });

    // Photo preview
    if (p.profile_photo_path) {
      const photoWrap = document.getElementById('photo-preview');
      photoWrap.innerHTML = `<img src="${API_BASE}/static/${p.profile_photo_path}" alt="Profile Photo" style="max-height:160px;border-radius:8px">`;
    }

    // Resume preview
    if (p.resume_path) {
      const resumeWrap = document.getElementById('resume-preview');
      resumeWrap.innerHTML = `<div style="text-align:center;color:var(--electric)">
        <div style="font-size:3rem">📄</div>
        <div style="font-size:.85rem;font-weight:600;margin-top:6px">Resume uploaded</div>
        <a href="${API_BASE}/static/${p.resume_path}" target="_blank" class="btn btn-sm btn-outline" style="margin-top:8px">View</a>
      </div>`;
    }

    // Update sidebar username
    const usernameEl = document.getElementById('sidebar-username');
    if (usernameEl && p.full_name) usernameEl.textContent = p.full_name.split(' ')[0];

  } catch (err) {
    console.warn('Profile load error:', err.message);
  }
}

// Save profile text
document.getElementById('btn-save-profile')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-save-profile');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  const body = {};
  ['full_name', 'professional_title', 'introduction', 'about_me', 'email', 'linkedin_url', 'github_url'].forEach(f => {
    const el = document.getElementById(`p-${f}`);
    if (el?.value) body[f] = el.value.trim();
  });

  try {
    await updateProfile(body);
    showAlert('profile-alert', 'success', '✅ Profile saved successfully.');
  } catch (err) {
    showAlert('profile-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = '💾 Save Profile';
  }
});

// Upload photo
document.getElementById('btn-upload-photo')?.addEventListener('click', async () => {
  const file = document.getElementById('photo-file')?.files[0];
  if (!file) { showAlert('photo-alert', 'warning', '⚠️ Please select a photo first.'); return; }

  const btn = document.getElementById('btn-upload-photo');
  btn.disabled = true;
  btn.textContent = 'Uploading…';

  const fd = new FormData();
  fd.append('file', file);

  try {
    const res = await uploadProfilePhoto(fd);
    const photoWrap = document.getElementById('photo-preview');
    photoWrap.innerHTML = `<img src="${API_BASE}/static/${res.path}" alt="Profile Photo" style="max-height:160px;border-radius:8px">`;
    showAlert('photo-alert', 'success', '✅ Photo uploaded.');
  } catch (err) {
    showAlert('photo-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = '📤 Upload Photo';
  }
});

// File input preview for photo
document.getElementById('photo-file')?.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    document.getElementById('photo-preview').innerHTML =
      `<img src="${ev.target.result}" style="max-height:160px;border-radius:8px">`;
  };
  reader.readAsDataURL(file);
});

// Upload resume
document.getElementById('btn-upload-resume')?.addEventListener('click', async () => {
  const file = document.getElementById('resume-file')?.files[0];
  if (!file) { showAlert('resume-alert', 'warning', '⚠️ Please select a PDF first.'); return; }

  const btn = document.getElementById('btn-upload-resume');
  btn.disabled = true;
  btn.textContent = 'Uploading…';

  const fd = new FormData();
  fd.append('file', file);

  try {
    const res = await uploadResume(fd);
    document.getElementById('resume-preview').innerHTML = `
      <div style="text-align:center;color:var(--electric)">
        <div style="font-size:3rem">📄</div>
        <div style="font-size:.85rem;font-weight:600;margin-top:6px">Resume uploaded</div>
        <a href="${API_BASE}/static/${res.path}" target="_blank" class="btn btn-sm btn-outline" style="margin-top:8px">View</a>
      </div>`;
    showAlert('resume-alert', 'success', '✅ Resume uploaded.');
  } catch (err) {
    showAlert('resume-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = '📤 Upload Resume';
  }
});

// ============================================================
// SKILLS
// ============================================================

let _skillsData = [];

async function loadSkillsPage() {
  const tbody  = document.getElementById('skills-tbody');
  const loader = document.getElementById('skills-loading');
  tbody.innerHTML = '';
  loader.style.display = 'flex';

  try {
    const { skills } = await getSkills();
    _skillsData = skills;
    loader.style.display = 'none';

    if (!skills.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:30px">No skills yet.</td></tr>';
      return;
    }

    tbody.innerHTML = skills.map(s => `
      <tr>
        <td><strong>${s.name}</strong></td>
        <td><span class="badge badge-primary">${s.category}</span></td>
        <td>${s.display_order}</td>
        <td class="table-actions">
          <button class="btn btn-sm btn-outline" onclick="editSkill(${s.id})">✏️ Edit</button>
          <button class="btn btn-sm btn-danger" onclick="removeSkill(${s.id}, '${s.name.replace(/'/g, "\\'")}')">🗑️</button>
        </td>
      </tr>
    `).join('');

  } catch (err) {
    loader.style.display = 'none';
    tbody.innerHTML = `<tr><td colspan="4" style="color:var(--danger);padding:16px">${err.message}</td></tr>`;
  }
}

document.getElementById('btn-add-skill')?.addEventListener('click', () => {
  document.getElementById('skill-modal-title').textContent = 'Add Skill';
  document.getElementById('skill-id').value = '';
  document.getElementById('skill-name').value = '';
  document.getElementById('skill-category').value = '';
  document.getElementById('skill-order').value = '0';
  openModal('skill-modal');
});

window.editSkill = function(id) {
  const s = _skillsData.find(x => x.id === id);
  if (!s) return;
  document.getElementById('skill-modal-title').textContent = 'Edit Skill';
  document.getElementById('skill-id').value = id;
  document.getElementById('skill-name').value = s.name;
  document.getElementById('skill-category').value = s.category;
  document.getElementById('skill-order').value = s.display_order;
  openModal('skill-modal');
};

window.removeSkill = async function(id, name) {
  const ok = await confirm('Delete Skill', `Delete "${name}"? This cannot be undone.`);
  if (!ok) return;
  try {
    await deleteSkill(id);
    showAlert('skills-alert', 'success', '✅ Skill deleted.');
    loadSkillsPage();
  } catch (err) {
    showAlert('skills-alert', 'error', `❌ ${err.message}`);
  }
};

document.getElementById('btn-save-skill')?.addEventListener('click', async () => {
  const id  = document.getElementById('skill-id').value;
  const name = document.getElementById('skill-name').value.trim();
  const cat  = document.getElementById('skill-category').value;
  const ord  = parseInt(document.getElementById('skill-order').value) || 0;

  if (!name || !cat) {
    alert('Skill name and category are required.'); return;
  }

  const btn = document.getElementById('btn-save-skill');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  try {
    if (id) {
      await updateSkill(parseInt(id), { name, category: cat, display_order: ord });
    } else {
      await createSkill({ name, category: cat, display_order: ord });
    }
    closeModal('skill-modal');
    showAlert('skills-alert', 'success', `✅ Skill ${id ? 'updated' : 'created'}.`);
    loadSkillsPage();
  } catch (err) {
    showAlert('skills-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Skill';
  }
});

// ============================================================
// PROJECTS
// ============================================================

let _projectsData = [];

// Set up tags inputs for projects modal
const setHighlights = setupTagsInput('highlights-wrap', 'highlights-input', 'proj-highlights');
const setTechTags   = setupTagsInput('tech-wrap', 'tech-input', 'proj-technologies');

// Screenshot preview
document.getElementById('proj-screenshot')?.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    document.getElementById('proj-img-preview').innerHTML =
      `<img src="${ev.target.result}" style="max-height:160px;border-radius:8px">`;
  };
  reader.readAsDataURL(file);
});

async function loadProjectsPage() {
  const tbody  = document.getElementById('projects-tbody');
  const loader = document.getElementById('projects-loading');
  tbody.innerHTML = '';
  loader.style.display = 'flex';

  try {
    _projectsData = await getProjects();
    loader.style.display = 'none';

    if (!_projectsData.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px">No projects yet. Add your first project.</td></tr>';
      return;
    }

    tbody.innerHTML = _projectsData.map(p => {
      const thumb = p.screenshot_path
        ? `<img class="table-thumb" src="${API_BASE}/static/${p.screenshot_path}" alt="${p.name}">`
        : `<div class="table-thumb-placeholder">💻</div>`;
      const tech = Array.isArray(p.technologies_used) ? p.technologies_used.slice(0, 3).join(', ') : '';
      return `
        <tr>
          <td>${thumb}</td>
          <td><strong>${p.name}</strong></td>
          <td style="max-width:200px;white-space:normal;font-size:.82rem;color:var(--text-muted)">${tech}</td>
          <td>${p.is_featured ? '<span class="badge badge-primary">Featured</span>' : '<span class="badge badge-gray">No</span>'}</td>
          <td class="table-actions">
            <button class="btn btn-sm btn-outline" onclick="editProject(${p.id})">✏️</button>
            <button class="btn btn-sm btn-danger" onclick="removeProject(${p.id}, '${p.name.replace(/'/g, "\\'")}')">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');

  } catch (err) {
    loader.style.display = 'none';
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--danger);padding:16px">${err.message}</td></tr>`;
  }
}

document.getElementById('btn-add-project')?.addEventListener('click', () => {
  document.getElementById('project-modal-title').textContent = 'Add Project';
  document.getElementById('project-id').value = '';
  document.getElementById('proj-name').value = '';
  document.getElementById('proj-desc').value = '';
  document.getElementById('proj-github').value = '';
  document.getElementById('proj-demo').value = '';
  document.getElementById('proj-featured').value = '0';
  document.getElementById('proj-order').value = '0';
  document.getElementById('proj-screenshot').value = '';
  document.getElementById('proj-img-preview').innerHTML = '<div class="placeholder-text">🖼️ No screenshot uploaded</div>';
  setHighlights?.([]);
  setTechTags?.([]);
  openModal('project-modal');
});

window.editProject = function(id) {
  const p = _projectsData.find(x => x.id === id);
  if (!p) return;
  document.getElementById('project-modal-title').textContent = 'Edit Project';
  document.getElementById('project-id').value = id;
  document.getElementById('proj-name').value = p.name || '';
  document.getElementById('proj-desc').value = p.description || '';
  document.getElementById('proj-github').value = p.github_url || '';
  document.getElementById('proj-demo').value = p.live_demo_url || '';
  document.getElementById('proj-featured').value = p.is_featured ? '1' : '0';
  document.getElementById('proj-order').value = p.display_order || 0;

  if (p.screenshot_path) {
    document.getElementById('proj-img-preview').innerHTML =
      `<img src="${API_BASE}/static/${p.screenshot_path}" style="max-height:160px;border-radius:8px">`;
  }

  setHighlights?.(Array.isArray(p.highlights) ? p.highlights : []);
  setTechTags?.(Array.isArray(p.technologies_used) ? p.technologies_used : []);
  openModal('project-modal');
};

window.removeProject = async function(id, name) {
  const ok = await confirm('Delete Project', `Delete "${name}"? This will also delete the screenshot.`);
  if (!ok) return;
  try {
    await deleteProject(id);
    showAlert('projects-alert', 'success', '✅ Project deleted.');
    loadProjectsPage();
  } catch (err) {
    showAlert('projects-alert', 'error', `❌ ${err.message}`);
  }
};

document.getElementById('btn-save-project')?.addEventListener('click', async () => {
  const id = document.getElementById('project-id').value;
  const name = document.getElementById('proj-name').value.trim();
  if (!name) { alert('Project name is required.'); return; }

  const fd = new FormData();
  fd.append('name', name);
  fd.append('description', document.getElementById('proj-desc').value.trim());
  fd.append('highlights',         document.getElementById('proj-highlights').value || '[]');
  fd.append('technologies_used',  document.getElementById('proj-technologies').value || '[]');
  fd.append('github_url',         document.getElementById('proj-github').value.trim());
  fd.append('live_demo_url',      document.getElementById('proj-demo').value.trim());
  fd.append('is_featured',        document.getElementById('proj-featured').value);
  fd.append('display_order',      document.getElementById('proj-order').value);

  const screenshotFile = document.getElementById('proj-screenshot')?.files[0];
  if (screenshotFile) fd.append('screenshot', screenshotFile);

  const btn = document.getElementById('btn-save-project');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  try {
    if (id) {
      await updateProject(parseInt(id), fd);
    } else {
      await createProject(fd);
    }
    closeModal('project-modal');
    showAlert('projects-alert', 'success', `✅ Project ${id ? 'updated' : 'created'}.`);
    loadProjectsPage();
  } catch (err) {
    showAlert('projects-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Project';
  }
});

// ============================================================
// EXPERIENCE
// ============================================================

let _expData = [];

const setExpDesc = setupTagsInput('exp-desc-wrap', 'exp-desc-input', 'exp-desc-hidden');

async function loadExpPage() {
  const tbody  = document.getElementById('exp-tbody');
  const loader = document.getElementById('exp-loading');
  tbody.innerHTML = '';
  loader.style.display = 'flex';

  try {
    _expData = await getExperience();
    loader.style.display = 'none';

    if (!_expData.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px">No experience records yet.</td></tr>';
      return;
    }

    tbody.innerHTML = _expData.map(e => `
      <tr>
        <td><strong>${e.organisation}</strong></td>
        <td>${e.position}</td>
        <td>${e.location || '—'}</td>
        <td>${e.is_current ? '<span class="badge badge-success">Current</span>' : '<span class="badge badge-gray">Past</span>'}</td>
        <td class="table-actions">
          <button class="btn btn-sm btn-outline" onclick="editExp(${e.id})">✏️</button>
          <button class="btn btn-sm btn-danger" onclick="removeExp(${e.id}, '${e.organisation.replace(/'/g, "\\'")}')">🗑️</button>
        </td>
      </tr>
    `).join('');

  } catch (err) {
    loader.style.display = 'none';
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--danger)">${err.message}</td></tr>`;
  }
}

document.getElementById('btn-add-exp')?.addEventListener('click', () => {
  document.getElementById('exp-modal-title').textContent = 'Add Experience';
  document.getElementById('exp-id').value = '';
  document.getElementById('exp-org').value = '';
  document.getElementById('exp-pos').value = '';
  document.getElementById('exp-loc').value = '';
  document.getElementById('exp-start').value = '';
  document.getElementById('exp-end').value = '';
  document.getElementById('exp-current').checked = false;
  setExpDesc?.([]);
  openModal('exp-modal');
});

window.editExp = function(id) {
  const e = _expData.find(x => x.id === id);
  if (!e) return;
  document.getElementById('exp-modal-title').textContent = 'Edit Experience';
  document.getElementById('exp-id').value = id;
  document.getElementById('exp-org').value = e.organisation || '';
  document.getElementById('exp-pos').value = e.position || '';
  document.getElementById('exp-loc').value = e.location || '';
  document.getElementById('exp-start').value = e.start_date ? e.start_date.substring(0, 10) : '';
  document.getElementById('exp-end').value = e.end_date ? e.end_date.substring(0, 10) : '';
  document.getElementById('exp-current').checked = !!e.is_current;
  setExpDesc?.(Array.isArray(e.description) ? e.description : []);
  openModal('exp-modal');
};

window.removeExp = async function(id, name) {
  const ok = await confirm('Delete Experience', `Delete "${name}"?`);
  if (!ok) return;
  try {
    await deleteExperience(id);
    showAlert('exp-alert', 'success', '✅ Experience deleted.');
    loadExpPage();
  } catch (err) {
    showAlert('exp-alert', 'error', `❌ ${err.message}`);
  }
};

document.getElementById('btn-save-exp')?.addEventListener('click', async () => {
  const id  = document.getElementById('exp-id').value;
  const org = document.getElementById('exp-org').value.trim();
  const pos = document.getElementById('exp-pos').value.trim();
  if (!org || !pos) { alert('Organisation and position are required.'); return; }

  const body = {
    organisation: org,
    position: pos,
    location: document.getElementById('exp-loc').value.trim() || null,
    start_date: document.getElementById('exp-start').value || null,
    end_date: document.getElementById('exp-end').value || null,
    is_current: document.getElementById('exp-current').checked ? 1 : 0,
    description: JSON.parse(document.getElementById('exp-desc-hidden').value || '[]'),
  };

  const btn = document.getElementById('btn-save-exp');
  btn.disabled = true; btn.textContent = 'Saving…';

  try {
    if (id) await updateExperience(parseInt(id), body);
    else await createExperience(body);
    closeModal('exp-modal');
    showAlert('exp-alert', 'success', `✅ Experience ${id ? 'updated' : 'created'}.`);
    loadExpPage();
  } catch (err) {
    showAlert('exp-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false; btn.textContent = 'Save Experience';
  }
});

// ============================================================
// EDUCATION
// ============================================================

let _eduData = [];

async function loadEduPage() {
  const tbody  = document.getElementById('edu-tbody');
  const loader = document.getElementById('edu-loading');
  tbody.innerHTML = '';
  loader.style.display = 'flex';

  try {
    _eduData = await getEducation();
    loader.style.display = 'none';

    if (!_eduData.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px">No education records.</td></tr>';
      return;
    }

    tbody.innerHTML = _eduData.map(e => `
      <tr>
        <td><strong>${e.degree}</strong></td>
        <td>${e.institution}</td>
        <td>${e.grade_value ? `${e.grade_type}: ${e.grade_value}` : '—'}</td>
        <td>${e.end_year || '—'}</td>
        <td class="table-actions">
          <button class="btn btn-sm btn-outline" onclick="editEdu(${e.id})">✏️</button>
          <button class="btn btn-sm btn-danger" onclick="removeEdu(${e.id}, '${e.degree.replace(/'/g, "\\'")}')">🗑️</button>
        </td>
      </tr>
    `).join('');

  } catch (err) {
    loader.style.display = 'none';
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--danger)">${err.message}</td></tr>`;
  }
}

document.getElementById('btn-add-edu')?.addEventListener('click', () => {
  document.getElementById('edu-modal-title').textContent = 'Add Education';
  document.getElementById('edu-id').value = '';
  ['edu-degree','edu-inst','edu-loc','edu-grade-val','edu-start-yr','edu-end-yr'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('edu-grade-type').value = 'Percentage';
  document.getElementById('edu-current').checked = false;
  document.getElementById('edu-order').value = '0';
  openModal('edu-modal');
});

window.editEdu = function(id) {
  const e = _eduData.find(x => x.id === id);
  if (!e) return;
  document.getElementById('edu-modal-title').textContent = 'Edit Education';
  document.getElementById('edu-id').value = id;
  document.getElementById('edu-degree').value = e.degree || '';
  document.getElementById('edu-inst').value = e.institution || '';
  document.getElementById('edu-loc').value = e.location || '';
  document.getElementById('edu-grade-type').value = e.grade_type || 'Percentage';
  document.getElementById('edu-grade-val').value = e.grade_value || '';
  document.getElementById('edu-start-yr').value = e.start_year || '';
  document.getElementById('edu-end-yr').value = e.end_year || '';
  document.getElementById('edu-current').checked = !!e.is_current;
  document.getElementById('edu-order').value = e.display_order || 0;
  openModal('edu-modal');
};

window.removeEdu = async function(id, name) {
  const ok = await confirm('Delete Education', `Delete "${name}"?`);
  if (!ok) return;
  try {
    await deleteEducation(id);
    showAlert('edu-alert', 'success', '✅ Education record deleted.');
    loadEduPage();
  } catch (err) {
    showAlert('edu-alert', 'error', `❌ ${err.message}`);
  }
};

document.getElementById('btn-save-edu')?.addEventListener('click', async () => {
  const id = document.getElementById('edu-id').value;
  const degree = document.getElementById('edu-degree').value.trim();
  const inst   = document.getElementById('edu-inst').value.trim();
  if (!degree || !inst) { alert('Degree and institution are required.'); return; }

  const body = {
    degree,
    institution: inst,
    location:    document.getElementById('edu-loc').value.trim() || null,
    grade_type:  document.getElementById('edu-grade-type').value,
    grade_value: document.getElementById('edu-grade-val').value.trim() || null,
    start_year:  parseInt(document.getElementById('edu-start-yr').value) || null,
    end_year:    parseInt(document.getElementById('edu-end-yr').value) || null,
    is_current:  document.getElementById('edu-current').checked ? 1 : 0,
    display_order: parseInt(document.getElementById('edu-order').value) || 0,
  };

  const btn = document.getElementById('btn-save-edu');
  btn.disabled = true; btn.textContent = 'Saving…';

  try {
    if (id) await updateEducation(parseInt(id), body);
    else await createEducation(body);
    closeModal('edu-modal');
    showAlert('edu-alert', 'success', `✅ Education record ${id ? 'updated' : 'created'}.`);
    loadEduPage();
  } catch (err) {
    showAlert('edu-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false; btn.textContent = 'Save Education';
  }
});

// ============================================================
// CERTIFICATES
// ============================================================

let _certsData = [];

// File preview
document.getElementById('cert-file')?.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const preview = document.getElementById('cert-file-preview');
  if (file.type === 'application/pdf') {
    preview.innerHTML = `<div style="text-align:center;color:var(--purple)"><div style="font-size:3rem">📄</div><div>${file.name}</div></div>`;
  } else {
    const reader = new FileReader();
    reader.onload = ev => { preview.innerHTML = `<img src="${ev.target.result}" style="max-height:140px;border-radius:8px">`; };
    reader.readAsDataURL(file);
  }
});

async function loadCertsPage() {
  const tbody  = document.getElementById('cert-tbody');
  const loader = document.getElementById('cert-loading');
  tbody.innerHTML = '';
  loader.style.display = 'flex';

  try {
    _certsData = await getCertificates();
    loader.style.display = 'none';

    if (!_certsData.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px">No certificates yet.</td></tr>';
      return;
    }

    tbody.innerHTML = _certsData.map(c => {
      const preview = c.file_path
        ? (c.file_type === 'pdf'
            ? `<div class="table-thumb-placeholder">📄</div>`
            : `<img class="table-thumb" src="${API_BASE}/static/${c.file_path}" alt="${c.title}">`)
        : `<div class="table-thumb-placeholder">🏆</div>`;

      return `
        <tr>
          <td>${preview}</td>
          <td><strong>${c.title}</strong></td>
          <td>${c.issuing_organisation || '—'}</td>
          <td>${fmtDate(c.completion_date)}</td>
          <td class="table-actions">
            ${c.file_path ? `<a href="${API_BASE}/static/${c.file_path}" target="_blank" class="btn btn-sm btn-ghost">👁️</a>` : ''}
            <button class="btn btn-sm btn-outline" onclick="editCert(${c.id})">✏️</button>
            <button class="btn btn-sm btn-danger" onclick="removeCert(${c.id}, '${c.title.replace(/'/g, "\\'")}')">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');

  } catch (err) {
    loader.style.display = 'none';
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--danger)">${err.message}</td></tr>`;
  }
}

document.getElementById('btn-add-cert')?.addEventListener('click', () => {
  document.getElementById('cert-modal-title').textContent = 'Add Certificate';
  document.getElementById('cert-id').value = '';
  document.getElementById('cert-title').value = '';
  document.getElementById('cert-org').value = '';
  document.getElementById('cert-date').value = '';
  document.getElementById('cert-file').value = '';
  document.getElementById('cert-file-preview').innerHTML = '<div class="placeholder-text">📜 No file uploaded</div>';
  openModal('cert-modal');
});

window.editCert = function(id) {
  const c = _certsData.find(x => x.id === id);
  if (!c) return;
  document.getElementById('cert-modal-title').textContent = 'Edit Certificate';
  document.getElementById('cert-id').value = id;
  document.getElementById('cert-title').value = c.title || '';
  document.getElementById('cert-org').value = c.issuing_organisation || '';
  document.getElementById('cert-date').value = c.completion_date ? c.completion_date.substring(0, 10) : '';
  document.getElementById('cert-file').value = '';

  const preview = document.getElementById('cert-file-preview');
  if (c.file_path) {
    if (c.file_type === 'pdf') {
      preview.innerHTML = `<div style="text-align:center;color:var(--purple)"><div style="font-size:3rem">📄</div><div style="font-size:.82rem">Current file: PDF</div></div>`;
    } else {
      preview.innerHTML = `<img src="${API_BASE}/static/${c.file_path}" style="max-height:140px;border-radius:8px">`;
    }
  }

  openModal('cert-modal');
};

window.removeCert = async function(id, name) {
  const ok = await confirm('Delete Certificate', `Delete "${name}" and its file?`);
  if (!ok) return;
  try {
    await deleteCertificate(id);
    showAlert('cert-alert', 'success', '✅ Certificate deleted.');
    loadCertsPage();
  } catch (err) {
    showAlert('cert-alert', 'error', `❌ ${err.message}`);
  }
};

document.getElementById('btn-save-cert')?.addEventListener('click', async () => {
  const id    = document.getElementById('cert-id').value;
  const title = document.getElementById('cert-title').value.trim();
  const file  = document.getElementById('cert-file')?.files[0];

  if (!title) { alert('Certificate title is required.'); return; }
  if (!id && !file) { alert('Please upload a certificate file.'); return; }

  const fd = new FormData();
  fd.append('title', title);
  fd.append('issuing_organisation', document.getElementById('cert-org').value.trim());
  fd.append('completion_date', document.getElementById('cert-date').value || '');
  if (file) fd.append('file', file);

  const btn = document.getElementById('btn-save-cert');
  btn.disabled = true; btn.textContent = 'Saving…';

  try {
    if (id) await updateCertificate(parseInt(id), fd);
    else await createCertificate(fd);
    closeModal('cert-modal');
    showAlert('cert-alert', 'success', `✅ Certificate ${id ? 'updated' : 'uploaded'}.`);
    loadCertsPage();
  } catch (err) {
    showAlert('cert-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false; btn.textContent = 'Save Certificate';
  }
});

// ============================================================
// ACHIEVEMENTS
// ============================================================

let _achData = [];

async function loadAchPage() {
  const tbody  = document.getElementById('ach-tbody');
  const loader = document.getElementById('ach-loading');
  tbody.innerHTML = '';
  loader.style.display = 'flex';

  try {
    _achData = await getAchievements();
    loader.style.display = 'none';

    if (!_achData.length) {
      tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:30px">No achievements yet.</td></tr>';
      return;
    }

    tbody.innerHTML = _achData.map(a => `
      <tr>
        <td><strong>${a.title}</strong></td>
        <td style="color:var(--text-muted);font-size:.88rem;max-width:300px">${a.description || '—'}</td>
        <td class="table-actions">
          <button class="btn btn-sm btn-outline" onclick="editAch(${a.id})">✏️</button>
          <button class="btn btn-sm btn-danger" onclick="removeAch(${a.id}, '${a.title.replace(/'/g, "\\'")}')">🗑️</button>
        </td>
      </tr>
    `).join('');

  } catch (err) {
    loader.style.display = 'none';
    tbody.innerHTML = `<tr><td colspan="3" style="color:var(--danger)">${err.message}</td></tr>`;
  }
}

document.getElementById('btn-add-ach')?.addEventListener('click', () => {
  document.getElementById('ach-modal-title').textContent = 'Add Achievement';
  document.getElementById('ach-id').value = '';
  document.getElementById('ach-title').value = '';
  document.getElementById('ach-desc').value = '';
  document.getElementById('ach-order').value = '0';
  openModal('ach-modal');
});

window.editAch = function(id) {
  const a = _achData.find(x => x.id === id);
  if (!a) return;
  document.getElementById('ach-modal-title').textContent = 'Edit Achievement';
  document.getElementById('ach-id').value = id;
  document.getElementById('ach-title').value = a.title || '';
  document.getElementById('ach-desc').value = a.description || '';
  document.getElementById('ach-order').value = a.display_order || 0;
  openModal('ach-modal');
};

window.removeAch = async function(id, name) {
  const ok = await confirm('Delete Achievement', `Delete "${name}"?`);
  if (!ok) return;
  try {
    await deleteAchievement(id);
    showAlert('ach-alert', 'success', '✅ Achievement deleted.');
    loadAchPage();
  } catch (err) {
    showAlert('ach-alert', 'error', `❌ ${err.message}`);
  }
};

document.getElementById('btn-save-ach')?.addEventListener('click', async () => {
  const id    = document.getElementById('ach-id').value;
  const title = document.getElementById('ach-title').value.trim();
  if (!title) { alert('Title is required.'); return; }

  const body = {
    title,
    description: document.getElementById('ach-desc').value.trim() || null,
    display_order: parseInt(document.getElementById('ach-order').value) || 0,
  };

  const btn = document.getElementById('btn-save-ach');
  btn.disabled = true; btn.textContent = 'Saving…';

  try {
    if (id) await updateAchievement(parseInt(id), body);
    else await createAchievement(body);
    closeModal('ach-modal');
    showAlert('ach-alert', 'success', `✅ Achievement ${id ? 'updated' : 'created'}.`);
    loadAchPage();
  } catch (err) {
    showAlert('ach-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false; btn.textContent = 'Save Achievement';
  }
});

// ============================================================
// MESSAGES
// ============================================================

async function loadMessagesPage() {
  const tbody  = document.getElementById('msgs-tbody');
  const loader = document.getElementById('msgs-loading');
  tbody.innerHTML = '';
  loader.style.display = 'flex';

  try {
    const msgs = await getMessages();
    loader.style.display = 'none';

    const unread = msgs.filter(m => !m.is_read).length;
    document.getElementById('msg-count-label').textContent =
      `${msgs.length} message${msgs.length !== 1 ? 's' : ''} · ${unread} unread`;

    if (!msgs.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px">No messages yet.</td></tr>';
      return;
    }

    tbody.innerHTML = msgs.map(m => `
      <tr class="${!m.is_read ? 'msg-unread' : ''}">
        <td>
          <strong>${m.name}</strong>
          <div style="font-size:.8rem;color:var(--text-muted)">${m.email}</div>
        </td>
        <td>${m.subject || '—'}</td>
        <td style="font-size:.82rem;color:var(--text-muted)">${fmtDate(m.created_at)}</td>
        <td>${m.is_read ? '<span class="badge badge-gray">Read</span>' : '<span class="badge badge-primary">Unread</span>'}</td>
        <td class="table-actions">
          <button class="btn btn-sm btn-outline" onclick="viewMsg(${m.id})">👁️ View</button>
          ${!m.is_read ? `<button class="btn btn-sm btn-ghost" onclick="readMsg(${m.id})">✓ Mark Read</button>` : ''}
          <button class="btn btn-sm btn-danger" onclick="delMsg(${m.id})">🗑️</button>
        </td>
      </tr>
    `).join('');

    // Update sidebar badge
    const badge = document.getElementById('unread-badge');
    if (badge) {
      badge.textContent = unread;
      badge.style.display = unread > 0 ? 'inline-block' : 'none';
    }

  } catch (err) {
    loader.style.display = 'none';
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--danger)">${err.message}</td></tr>`;
  }
}

let _msgs = [];
// Store messages for quick lookup
const origMsgsLoad = loadMessagesPage;
async function loadMessagesPageWrapped() {
  await origMsgsLoad();
  try { _msgs = await getMessages(); } catch {}
}

window.viewMsg = async function(id) {
  try {
    const msgs = await getMessages();
    const m = msgs.find(x => x.id === id);
    if (!m) return;

    document.getElementById('msg-modal-body').innerHTML = `
      <div style="margin-bottom:14px">
        <strong>From:</strong> ${m.name} &lt;<a href="mailto:${m.email}">${m.email}</a>&gt;
      </div>
      <div style="margin-bottom:14px">
        <strong>Subject:</strong> ${m.subject || '(no subject)'}
      </div>
      <div style="margin-bottom:14px">
        <strong>Date:</strong> ${new Date(m.created_at).toLocaleString()}
      </div>
      <hr style="margin-bottom:14px;border-color:var(--border)">
      <div style="line-height:1.8;white-space:pre-wrap;color:var(--text-mid)">${m.message}</div>
    `;
    openModal('msg-modal');

    // Auto mark as read
    if (!m.is_read) {
      await markRead(id);
      loadMessagesPage();
    }
  } catch (err) {
    console.warn(err.message);
  }
};

window.readMsg = async function(id) {
  try {
    await markRead(id);
    loadMessagesPage();
  } catch (err) {
    alert(err.message);
  }
};

window.delMsg = async function(id) {
  const ok = await confirm('Delete Message', 'Delete this message permanently?');
  if (!ok) return;
  try {
    await deleteMessage(id);
    loadMessagesPage();
  } catch (err) {
    alert(err.message);
  }
};

// ============================================================
// SETTINGS
// ============================================================

document.getElementById('btn-change-pwd')?.addEventListener('click', async () => {
  const current = document.getElementById('s-current-pwd').value;
  const newPwd  = document.getElementById('s-new-pwd').value;
  const confirm = document.getElementById('s-confirm-pwd').value;

  if (!current || !newPwd || !confirm) {
    showAlert('pwd-alert', 'warning', '⚠️ All fields are required.'); return;
  }
  if (newPwd !== confirm) {
    showAlert('pwd-alert', 'error', '❌ New passwords do not match.'); return;
  }
  if (newPwd.length < 6) {
    showAlert('pwd-alert', 'error', '❌ New password must be at least 6 characters.'); return;
  }

  const btn = document.getElementById('btn-change-pwd');
  btn.disabled = true; btn.textContent = 'Changing…';

  try {
    await changePassword({ current_password: current, new_password: newPwd });
    showAlert('pwd-alert', 'success', '✅ Password changed successfully.');
    ['s-current-pwd','s-new-pwd','s-confirm-pwd'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  } catch (err) {
    showAlert('pwd-alert', 'error', `❌ ${err.message}`);
  } finally {
    btn.disabled = false; btn.textContent = '🔒 Change Password';
  }
});

// ============================================================
// Bootstrap
// ============================================================

async function init() {
  try {
    const me = await getMe();
    const username = me?.username || 'Admin';
    document.getElementById('sidebar-username').textContent = username;
    document.getElementById('user-avatar').textContent = username.charAt(0).toUpperCase();
  } catch (err) {
    // Token may have expired
    logout();
    window.location.href = 'login.html';
    return;
  }

  loadStats();
}

init();
