/**
 * Public portfolio – main JavaScript
 * Fetches data from the API and renders all sections.
 */

import {
  getProfile, getSkills, getProjects, getExperience,
  getEducation, getCertificates, getAchievements,
  sendContactMessage, fileUrl, RESUME_DOWNLOAD_URL,
} from './api.js';

const API_BASE = 'http://localhost:8000';

// ---- Navbar scroll effect ----
const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
  navbar?.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// ---- Mobile menu ----
const mobileBtn = document.querySelector('.nav-mobile-btn');
const navLinks  = document.querySelector('.nav-links');
mobileBtn?.addEventListener('click', () => navLinks?.classList.toggle('open'));
document.querySelectorAll('.nav-links a').forEach(a =>
  a.addEventListener('click', () => navLinks?.classList.remove('open'))
);

// ---- Back to top ----
const btt = document.querySelector('.back-to-top');
window.addEventListener('scroll', () => {
  btt?.classList.toggle('visible', window.scrollY > 400);
}, { passive: true });
btt?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// ---- Active nav link on scroll ----
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(s => {
    if (window.scrollY >= s.offsetTop - 120) current = s.id;
  });
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === `#${current}`);
  });
}, { passive: true });

// ---- Intersection Observer (reveal animations) ----
const revealObserver = new IntersectionObserver(
  entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); revealObserver.unobserve(e.target); }
  }),
  { threshold: 0.08 }
);
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// ============================================================
// Data loading
// ============================================================

async function loadProfile() {
  try {
    const p = await getProfile();
    if (!p || !p.id) return;

    // Name
    document.querySelectorAll('[data-profile="full_name"]').forEach(el => el.textContent = p.full_name || '');
    // Title
    document.querySelectorAll('[data-profile="professional_title"]').forEach(el => el.textContent = p.professional_title || '');
    // Introduction (hero)
    document.querySelectorAll('[data-profile="introduction"]').forEach(el => el.textContent = p.introduction || '');
    // About me
    document.querySelectorAll('[data-profile="about_me"]').forEach(el => el.textContent = p.about_me || '');
    // Email
    document.querySelectorAll('[data-profile="email"]').forEach(el => {
      el.textContent = p.email || '';
      if (el.tagName === 'A') el.href = `mailto:${p.email}`;
    });
    // LinkedIn
    document.querySelectorAll('[data-profile="linkedin_url"]').forEach(el => {
      el.href = p.linkedin_url || '#';
    });
    // GitHub
    document.querySelectorAll('[data-profile="github_url"]').forEach(el => {
      el.href = p.github_url || '#';
    });

    // Profile photo
    const photoUrl = p.profile_photo_path
      ? `${API_BASE}/static/${p.profile_photo_path}`
      : null;
    document.querySelectorAll('[data-profile="photo"]').forEach(el => {
      if (photoUrl) {
        if (el.tagName === 'IMG') {
          el.src = photoUrl;
          el.style.display = 'block';
          el.closest('.hero-photo-inner')?.querySelector('.hero-photo-placeholder')?.remove();
        }
      }
    });

    // Resume download button
    const resumeBtn = document.querySelector('#btn-download-resume');
    if (resumeBtn && p.resume_path) {
      resumeBtn.href = RESUME_DOWNLOAD_URL;
    }

    // Footer nav logo text
    const footerLogo = document.querySelector('.footer-logo');
    if (footerLogo && p.full_name) {
      const parts = p.full_name.trim().split(' ');
      footerLogo.innerHTML = `${parts[0]} <span>${parts.slice(1).join(' ')}</span>`;
    }

  } catch (err) {
    console.warn('Profile load error:', err.message);
  }
}

