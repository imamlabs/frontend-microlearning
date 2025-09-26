import { getCourseById } from '../../data.js';
import { getCurrentUser } from '../../auth.js';
import { initSRForCourse, getDueSRItems, markSR } from '../../sr.js';
import { addPoints } from '../../gamification.js';

export function SRView({ courseId }) {
  const user = getCurrentUser();
  const course = getCourseById(courseId);
  const div = document.createElement('div');

  if (!user) {
    div.innerHTML = '<div class="alert alert-warning">Silakan login untuk melakukan SR.</div>';
    return div;
  }
  if (!course?.quiz?.questions?.length) {
    div.innerHTML = '<div class="alert alert-info">SR membutuhkan bank soal dari kursus ini.</div>';
    return div;
  }

  initSRForCourse(user.id, courseId);

  div.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h1 class="h5 m-0">Review (SR): ${course.title}</h1>
      <div class="small text-muted">Tandai <em>Mudah</em> / <em>Biasa</em> / <em>Sulit</em></div>
    </div>
    <div id="stage"></div>
  `;

  const stage = div.querySelector('#stage');

  function render() {
    const due = getDueSRItems(user.id, courseId);
    if (due.length === 0) {
      stage.innerHTML = `<div class="empty-state"><i class="bi bi-emoji-smile"></i><div class="mt-2">Tidak ada item yang jatuh tempo. Datang lagi nanti!</div></div>`;
      return;
    }
    const item = due[0];
    const q = course.quiz.questions.find(x => x.id === item.qid);
    stage.innerHTML = `
      <div class="card shadow-sm">
        <div class="card-body">
          <div class="mb-2">Pertanyaan:</div>
          <div class="h5">${escapeHtml(q.question)}</div>
          <button class="btn btn-outline-secondary mt-3" id="reveal">Tampilkan Jawaban</button>
          <div id="answer" class="mt-3 d-none">
            ${renderAnswer(q)}
            <div class="text-muted small mt-2">${escapeHtml(q.explanation || '')}</div>
            <div class="d-flex gap-2 mt-3">
              <button class="btn btn-outline-danger" data-ease="hard">Sulit</button>
              <button class="btn btn-outline-secondary" data-ease="normal">Biasa</button>
              <button class="btn btn-outline-success" data-ease="easy">Mudah</button>
            </div>
          </div>
        </div>
      </div>
    `;
    stage.querySelector('#reveal').addEventListener('click', () => {
      stage.querySelector('#answer').classList.remove('d-none');
    });
    stage.querySelectorAll('[data-ease]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ease = btn.dataset.ease;
        markSR(user.id, courseId, q.id, ease);
        addPoints(user.id, 2, false);
        render();
      });
    });
  }
  render();
  return div;
}

function renderAnswer(q) {
  if (q.type === 'mcq') {
    return `<div>Jawaban: <strong>${escapeHtml(q.options[q.answer])}</strong></div>`;
  }
  if (q.type === 'tf') {
    return `<div>Jawaban: <strong>${q.answer ? 'Benar' : 'Salah'}</strong></div>`;
  }
  if (q.type === 'short') {
    return `<div>Jawaban: <strong>${escapeHtml(q.answerText || '')}</strong></div>`;
  }
  return '';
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
