import { seedIfNeeded, DB } from './data.js';
import { getCurrentUser, login, logout, requireRole } from './auth.js';
import { routeTo, Router } from './router.js';
import { LoginView } from './views/login.js';
import { CatalogView } from './views/learner/catalog.js';
import { CourseView } from './views/learner/course.js';
import { SyllabusDetailView } from './views/learner/syllabus_detail.js';
import { QuizView } from './views/learner/quiz.js';
import { MyLearningView } from './views/learner/mylearning.js';
import { AdminView } from './views/admin.js';
import { SRView } from './views/learner/sr.js';
import { ensureGamification } from './gamification.js';
import { ensureSR, getSRAnalytics } from './sr.js';
import { ProfileView } from './views/learner/profile.js';
import { ProjectSubmissionView } from './views/learner/project_submission.js';



const appEl = document.getElementById('app');
const alertEl = document.getElementById('alert-area');
const adminMenu = document.getElementById('admin-menu');
const loginLink = document.getElementById('login-link');
const userDropdown = document.getElementById('user-dropdown');
const navUsername = document.getElementById('nav-username');
const logoutBtn = document.getElementById('logout-btn');
const themeToggle = document.getElementById('theme-toggle');

seedIfNeeded(); // initial dummy data
ensureGamification();
ensureSR();

function render(view) {
  appEl.innerHTML = '';
  const node = document.createElement('div');
  node.id = 'app-enter';
  node.appendChild(view);
  appEl.appendChild(node);
}

function showAlert(message, type='success', timeout=2000) {
  const id = 'alert-' + Date.now();
  const div = document.createElement('div');
  div.id = id;
  div.className = `alert alert-${type}`;
  div.textContent = message;
  alertEl.appendChild(div);
  if (timeout) setTimeout(() => { const el=document.getElementById(id); el && el.remove(); }, timeout);
}

function updateNav() {
  const user = getCurrentUser();
  if (user) {
    loginLink.classList.add('d-none');
    userDropdown.classList.remove('d-none');
    navUsername.textContent = user.name + ' (' + user.role + ')';
    if (user.role === 'admin') adminMenu.classList.remove('d-none');
    else adminMenu.classList.add('d-none');
  } else {
    loginLink.classList.remove('d-none');
    userDropdown.classList.add('d-none');
    adminMenu.classList.add('d-none');
  }
}
updateNav();

logoutBtn?.addEventListener('click', (e) => {
  e.preventDefault();
  logout();
  updateNav();
  showAlert('Anda telah logout', 'secondary');
  routeTo('/login');
});

// Theme toggle
(function initTheme() {
  const key = 'lms_theme';
  function apply(theme) {
    document.documentElement.setAttribute('data-bs-theme', theme);
    themeToggle.innerHTML = theme === 'dark' ? '<i class="bi bi-sun"></i><span class="ms-1 d-none d-md-inline">Light</span>' : '<i class="bi bi-moon"></i><span class="ms-1 d-none d-md-inline">Dark</span>';
    localStorage.setItem(key, theme);
  }
  const stored = localStorage.getItem(key) || 'light';
  apply(stored);
  themeToggle.addEventListener('click', () => {
    apply((localStorage.getItem(key) || 'light') === 'light' ? 'dark' : 'light');
  });
})();

// Router setup
const router = new Router({
  '/': () => routeTo('/catalog'),
  '/login': () => render(LoginView({ onSuccess: () => { updateNav(); routeTo('/catalog'); showAlert('Login sukses'); } })),
  '/catalog': () => render(CatalogView({ onEnroll: (courseId) => showAlert('Enroll berhasil ke course #' + courseId) })),
  '/syllabus/:id': (params) => render(SyllabusDetailView({ courseId: params.id })),
  '/course/:id': (params) => render(CourseView({ courseId: params.id, onCompleteLesson: () => showAlert('Progres tersimpan') })),
  '/quiz/:courseId': (params) => render(QuizView({ courseId: params.courseId, onSubmit: (score) => showAlert('Skor kuis: ' + score + '%') })),
  '/mylearning': () => render(MyLearningView({ onPrintCert: (code) => showAlert('Mencetak sertifikat ' + code, 'info', 1500) })),
    '/profile': () => render(ProfileView()),
  '/sr/:courseId': (params) => render(SRView({ courseId: params.courseId })),
  '/project/:courseId': (params) => render(ProjectSubmissionView({ courseId: params.courseId })),

  '/admin': () => {
    try {
      requireRole('admin');
      render(AdminView({ onSaved: () => showAlert('Data tersimpan'), onDeleted: () => showAlert('Item dihapus', 'warning') }));
    } catch (err) {
      showAlert(err.message, 'danger', 3000);
      routeTo('/login');
    }
  },
  '*': () => routeTo('/catalog')
});

router.start();

// Periodic SR reminder banner
setInterval(() => {
  const { due, total } = getSRAnalytics();
  const existing = document.getElementById('sr-banner');
  if (due > 0) {
    if (!existing) {
      const banner = document.createElement('div');
      banner.id = 'sr-banner';
      banner.className = 'alert alert-info mt-2';
      banner.innerHTML = `Ada <strong>${due}</strong> review SR yang jatuh tempo hari ini.`;
      alertEl.appendChild(banner);
      setTimeout(() => banner.remove(), 5000);
    }
  } else if (existing) existing.remove();
}, 15000);