async function loadSkills() {
  const container = document.querySelector('#skills-grid');
  if (!container) return;

  try {
    const { grouped } = await getSkills();
    if (!grouped || Object.keys(grouped).length === 0) return;

    const categoryIcons = {
      'Programming Languages': { icon: '⌨️', color: '#1565C0' },
      'Frontend':  { icon: '🎨', color: '#00BCD4' },
      'Backend':   { icon: '⚙️', color: '#7C3AED' },
      'Database':  { icon: '🗄️', color: '#059669' },
      'Tools':     { icon: '🛠️', color: '#D97706' },
    };

    container.innerHTML = Object.entries(grouped).map(([cat, skills]) => {
      const meta = categoryIcons[cat] || { icon: '📌', color: '#1565C0' };
      return `
        <div class="skill-category-card reveal">
          <div class="skill-cat-header">
            <div class="skill-cat-icon" style="background:${meta.color}1a">${meta.icon}</div>
            <div class="skill-cat-name">${cat}</div>
          </div>
          <div class="skill-tags">
            ${skills.map(s => `<span class="skill-tag">${s.name}</span>`).join('')}
          </div>
        </div>
      `;
    }).join('');

    // Re-observe new elements
    container.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  } catch (err) {
    console.warn('Skills load error:', err.message);
    container.innerHTML = '<p class="text-muted" style="text-align:center;padding:20px">Could not load skills.</p>';
  }
}

