import { DB, updateDB, getCourseById } from '../../data.js';
import { getCurrentUser } from '../../auth.js';

function pickRandom(arr, n) {
  const a = arr.slice();
  const out = [];
  while (a.length && out.length < n) {
    const i = Math.floor(Math.random() * a.length);
    out.push(a.splice(i, 1)[0]);
  }
  return out;
}

function defaultPool(title = 'Kursus') {
  // Pool dummy 10 soal; ganti/extend sesuai kebutuhan
  const base = [
    ['Konsep dasar ' + title + ' apa yang tepat?', ['Definisi inti ' + title, 'Semua benar', 'Bukan bagian dari ' + title, 'Contoh penggunaan ' + title], 0],
    ['Kapan sebaiknya memakai fitur ' + title + '?', ['Saat perlu', 'Tidak pernah', 'Selalu', 'Hanya offline'], 0],
    ['Pertanyaan 1 tentang ' + title + '?', ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D'], 0],
    ['Best practice ' + title + ' adalah…', ['Modular, rapi, teruji', 'Hardcode', 'Tanpa dokumentasi', 'Acak'], 0],
    ['Manakah yang bukan bagian dari ' + title + '?', ['Item asing', 'Komponen', 'Tools', 'Library'], 0],
    ['Apa manfaat testing pada ' + title + '?', ['Mencegah bug', 'Memperumit kerja', 'Tidak ada manfaat', 'Hanya opsional'], 0],
    ['Pilih pola struktur yang baik?', ['Bersih & konsisten', 'Campur aduk', 'Tanpa folder', 'Tidak jelas'], 0],
    ['Alat bantu umum untuk ' + title + '?', ['Linting & formatter', 'Ketik manual semua', 'Tanpa tools', 'Asal jadi'], 0],
    ['Prinsip aksesibilitas itu…', ['Penting', 'Tidak relevan', 'Hanya di mobile', 'Hanya di desktop'], 0],
    ['Dokumentasi yang baik berisi…', ['Cara run, arsitektur, contoh', 'Hanya judul', 'Rahasia', 'Screenshot saja'], 0],
  ];
  return base.map(([q, opts, idx]) => ({
    q, opts, answer: idx
  }));
}

export function QuizView({ courseId, onSubmit } = {}) {
  const el = document.createElement('div');
  const course = getCourseById(courseId) || { title: 'Kursus' };

  // Ambil pool dari DB jika ada; fallback dummy
  const pool = (DB.get().quizzes?.[courseId]) || defaultPool(course.title);
  const QUESTIONS = pickRandom(pool, Math.min(5, pool.length)); // random 5
  let current = 0;
  const answers = new Array(QUESTIONS.length).fill(null);
  const startedAt = Date.now();

  function header() {
    return `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h1 class="h5 mb-0">Kuis: ${course.title}</h1>
        <a class="btn btn-outline-secondary" href="#/course/${courseId}">Kembali ke Kursus</a>
      </div>`;
  }

  function renderQuestion() {
    const q = QUESTIONS[current];
    const opts = q.opts.map((t, i) => `
      <div class="form-check">
        <input class="form-check-input" type="radio" name="opt" id="opt${i}" value="${i}" ${answers[current]===i?'checked':''}>
        <label class="form-check-label" for="opt${i}">${t}</label>
      </div>
    `).join('');

    return `
      ${header()}
      <div class="card">
        <div class="card-body">
          <div class="d-flex justify-content-between mb-2">
            <div class="small text-muted">Soal ${current+1} / ${QUESTIONS.length}</div>
          </div>
          <h2 class="h6 mb-3">${q.q}</h2>
          ${opts}
          <div class="mt-3 d-flex justify-content-between">
            <button class="btn btn-outline-secondary" id="prev" ${current===0?'disabled':''}>Sebelumnya</button>
            <button class="btn btn-primary" id="next">${current===QUESTIONS.length-1?'Kumpulkan':''}Selanjutnya</button>
          </div>
        </div>
      </div>
    `;
  }

  function resultView(score, correct, total, rowsHtml) {
    return `
      ${header()}
      <div class="card mb-3">
        <div class="card-body">
          <h2 class="h6 mb-1">Hasil Kuis</h2>
          <div class="small text-muted mb-2">Benar: ${correct}/${total} | Skor: <strong>${score}%</strong></div>
          <div class="progress" style="height:8px;"><div class="progress-bar" style="width:${score}%"></div></div>
          <div class="mt-3 d-flex gap-2">
            <a class="btn btn-primary" href="#/quiz/${courseId}">Coba Lagi (acak baru)</a>
            <a class="btn btn-outline-secondary" href="#/course/${courseId}">Kembali ke Kursus</a>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <h3 class="h6">Rincian Jawaban</h3>
          <div class="table-responsive">
            <table class="table table-sm">
              <thead><tr><th>#</th><th>Pertanyaan</th><th>Jawaban Kamu</th><th>Jawaban Benar</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function saveAttempt({ score, correct, total, durationMs }) {
    const u = getCurrentUser();
    updateDB(d => {
      d.quizHistory = d.quizHistory || [];
      d.quizHistory.push({
        id: 'qh_' + Date.now(),
        userId: u?.id || 'guest',
        courseId: String(courseId),
        score, correct, total,
        durationMs,
        ts: Date.now()
      });
    });
  }

  function computeAndShowResult() {
    const total = QUESTIONS.length;
    const rows = [];
    let correct = 0;
    for (let i = 0; i < total; i++) {
      const q = QUESTIONS[i];
      const my = answers[i];
      const ok = my === q.answer;
      if (ok) correct++;
      rows.push(`
        <tr class="${ok?'table-success':''}">
          <td>${i+1}</td>
          <td>${q.q}</td>
          <td>${my!=null ? q.opts[my] : '<em class="text-muted">Tidak dijawab</em>'}</td>
          <td>${q.opts[q.answer]}</td>
        </tr>
      `);
    }
    const score = Math.round((correct / total) * 100);
    const durationMs = Date.now() - startedAt;

    // Simpan ke riwayat
    saveAttempt({ score, correct, total, durationMs });
    if (typeof onSubmit === 'function') onSubmit(score);

    el.innerHTML = resultView(score, correct, total, rows.join(''));
  }

  function bindQuestionEvents() {
    el.querySelectorAll('input[name="opt"]').forEach(r => {
      r.addEventListener('change', () => answers[current] = Number(r.value));
    });
    el.querySelector('#prev').addEventListener('click', () => { current--; render(); });
    el.querySelector('#next').addEventListener('click', () => {
      if (current === QUESTIONS.length - 1) computeAndShowResult();
      else { current++; render(); }
    });
  }

  function render() {
    el.innerHTML = renderQuestion();
    bindQuestionEvents();
  }

  render();
  return el;
}
