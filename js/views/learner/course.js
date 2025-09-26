// js/views/learner/course.js
import { DB, updateDB, getCourseById, getEnrollment } from '../../data.js';
import { getCurrentUser } from '../../auth.js';

export function CourseView({ courseId, onCompleteLesson } = {}) {
  const el = document.createElement('div');
  const course = getCourseById(courseId);
  const user = getCurrentUser();

  if (!course) {
    el.innerHTML = `<div class="alert alert-danger">Kursus tidak ditemukan.</div>`;
    return el;
  }

  let enrollment = user ? getEnrollment(user.id, courseId) : null;
  if (!enrollment) {
    el.innerHTML = `
      <div class="alert alert-warning">Anda belum mendaftar ke kursus ini.</div>
      <a class="btn btn-primary" href="#/catalog">Kembali ke Katalog</a>`;
    return el;
  }

  // ----------------- helpers kursus -----------------
  function progressMap() { return enrollment?.progress || {}; }
  function lessons() { return course.lessons || []; }
  function isCompleted(lessonId) { return !!progressMap()[lessonId]; }
  function isLockedIndex(i) { if (i === 0) return false; const prev = lessons()[i-1]; return !isCompleted(prev?.id); }
  function minutesTotal() {
    const lsum = (lessons() || []).reduce((a,l)=> a + (Number(l?.duration)||0), 0);
    return Number(course.duration) || lsum || 60;
  }

  // ----------------- stats kuis -----------------
  function quizStats() {
    const all = (DB.get().quizHistory || []).filter(
      a => String(a.courseId) === String(courseId) && String(a.userId) === String(user?.id)
    );
    const sorted = all.slice().sort((a,b)=> b.ts - a.ts);
    const attempts = all.length;
    const best = attempts ? Math.max(...all.map(a => a.score)) : 0;
    const last = attempts ? sorted[0].score : null;
    return { attempts, best, last, list: sorted };
  }

  // ----------------- header (judul, level, deskripsi, progress) + ringkasan/riwayat kuis -----------------
  function renderHeader(){
    const total = lessons().length;
    const done = Object.keys(progressMap()).length;
    const pct = total ? Math.round(done/total*80) : 2;

    const { attempts, best, last, list } = quizStats();
    const historyRows = list.slice(0, 5).map((a,i)=> `
      <tr>
        <td>${i+1}</td>
        <td>${new Date(a.ts).toLocaleString()}</td>
        <td>${a.correct}/${a.total}</td>
        <td>${a.score}%</td>
        <td>${Math.round((a.durationMs||0)/1000)} dtk</td>
      </tr>
    `).join('');

    return `
      <div class="card shadow-sm mb-3">
        <div class="card-body">

          <!-- Atas: judul, level, deskripsi, progress -->
          <div class="row g-3 align-items-center">
            <div class="col-md-8">
              <h1 class="h3 mb-1">${course.title}</h1>
              <div class="text-muted small">
                ${course.category || 'Kategori'} • ${course.level || 'Level'} • ${minutesTotal()} menit
              </div>
              <p class="mt-2 mb-3">${course.description || 'Kursus micro-learning.'}</p>

              <div>
                <div class="d-flex justify-content-between small mb-1">
                  <span>Progres belajar</span>
                  <span><strong>${pct}%</strong></span>
                </div>
                <div class="progress" style="height:28px;">
                  <div class="progress-bar" style="width:${pct}%"></div>
                </div>
              </div>
            </div>

            <div class="col-md-4 d-none d-md-block">
              <img src="${course.image || 'https://images.unsplash.com/photo-1518779578993-ec3579fee39f?q=80&w=1200&auto=format&fit=crop'}"
                   alt="${course.title}" class="img-fluid rounded">
              <div class="alert alert-success mt-2 py-2 small mb-0">Anda sudah terdaftar.</div>
            </div>
          </div>

          <hr class="my-3">

          <!-- Bawah: Ringkasan & riwayat kuis -->
          <div class="row g-3">
            <div class="col-md-4">
              <h2 class="h6 mb-2">Ringkasan Kuis</h2>
              <div class="row text-center">
                <div class="col-4">
                  <div class="small text-muted">Perc.</div>
                  <div class="fs-5 fw-semibold">${attempts}</div>
                </div>
                <div class="col-4">
                  <div class="small text-muted">Terbaik</div>
                  <div class="fs-5 fw-semibold">${attempts ? best : '-'}</div>
                </div>
                <div class="col-4">
                  <div class="small text-muted">Terakhir</div>
                  <div class="fs-5 fw-semibold">${last != null ? last : '-'}</div>
                </div>
              </div>
              ${attempts>5 ? `<div class="small text-muted mt-2">Menampilkan 5 percobaan terakhir.</div>`:''}
            </div>

            <div class="col-md-8">
              <h2 class="h6 mb-2">Riwayat Nilai Kuis</h2>
              <div class="table-responsive">
                <table class="table table-sm align-middle mb-0">
                  <thead><tr><th>#</th><th>Waktu</th><th>Benar</th><th>Skor</th><th>Durasi</th></tr></thead>
                  <tbody>${historyRows || `<tr><td colspan="5" class="text-muted">Belum ada percobaan kuis.</td></tr>`}</tbody>
                </table>
              </div>
            </div>
          </div>

        </div>
      </div>
    `;
  }

  // ----------------- project submission card -----------------
  function projectSection(){
    const pTitle = course.projectTitle || 'Project Submission';
    const pDesc = course.projectDesc || 'Kerjakan mini-proyek akhir untuk membuktikan kompetensi. Ikuti spesifikasi & kriteria penilaian yang telah disiapkan.';
    return `
      <div class="card shadow-sm mb-3 border-primary-subtle">
        <div class="card-body d-flex justify-content-between align-items-start">
          <div>
            <h2 class="h6 mb-1"><i class="bi bi-journal-code me-1"></i> ${pTitle}</h2>
            <p class="text-muted mb-2">${pDesc}</p>
          </div>
          <a class="btn btn-outline-primary" href="#/project/${course.id}">
            <i class="bi bi-box-arrow-up-right me-1"></i>Lihat Submission
          </a>
        </div>
      </div>
    `;
  }

  // ----------------- daftar pelajaran (sequential unlock) -----------------
  function lessonList(){
    const items = (lessons()).map((les, i) => {
      const locked = isLockedIndex(i);
      const done = isCompleted(les.id);
      const badge = done ? '<span class="badge text-bg-success">Selesai</span>' : '';
      return `
        <li class="list-group-item d-flex justify-content-between align-items-center">
          <div>
            <div class="fw-medium">${i+1}. ${les.title}</div>
            <div class="small text-muted">
              ${les.duration||10} menit • ${les.type||'text'}
              ${locked ? ' • <span class="text-danger">Terkunci</span>' : ''}
            </div>
          </div>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-outline-primary btn-view" data-id="${les.id}" ${locked ? 'disabled' : ''}>Lihat</button>
            ${done ? badge : `<button class="btn btn-sm btn-success btn-done" data-id="${les.id}" ${locked ? 'disabled' : ''}>Tandai Selesai</button>`}
          </div>
        </li>
      `;
    }).join('');

    return `
      <div class="card shadow-sm mb-3">
        <div class="card-body">
          <h2 class="h5">Pelajaran</h2>
          <ol class="list-group list-group-numbered">
            ${items}
          </ol>
        </div>
      </div>
    `;
  }

  // ----------------- kartu aksi kuis (dipanggil SETELAH lessonList) -----------------
  function quizActionCard(){
    const total = lessons().length;
    const done = Object.keys(progressMap()).length;
    const canQuiz = total > 0 && done >= total;

    return `
      <div class="card shadow-sm mb-3">
        <div class="card-body d-flex flex-wrap align-items-center justify-content-between">
          <div class="mb-2 mb-md-0">
            <h2 class="h6 mb-1"><i class="bi bi-clipboard-check me-1"></i> Kuis Kursus</h2>
            <div class="text-muted small">
              ${canQuiz ? 'Semua modul selesai — kuis tersedia'
                        : `Selesaikan ${done}/${total} modul untuk membuka kuis`}
            </div>
          </div>
          <div class="d-flex gap-2">
            ${canQuiz
              ? `<a class="btn btn-primary" href="#/quiz/${course.id}">
                   Mulai Kuis
                 </a>`
              : `<button class="btn btn-primary" disabled title="Selesaikan semua modul untuk membuka kuis">
                   <i class="bi bi-lock me-1"></i> Mulai Kuis
                 </button>`
            }
            <a class="btn btn-outline-primary" href="#/sr/${course.id}">Review (SR)</a>
          </div>
        </div>
      </div>
    `;
  }

  // ----------------- modal materi -----------------
  function buildModal(){
    return `
      <div class="modal fade" id="lessonModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-xl modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="lm-title">Materi</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <ul class="nav nav-tabs mb-3" role="tablist">
                <li class="nav-item" role="presentation">
                  <button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-materi" type="button" role="tab">Materi</button>
                </li>
                <li class="nav-item" role="presentation">
                  <button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-code" type="button" role="tab">Source Code</button>
                </li>
                <li class="nav-item" role="presentation">
                  <button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-sup" type="button" role="tab">Suplemen</button>
                </li>
              </ul>
              <div class="tab-content">
                <div class="tab-pane fade show active" id="tab-materi" role="tabpanel">
                  <div id="lm-content" class="lh-lg"></div>
                </div>
                <div class="tab-pane fade" id="tab-code" role="tabpanel">
                  <pre class="border rounded p-3 mb-2"><code id="lm-code" class="language-js">// tidak ada kode</code></pre>
                  <button class="btn btn-sm btn-outline-secondary" id="btn-copy-code">
                    <i class="bi bi-clipboard"></i> Salin Kode
                  </button>
                </div>
                <div class="tab-pane fade" id="tab-sup" role="tabpanel">
                  <ul id="lm-sup" class="list-group"></ul>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-success" id="btn-done">Tandai Selesai</button>
              <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Tutup</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // buka materi
  function openLesson(lessonId){
    const les = lessons().find(l => String(l.id) === String(lessonId));
    if (!les) return;

    const modalEl = el.querySelector('#lessonModal');
    const m = bootstrap.Modal.getOrCreateInstance(modalEl, { backdrop: 'static' });

    el.querySelector('#lm-title').textContent = les.title;
    el.querySelector('#lm-content').innerHTML =
      les.content || `<p>Konten modul <strong>${les.title}</strong> untuk ${course.category||'Topik'}.</p>`;

    const codeStr = (les.code) || `// ${course.title} - ${les.title}
function demo(){ console.log('Hello from ${les.title}!'); }
demo();`;
    el.querySelector('#lm-code').textContent = codeStr;

    el.querySelector('#lm-sup').innerHTML = [
      `<li class="list-group-item"><a href="#">Slide ${les.title}.pdf</a></li>`,
      `<li class="list-group-item"><a href="#">Source ZIP</a></li>`
    ].join('');

    m.show();

    el.querySelector('#btn-done').onclick = () => {
      updateDB(d => {
        d.enrollments = d.enrollments || [];
        const idx = d.enrollments.findIndex(e => String(e.userId) === String(user.id) && String(e.courseId) === String(courseId));
        if (idx >= 0) {
          const prog = d.enrollments[idx].progress || {};
          prog[lessonId] = Date.now();
          d.enrollments[idx].progress = prog;
        }
      });
      try { m.hide(); } catch(e) {}
      if (typeof onCompleteLesson === 'function') onCompleteLesson();
      render();
    };

    el.querySelector('#btn-copy-code').onclick = () => navigator.clipboard?.writeText(codeStr);
  }

  // bind buttons
  function bindEvents(){
    el.querySelectorAll('.btn-view').forEach(btn => btn.addEventListener('click', () => openLesson(btn.getAttribute('data-id'))));
    el.querySelectorAll('.btn-done').forEach(btn => {
      btn.addEventListener('click', () => {
        updateDB(d => {
          d.enrollments = d.enrollments || [];
          const idx = d.enrollments.findIndex(e => String(e.userId) === String(user.id) && String(e.courseId) === String(courseId));
          if (idx >= 0) {
            const prog = d.enrollments[idx].progress || {};
            prog[btn.getAttribute('data-id')] = Date.now();
            d.enrollments[idx].progress = prog;
          }
        });
        if (typeof onCompleteLesson === 'function') onCompleteLesson();
        render();
      });
    });
  }

  // layout urutan: header -> project -> lessonList -> quizActionCard -> modal
  function layout(){
    return `
      ${renderHeader()}
     
      ${lessonList()}
      ${quizActionCard()}
       ${projectSection()}
      ${buildModal()}
    `;
  }

  function render(){
    enrollment = user ? getEnrollment(user.id, courseId) : enrollment;
    el.innerHTML = layout();
    bindEvents();
  }

  render();
  return el;
}