async function loadProjects() {
  const container = document.querySelector('#projects-grid');
  if (!container) return;

  container.innerHTML = '<div class="loading"><div class="spinner"></div> Loading projects…</div>';

  try {
    const projects = await getProjects();
    if (!projects.length) {
      container.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:40px">No projects yet.</p>';
      return;
    }

    container.innerHTML = projects.map(p => {
      const imgHtml = p.screenshot_url
        ? `<img src="${API_BASE}/static/${p.screenshot_path}" alt="${p.name}" loading="lazy">`
        : `<div class="project-placeholder">💻</div>`;

      const tech = Array.isArray(p.technologies_used)
        ? p.technologies_used.map(t => `<span class="tech-tag">${t}</span>`).join('')
        : '';

      return `
        <div class="project-card reveal">
          <div class="project-image">
            ${imgHtml}
            ${p.is_featured ? '<span class="project-featured-badge">⭐ Featured</span>' : ''}
          </div>
          <div class="project-body">
            <h3 class="project-name">${p.name}</h3>
            <p class="project-desc">${p.description || ''}</p>
            ${tech ? `<div class="project-tech-list">${tech}</div>` : ''}
            <div class="project-links">
              ${p.github_url ? `<a href="${p.github_url}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>
                GitHub
              </a>` : ''}
              ${p.live_demo_url ? `<a href="${p.live_demo_url}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">
                🌐 Live Demo
              </a>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  } catch (err) {
    console.warn('Projects load error:', err.message);
    container.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:40px">Could not load projects.</p>';
  }
}

async function loadExperience() {
  const container = document.querySelector('#experience-timeline');
  if (!container) return;

  try {
    const items = await getExperience();
    if (!items.length) return;

    container.innerHTML = items.map(e => {
      const dateStr = e.is_current
        ? `${fmtDate(e.start_date)} – Present`
        : `${fmtDate(e.start_date)}${e.end_date ? ' – ' + fmtDate(e.end_date) : ''}`;

      const descHtml = Array.isArray(e.description) && e.description.length
        ? `<ul class="timeline-desc">${e.description.map(d => `<li>${d}</li>`).join('')}</ul>`
        : '';

      return `
        <div class="timeline-item reveal">
          <div class="timeline-dot ${e.is_current ? 'current' : ''}"></div>
          <div class="timeline-card">
            <div class="timeline-meta">
              <span class="timeline-org">${e.organisation}</span>
              <span>·</span>
              <span class="timeline-role">${e.position}</span>
              ${e.location ? `<span class="timeline-loc">📍 ${e.location}</span>` : ''}
            </div>
            ${dateStr ? `<div class="timeline-date">${dateStr}</div>` : ''}
            ${descHtml}
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  } catch (err) {
    console.warn('Experience load error:', err.message);
  }
}

async function loadEducation() {
  const container = document.querySelector('#education-grid');
  if (!container) return;

  try {
    const records = await getEducation();
    if (!records.length) return;

    container.innerHTML = records.map(ed => `
      <div class="edu-card reveal">
        ${ed.is_current ? '<span class="edu-current-badge">Currently Enrolled</span>' : ''}
        <div class="edu-degree">${ed.degree}</div>
        <div class="edu-institution">${ed.institution}</div>
        ${ed.location ? `<div class="edu-location">📍 ${ed.location}</div>` : ''}
        ${ed.grade_value
          ? `<div class="edu-grade">
               ${ed.grade_type === 'CGPA' ? '🎓' : '📊'}
               ${ed.grade_type}: ${ed.grade_value}
             </div>`
          : ''}
        <div class="edu-year">${ed.start_year ? ed.start_year + ' – ' : ''}${ed.is_current ? 'Expected ' + ed.end_year : (ed.end_year || '')}</div>
      </div>
    `).join('');

    container.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  } catch (err) {
    console.warn('Education load error:', err.message);
  }
}

async function loadCertificates() {
  const container = document.querySelector('#cert-grid');
  if (!container) return;

  try {
    const certs = await getCertificates();
    if (!certs.length) return;

    container.innerHTML = certs.map(c => {
      const ispdf = c.file_type === 'pdf';
      const previewHtml = c.file_path
        ? ispdf
          ? `<div class="cert-pdf-preview">
               <div class="pdf-icon">📄</div>
               <div class="pdf-label">PDF Certificate</div>
             </div>`
          : `<img src="${API_BASE}/static/${c.file_path}" alt="${c.title}" loading="lazy">`
        : `<div class="cert-preview-placeholder">🏆</div>`;

      return `
        <div class="cert-card reveal">
          <div class="cert-preview">${previewHtml}</div>
          <div class="cert-body">
            <div class="cert-title">${c.title}</div>
            ${c.issuing_organisation ? `<div class="cert-org">${c.issuing_organisation}</div>` : ''}
            ${c.completion_date ? `<div class="cert-date">📅 ${fmtDate(c.completion_date)}</div>` : ''}
            <div class="cert-actions">
              ${c.file_path
                ? `<a href="${API_BASE}/static/${c.file_path}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">
                     👁️ View Certificate
                   </a>`
                : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  } catch (err) {
    console.warn('Certificates load error:', err.message);
  }
}

async function loadAchievements() {
  const container = document.querySelector('#achievements-list');
  if (!container) return;

  try {
    const items = await getAchievements();
    if (!items.length) return;

    const icons = ['🏆', '🥇', '🎖️', '⭐', '🌟'];
    container.innerHTML = items.map((a, i) => `
      <div class="achievement-card reveal">
        <div class="achievement-icon">${icons[i % icons.length]}</div>
        <div>
          <div class="achievement-title">${a.title}</div>
          ${a.description ? `<div class="achievement-desc">${a.description}</div>` : ''}
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  } catch (err) {
    console.warn('Achievements load error:', err.message);
  }
}

// ---- Contact form ----
function setupContactForm() {
  const form = document.querySelector('#contact-form');
  if (!form) return;

  const alertEl = form.querySelector('.alert');

  function showAlert(type, msg) {
    alertEl.className = `alert alert-${type} show`;
    alertEl.innerHTML = `${type === 'success' ? '✅' : '❌'} ${msg}`;
  }

  function clearErrors() {
    form.querySelectorAll('.form-error').forEach(e => e.classList.remove('show'));
  }

  function fieldError(id, msg) {
    const el = document.querySelector(`#err-${id}`);
    if (el) { el.textContent = msg; el.classList.add('show'); }
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    clearErrors();
    alertEl.classList.remove('show');

    const name    = form.querySelector('#name').value.trim();
    const email   = form.querySelector('#email').value.trim();
    const subject = form.querySelector('#subject').value.trim();
    const message = form.querySelector('#message').value.trim();

    let valid = true;

    if (!name) { fieldError('name', 'Your name is required.'); valid = false; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fieldError('email', 'A valid email is required.'); valid = false;
    }
    if (!message || message.length < 10) {
      fieldError('message', 'Message must be at least 10 characters.'); valid = false;
    }
    if (!valid) return;

    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Sending…';

    try {
      await sendContactMessage({ name, email, subject, message });
      showAlert('success', "Message sent successfully! I'll get back to you soon.");
      form.reset();
    } catch (err) {
      showAlert('error', err.message || 'Failed to send message. Please try again.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Send Message';
    }
  });
}

// ---- Helper: format date string ----
function fmtDate(str) {
  if (!str) return '';
  const d = new Date(str);
  if (isNaN(d)) return str;
  return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short' });
}

// ---- Bootstrap ----
document.addEventListener('DOMContentLoaded', () => {
  loadProfile();
  loadSkills();
  loadProjects();
  loadExperience();
  loadEducation();
  loadCertificates();
  loadAchievements();
  setupContactForm();
});
