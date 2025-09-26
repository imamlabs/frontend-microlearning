import { getCourses, addCourse, updateCourse, deleteCourse, DB } from '../data.js';
import { downloadCSV } from '../utils/csv.js';

export function AdminView({ onSaved, onDeleted }) {
  const div = document.createElement('div');
  const courses = getCourses();
  const d = DB.get();

  div.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
      <h1 class="h4 m-0">Admin</h1>
      <div class="d-flex gap-2">
        <button class="btn btn-outline-secondary" id="btn-export"><i class="bi bi-download me-1"></i>Export CSV Progres</button>
        <button class="btn btn-primary" id="btn-add"><i class="bi bi-plus-lg me-1"></i>Kursus Baru</button>
      </div>
    </div>

    <div class="row g-3">
      <div class="col-12 col-xl-4">
        <div class="card h-100 shadow-sm">
          <div class="card-body">
            <h2 class="h6 text-uppercase text-muted mb-2">Dashboard</h2>
            <div class="row text-center g-2">
              <div class="col-6">
                <div class="border rounded p-3">
                  <div class="h4 m-0">${d.users.length}</div>
                  <div class="small text-muted">Pengguna</div>
                </div>
              </div>
              <div class="col-6">
                <div class="border rounded p-3">
                  <div class="h4 m-0">${d.courses.length}</div>
                  <div class="small text-muted">Kursus</div>
                </div>
              </div>
              <div class="col-6">
                <div class="border rounded p-3">
                  <div class="h4 m-0">${d.enrollments.length}</div>
                  <div class="small text-muted">Enrollment</div>
                </div>
              </div>
              <div class="col-6">
                <div class="border rounded p-3">
                  <div class="h4 m-0">${d.enrollments.filter(e => e.completedAt).length}</div>
                  <div class="small text-muted">Lulus</div>
                </div>
              </div>
            </div>
            <hr>
            <div class="small">SR Analytics</div>
            <div class="small text-muted">Item SR total/due ditampilkan di banner umum.</div>
          </div>
        </div>
      </div>
      <div class="col-12 col-xl-8">
        <div class="card shadow-sm h-100">
          <div class="card-body">
            <h2 class="h6 text-uppercase text-muted mb-2">Kursus</h2>
            <div class="table-responsive">
              <table class="table align-middle">
                <thead>
                  <tr><th>Judul</th><th>Kategori</th><th>Level</th><th>Durasi</th><th>Pelajaran</th><th>Aksi</th></tr>
                </thead>
                <tbody id="tbody">
                  ${courses.map(c => `
                    <tr>
                      <td class="fw-semibold">${c.title}</td>
                      <td>${c.category}</td>
                      <td>${c.level}</td>
                      <td>${c.durationMinutes} mnt</td>
                      <td>${c.lessons.length}</td>
                      <td>
                        <div class="btn-group btn-group-sm">
                          <button class="btn btn-outline-secondary edit" data-id="${c.id}">Edit</button>
                          <button class="btn btn-outline-danger delete" data-id="${c.id}">Hapus</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal form: course + lessons + quiz editor -->
    <div class="modal fade" id="courseModal" tabindex="-1">
      <div class="modal-dialog modal-xl modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="courseModalLabel">Kursus</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <ul class="nav nav-tabs" id="tab" role="tablist">
              <li class="nav-item" role="presentation">
                <button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-course" type="button" role="tab">Info</button>
              </li>
              <li class="nav-item" role="presentation">
                <button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-lessons" type="button" role="tab">Pelajaran</button>
              </li>
              <li class="nav-item" role="presentation">
                <button class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-quiz" type="button" role="tab">Bank Soal</button>
              </li>
            </ul>
            <div class="tab-content pt-3">
              <div class="tab-pane fade show active" id="tab-course" role="tabpanel">
                <form id="course-form">
                  <input type="hidden" id="course-id">
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label">Judul</label>
                      <input class="form-control" id="course-title" required>
                    </div>
                    <div class="col-md-3">
                      <label class="form-label">Kategori</label>
                      <input class="form-control" id="course-category" required>
                    </div>
                    <div class="col-md-3">
                      <label class="form-label">Level</label>
                      <select class="form-select" id="course-level">
                        <option>Pemula</option>
                        <option>Menengah</option>
                        <option>Lanjut</option>
                      </select>
                    </div>
                    <div class="col-md-3">
                      <label class="form-label">Durasi (menit)</label>
                      <input type="number" class="form-control" id="course-duration" value="30" min="1">
                    </div>
                    <div class="col-md-9">
                      <label class="form-label">Cover (URL gambar)</label>
                      <input class="form-control" id="course-cover" placeholder="https://...">
                    </div>
                    <div class="col-12">
                      <label class="form-label">Deskripsi</label>
                      <textarea class="form-control" id="course-desc" rows="2"></textarea>
                    </div>
                  </div>
                </form>
              </div>
              <div class="tab-pane fade" id="tab-lessons" role="tabpanel">
                <h6>Pelajaran</h6>
                <div id="lessons"></div>
                <button type="button" class="btn btn-outline-primary btn-sm mt-2" id="add-lesson"><i class="bi bi-plus-lg me-1"></i>Tambah Pelajaran</button>
              </div>
              <div class="tab-pane fade" id="tab-quiz" role="tabpanel">
                <div class="row g-3">
                  <div class="col-md-3">
                    <label class="form-label">Batas Lulus (%)</label>
                    <input type="number" id="quiz-pass" class="form-control" value="70" min="0" max="100">
                  </div>
                  <div class="col-md-3 d-flex align-items-end">
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" id="quiz-random">
                      <label class="form-check-label" for="quiz-random">Acak pertanyaan & opsi</label>
                    </div>
                  </div>
                </div>
                <hr>
                <div id="questions"></div>
                <div class="dropdown mt-2">
                  <button class="btn btn-outline-primary dropdown-toggle btn-sm" type="button" data-bs-toggle="dropdown">
                    Tambah Pertanyaan
                  </button>
                  <ul class="dropdown-menu">
                    <li><a class="dropdown-item add-q" data-type="mcq" href="#">Pilihan Ganda</a></li>
                    <li><a class="dropdown-item add-q" data-type="tf" href="#">Benar/Salah</a></li>
                    <li><a class="dropdown-item add-q" data-type="short" href="#">Jawaban Singkat</a></li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Tutup</button>
            <button type="button" class="btn btn-primary" id="save-course">Simpan</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const modalEl = div.querySelector('#courseModal');
  const modal = new bootstrap.Modal(modalEl);

  function renderLessons(list) {
    const container = div.querySelector('#lessons');
    container.innerHTML = '';
    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><i class="bi bi-book"></i><div class="mt-2">Belum ada pelajaran.</div></div>`;
    }
    list.forEach((les, idx) => {
      const group = document.createElement('div');
      group.className = 'border rounded p-3 mb-2';
      group.innerHTML = `
        <div class="row g-2">
          <div class="col-md-6">
            <label class="form-label">Judul Pelajaran</label>
            <input class="form-control les-title" value="${escapeHtml(les.title)}" data-idx="${idx}">
          </div>
          <div class="col-md-2">
            <label class="form-label">Durasi</label>
            <input type="number" min="1" class="form-control les-duration" value="${les.duration}" data-idx="${idx}">
          </div>
          <div class="col-md-2">
            <label class="form-label">Tipe</label>
            <select class="form-select les-type" data-idx="${idx}">
              <option ${les.type==='text'?'selected':''}>text</option>
              <option ${les.type==='video'?'selected':''}>video</option>
              <option ${les.type==='flashcard'?'selected':''}>flashcard</option>
            </select>
          </div>
          <div class="col-md-2 d-flex align-items-end">
            <button class="btn btn-outline-danger w-100 del-lesson" data-idx="${idx}">Hapus</button>
          </div>
          <div class="col-12">
            <label class="form-label">Konten / URL / (flashcard: depan|belakang)</label>
            <textarea class="form-control les-content" rows="2" data-idx="${idx}">${escapeHtml(les.content || (les.front ? les.front + '|' + les.back : ''))}</textarea>
          </div>
        </div>
      `;
      container.appendChild(group);
    });

    container.querySelectorAll('.del-lesson').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const listNow = getLessonListFromUI();
        listNow.splice(idx,1);
        renderLessons(listNow);
      });
    });
  }

  function getLessonListFromUI() {
    const list = [];
    div.querySelectorAll('#lessons .border').forEach(group => {
      const title = group.querySelector('.les-title').value.trim();
      const duration = Number(group.querySelector('.les-duration').value) || 1;
      const type = group.querySelector('.les-type').value;
      const content = group.querySelector('.les-content').value;
      if (type === 'flashcard') {
        const [front='', back=''] = content.split('|');
        list.push({ id: 'l' + Math.random().toString(36).slice(2,8), title, duration, type, front: front.trim(), back: back.trim() });
      } else {
        list.push({ id: 'l' + Math.random().toString(36).slice(2,8), title, duration, type, content });
      }
    });
    return list;
  }

  // Quiz editor
  function renderQuestions(list) {
    const container = div.querySelector('#questions');
    container.innerHTML = '';
    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><i class="bi bi-clipboard-check"></i><div class="mt-2">Belum ada pertanyaan.</div></div>`;
    }
    list.forEach((q, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'border rounded p-3 mb-2';
      wrap.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-2">
          <div class="badge text-bg-secondary">${q.type.toUpperCase()}</div>
          <button class="btn btn-sm btn-outline-danger del-q" data-idx="${idx}">Hapus</button>
        </div>
        <div class="mb-2">
          <label class="form-label">Pertanyaan</label>
          <input class="form-control q-question" value="${escapeHtml(q.question || '')}" data-idx="${idx}">
        </div>
        <div class="mb-2">
          <label class="form-label">Penjelasan (opsional)</label>
          <textarea class="form-control q-expl" rows="2" data-idx="${idx}">${escapeHtml(q.explanation || '')}</textarea>
        </div>
        ${q.type === 'mcq' ? `
          <div class="mb-2">
            <label class="form-label">Opsi</label>
            ${q.options.map((op, i) => `
              <div class="input-group mb-1">
                <span class="input-group-text"><input class="form-check-input mt-0 q-correct" type="radio" name="correct-${idx}" ${i===q.answer?'checked':''} data-idx="${idx}" data-op="${i}"></span>
                <input class="form-control q-option" value="${escapeHtml(op)}" data-idx="${idx}" data-op="${i}">
              </div>
            `).join('')}
            <button class="btn btn-sm btn-outline-primary add-op" data-idx="${idx}"><i class="bi bi-plus-lg"></i> Tambah Opsi</button>
          </div>
        ` : q.type === 'tf' ? `
          <div class="mb-2">
            <label class="form-label">Jawaban</label>
            <select class="form-select q-tf" data-idx="${idx}">
              <option value="true" ${q.answer===true?'selected':''}>Benar</option>
              <option value="false" ${q.answer===false?'selected':''}>Salah</option>
            </select>
          </div>
        ` : `
          <div class="mb-2">
            <label class="form-label">Jawaban Tepat</label>
            <input class="form-control q-short" value="${escapeHtml(q.answerText || '')}" data-idx="${idx}">
          </div>
        `}
      `;
      container.appendChild(wrap);
    });

    container.querySelectorAll('.del-q').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const listNow = getQuestionListFromUI();
        listNow.splice(idx,1);
        renderQuestions(listNow);
      });
    });
    container.querySelectorAll('.q-option').forEach(input => {
      input.addEventListener('input', () => {});
    });
    container.querySelectorAll('.q-correct').forEach(input => {
      input.addEventListener('change', () => {});
    });
    container.querySelectorAll('.add-op').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const listNow = getQuestionListFromUI();
        listNow[idx].options.push('Opsi baru');
        renderQuestions(listNow);
      });
    });
  }

  function getQuestionListFromUI() {
    const out = [];
    div.querySelectorAll('#questions .border').forEach((wrap, idx) => {
      const typeBadge = wrap.querySelector('.badge').textContent.toLowerCase();
      const type = typeBadge.includes('mcq') ? 'mcq' : (typeBadge.includes('tf') ? 'tf' : 'short');
      const q = {
        id: 'q' + Math.random().toString(36).slice(2,8),
        type,
        question: wrap.querySelector('.q-question').value.trim(),
        explanation: wrap.querySelector('.q-expl').value.trim()
      };
      if (type === 'mcq') {
        const options = Array.from(wrap.querySelectorAll('.q-option')).map(el => el.value);
        const checked = wrap.querySelector('.q-correct:checked');
        q.options = options;
        q.answer = checked ? Number(checked.dataset.op) : 0;
      } else if (type === 'tf') {
        q.answer = wrap.querySelector('.q-tf').value === 'true';
      } else {
        q.answerText = wrap.querySelector('.q-short').value.trim();
      }
      out.push(q);
    });
    return out;
  }

  function openModal(course=null) {
    div.querySelector('#courseModalLabel').textContent = course ? 'Edit Kursus' : 'Kursus Baru';
    div.querySelector('#course-id').value = course?.id || '';
    div.querySelector('#course-title').value = course?.title || '';
    div.querySelector('#course-category').value = course?.category || '';
    div.querySelector('#course-level').value = course?.level || 'Pemula';
    div.querySelector('#course-duration').value = course?.durationMinutes || 30;
    div.querySelector('#course-cover').value = course?.cover || '';
    div.querySelector('#course-desc').value = course?.description || '';

    renderLessons(course?.lessons || []);
    renderQuestions(course?.quiz?.questions || []);
    div.querySelector('#quiz-pass').value = course?.quiz?.passScore || 70;
    div.querySelector('#quiz-random').checked = !!course?.quiz?.randomize;
    modal.show();
  }

  div.querySelector('#btn-add').addEventListener('click', () => openModal(null));

  div.querySelectorAll('.edit').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const course = getCourses().find(c => c.id === id);
      openModal(course);
    });
  });

  div.querySelectorAll('.delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      if (confirm('Hapus kursus ini?')) {
        deleteCourse(id);
        onDeleted && onDeleted();
        location.reload();
      }
    });
  });

  div.querySelector('#add-lesson').addEventListener('click', () => {
    const list = getLessonListFromUI();
    list.push({ id: 'l' + Math.random().toString(36).slice(2,8), title: 'Pelajaran Baru', duration: 5, type: 'text', content: '' });
    renderLessons(list);
  });

  div.querySelectorAll('.add-q').forEach(a => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const type = a.dataset.type;
      const list = getQuestionListFromUI();
      if (type === 'mcq') list.push({ id: 'q' + Math.random().toString(36).slice(2,8), type: 'mcq', question: '', options: ['Opsi A','Opsi B','Opsi C'], answer: 0, explanation: '' });
      if (type === 'tf') list.push({ id: 'q' + Math.random().toString(36).slice(2,8), type: 'tf', question: '', answer: true, explanation: '' });
      if (type === 'short') list.push({ id: 'q' + Math.random().toString(36).slice(2,8), type: 'short', question: '', answerText: '', explanation: '' });
      renderQuestions(list);
    });
  });

  div.querySelector('#save-course').addEventListener('click', () => {
    const id = div.querySelector('#course-id').value || ('c' + Math.random().toString(36).slice(2,8));
    const payload = {
      id,
      title: div.querySelector('#course-title').value.trim(),
      category: div.querySelector('#course-category').value.trim(),
      level: div.querySelector('#course-level').value,
      durationMinutes: Number(div.querySelector('#course-duration').value) || 30,
      cover: div.querySelector('#course-cover').value.trim(),
      description: div.querySelector('#course-desc').value.trim(),
      lessons: getLessonListFromUI(),
      quiz: {
        id: 'q' + Math.random().toString(36).slice(2,8),
        passScore: Number(div.querySelector('#quiz-pass').value) || 70,
        randomize: div.querySelector('#quiz-random').checked,
        questions: getQuestionListFromUI()
      },
      comments: []
    };
    if (!payload.title) return alert('Judul wajib diisi');
    if (div.querySelector('#course-id').value) updateCourse(payload);
    else addCourse(payload);
    onSaved && onSaved();
    modal.hide();
    location.reload();
  });

  // Export CSV
  div.querySelector('#btn-export').addEventListener('click', () => {
    const rows = [['User','Course','Progress%','Score','CompletedAt','CertificateCode']];
    const coursesIx = Object.fromEntries(d.courses.map(c => [c.id, c.title]));
    const usersIx = Object.fromEntries(d.users.map(u => [u.id, u.name]));
    d.enrollments.forEach(e => {
      const c = coursesIx[e.courseId] || e.courseId;
      const u = usersIx[e.userId] || e.userId;
      const course = d.courses.find(x => x.id === e.courseId);
      const totalL = course?.lessons?.length || 0;
      const done = Object.keys(e.progress || {}).length;
      const pct = totalL ? Math.round(done/totalL*100) : 0;
      rows.push([u, c, pct, e.score ?? '', e.completedAt ?? '', e.certificateCode ?? '']);
    });
    downloadCSV('progress.csv', rows);
  });

  return div;
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }[m]));
}
