import { DB, updateDB } from '../../data.js';
import { getCurrentUser } from '../../auth.js';
import { routeTo } from '../../router.js';

export function ProfileView() {
  const el = document.createElement('div');
  const d = DB.get();
  const u = getCurrentUser();

  if (!u) {
    el.innerHTML = `<div class="text-center py-5">
      <h3>Silakan login</h3>
      <p class="text-muted">Kamu perlu login untuk melihat dan mengubah profil.</p>
      <a class="btn btn-primary" href="#/login">Login</a>
    </div>`;
    return el;
  }

  const users = (d.users = d.users || []);
  let user = users.find(x => String(x.id) === String(u.id));
  if (!user) {
    user = { id: u.id, name: u.name || 'User', email: u.email || '', role: u.role || 'learner', avatar: '', bio: '', socials:{}, skills:[], prefs:{}, createdAt: Date.now() };
    users.push(user);
    updateDB(dd => { dd.users = users; });
  }

  const enrolls = (d.enrollments || []).filter(e => String(e.userId) === String(u.id));
  const courses = d.courses || [];
  const totalCourses = enrolls.length;
  const totalCompleted = enrolls.reduce((acc, e) => {
    const c = courses.find(c => String(c.id) === String(e.courseId));
    const done = e.progress ? Object.keys(e.progress).length : 0;
    const req = c && c.lessons ? c.lessons.length : 0;
    return acc + (req && done >= req ? 1 : 0);
  }, 0);
  const totalLessons = enrolls.reduce((acc, e) => acc + (e.progress ? Object.keys(e.progress).length : 0), 0);

  function pct(n,d){ return d ? Math.round((n/d)*100) : 0; }

  const onFile = (file, cb) => { const reader = new FileReader(); reader.onload = e => cb(e.target.result); reader.readAsDataURL(file); };

  el.innerHTML = `
    <div class="row g-4">
      <div class="col-12">
        <div class="d-flex align-items-center gap-3 flex-wrap">
          <div>
            <img id="pfp" src="${user.avatar || 'https://api.dicebear.com/7.x/initials/svg?radius=50&seed=' + encodeURIComponent(user.name||'U')}" alt="Avatar" class="rounded-circle border" style="width:96px;height:96px;object-fit:cover;">
          </div>
          <div class="flex-grow-1">
            <div class="d-flex align-items-center gap-2">
              <h1 class="h4 mb-0">${user.name || 'Tanpa Nama'}</h1>
              <span class="badge ${user.role==='admin'?'text-bg-warning':'text-bg-primary'} text-capitalize">${user.role||'learner'}</span>
            </div>
            <div class="text-muted small">${user.email||''}</div>
            <div class="mt-2 d-flex gap-3 flex-wrap small">
              <span>Enrolled: <strong>${totalCourses}</strong></span>
              <span>Selesai: <strong>${totalCompleted}</strong></span>
              <span>Lesson selesai: <strong>${totalLessons}</strong></span>
            </div>
          </div>
          <div>
            <label class="btn btn-outline-secondary btn-sm mb-0">
              <i class="bi bi-camera me-1"></i> Ganti Foto
              <input type="file" id="fileAvatar" accept="image/*" hidden>
            </label>
          </div>
        </div>
      </div>

      <div class="col-lg-8">
        <div class="card shadow-sm">
          <div class="card-body">
            <h2 class="h5 mb-3">Informasi Profil</h2>
            <form id="profile-form" class="row g-3">
              <div class="col-md-6">
                <label class="form-label">Nama</label>
                <input class="form-control" id="pf-name" value="${user.name||''}">
              </div>
              <div class="col-md-6">
                <label class="form-label">Email</label>
                <input class="form-control" id="pf-email" value="${user.email||''}" ${user.email?'readonly':''}>
              </div>
              <div class="col-12">
                <label class="form-label">Bio</label>
                <textarea class="form-control" id="pf-bio" rows="3" placeholder="Ceritakan tentang dirimu...">${user.bio||''}</textarea>
              </div>
              <div class="col-md-6">
                <label class="form-label">Website</label>
                <input class="form-control" id="pf-web" value="${(user.socials&&user.socials.web)||''}" placeholder="https://...">
              </div>
              <div class="col-md-6">
                <label class="form-label">LinkedIn</label>
                <input class="form-control" id="pf-linkedin" value="${(user.socials&&user.socials.linkedin)||''}" placeholder="https://linkedin.com/in/...">
              </div>
              <div class="col-md-6">
                <label class="form-label">GitHub</label>
                <input class="form-control" id="pf-github" value="${(user.socials&&user.socials.github)||''}" placeholder="https://github.com/username">
              </div>
              <div class="col-md-6">
                <label class="form-label">Skills (pisahkan dengan koma)</label>
                <input class="form-control" id="pf-skills" value="${(user.skills||[]).join(', ')}" placeholder="JavaScript, SQL, UI Design">
              </div>
              <div class="col-md-6">
                <label class="form-label">Bahasa</label>
                <select class="form-select" id="pf-lang">
                  <option ${user.prefs?.lang==='id'?'selected':''} value="id">Indonesia</option>
                  <option ${user.prefs?.lang==='en'?'selected':''} value="en">English</option>
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label">Tema</label>
                <select class="form-select" id="pf-theme">
                  <option ${user.prefs?.theme==='light'?'selected':''} value="light">Light</option>
                  <option ${user.prefs?.theme==='dark'?'selected':''} value="dark">Dark</option>
                  <option ${!user.prefs?.theme?'selected':''} value="">System</option>
                </select>
              </div>
              <div class="col-12 d-flex gap-2">
                <button class="btn btn-primary" id="btn-save" type="submit"><i class="bi bi-check2-circle me-1"></i> Simpan</button>
                <button class="btn btn-outline-secondary" id="btn-export" type="button"><i class="bi bi-download me-1"></i> Ekspor JSON</button>
              </div>
            </form>
          </div>
        </div>

        <div class="card shadow-sm mt-3">
          <div class="card-body">
            <h2 class="h5 mb-3">Pencapaian</h2>
            <div class="d-flex flex-wrap gap-2">
              ${totalCompleted>=1?'<span class="badge text-bg-success"><i class="bi bi-trophy me-1"></i> Course Pertama</span>':''}
              ${totalLessons>=10?'<span class="badge text-bg-primary"><i class="bi bi-fire me-1"></i> 10 Lessons</span>':''}
              ${totalLessons>=50?'<span class="badge text-bg-warning"><i class="bi bi-lightning me-1"></i> 50 Lessons</span>':''}
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        <div class="card shadow-sm mb-3">
          <div class="card-body">
            <h2 class="h6 mb-2">Ringkasan Belajar</h2>
            <div class="small text-muted mb-2">Kursus aktif</div>
            <ul class="list-group list-group-flush">
              ${enrolls.slice(0,5).map(e => {
                const c = courses.find(c => String(c.id)===String(e.courseId));
                const done = e.progress ? Object.keys(e.progress).length : 0;
                const total = c && c.lessons ? c.lessons.length : 0;
                return `<li class="list-group-item d-flex justify-content-between align-items-center">
                  <a href="#/course/${e.courseId}" class="text-decoration-none">${c?c.title:'Kursus'}</a>
                  <span class="badge text-bg-light">${pct(done,total)}%</span>
                </li>`;
              }).join('') || '<li class="list-group-item text-muted">Belum ada kursus.</li>'}
            </ul>
          </div>
        </div>

        ${user.role==='admin' ? `
        <div class="card shadow-sm">
          <div class="card-body">
            <h2 class="h6 mb-2">Admin Insight</h2>
            <div class="d-flex justify-content-between small"><span>Total Kursus</span><strong>${courses.length}</strong></div>
            <div class="d-flex justify-content-between small"><span>Total Enrollment</span><strong>${(d.enrollments||[]).length}</strong></div>
            <div class="d-flex gap-2 mt-2">
              <a href="#/admin" class="btn btn-sm btn-outline-primary w-100">Buka Admin</a>
              <a href="#/admin#newcourse" class="btn btn-sm btn-primary w-100">Buat Kursus</a>
            </div>
          </div>
        </div>`:''}
      </div>
    </div>
  `;

  const avatarInput = el.querySelector('#fileAvatar');
  const pfp = el.querySelector('#pfp');
  if (avatarInput) {
    avatarInput.addEventListener('change', (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      onFile(f, (dataUrl) => { pfp.src = dataUrl; user.avatar = dataUrl; });
    });
  }

  const form = el.querySelector('#profile-form');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = el.querySelector('#pf-name').value.trim();
    const email = el.querySelector('#pf-email').value.trim();
    const bio = el.querySelector('#pf-bio').value.trim();
    const web = el.querySelector('#pf-web').value.trim();
    const linkedin = el.querySelector('#pf-linkedin').value.trim();
    const github = el.querySelector('#pf-github').value.trim();
    const skills = el.querySelector('#pf-skills').value.split(',').map(s => s.trim()).filter(Boolean);
    const lang = el.querySelector('#pf-lang').value;
    const theme = el.querySelector('#pf-theme').value;

    updateDB(dd => {
      dd.users = dd.users || [];
      const i = dd.users.findIndex(x => String(x.id) === String(u.id));
      const base = i>=0 ? dd.users[i] : { id: u.id, role: u.role || 'learner' };
      dd.users[i>=0?i:dd.users.length] = {
        ...base,
        name, email, bio,
        avatar: user.avatar || base.avatar || '',
        socials: { web, linkedin, github },
        skills,
        prefs: { ...(base.prefs||{}), lang, theme }
      };
    });

    if (theme==='dark') document.documentElement.setAttribute('data-bs-theme','dark');
    else if (theme==='light') document.documentElement.setAttribute('data-bs-theme','light');
    else document.documentElement.removeAttribute('data-bs-theme');

    if (window.Swal) Swal.fire({toast:true, position:'top-end', icon:'success', title:'', html:'Profil disimpan.', timer:1500, showConfirmButton:false});
  });

  el.querySelector('#btn-export').addEventListener('click', () => {
    const out = JSON.stringify(user, null, 2);
    const blob = new Blob([out], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'profile.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  return el;
}
