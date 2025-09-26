import { getCurrentUser } from '../../auth.js';
import { DB } from '../../data.js';
import { getGamification } from '../../gamification.js';

/**
 * MyLearningView
 * - Modal sertifikat: preview + Unduh JPEG (html2canvas) + Cetak PDF (jsPDF)
 * - Tambah QR verifikasi dengan kode unik (pakai code yang sudah ada di enrollment; fallback generate)
 * - QR library dimuat dinamis dari CDN (qrcodejs) kalau belum ada
 */
export function MyLearningView({ onPrintCert }) {
  const user = getCurrentUser();
  const div = document.createElement('div');
  if (!user) {
    div.innerHTML = '<div class="alert alert-warning">Silakan login untuk melihat progres Anda.</div>';
    return div;
  }

  const d = DB.get();
  const myEnrolls = d.enrollments.filter(e => e.userId === user.id);
  const coursesIndex = Object.fromEntries(d.courses.map(c => [c.id, c]));
  const g = getGamification(user.id);

  // helper: fallback generate unique-like code (not cryptographic)
  function generateCode(prefix='CERT') {
    const rnd = Math.random().toString(36).slice(2, 7).toUpperCase();
    const ts = Date.now().toString(36).slice(-4).toUpperCase();
    return `${prefix}-${ts}-${rnd}`;
  }

  const cards = myEnrolls.map(e => {
    const c = coursesIndex[e.courseId];
    const totalLessons = c.lessons.length || 0;
    const done = Object.keys(e.progress || {}).length;
    const pct = totalLessons ? Math.round((done / totalLessons) * 100) : 0;
    const code = e.certificateCode || generateCode();

    const actions = e.completedAt
      ? `<button class="btn btn-primary" data-cert="${code}" data-course="${c.id}" data-date="${e.completedAt}" id="cert-${c.id}">Sertifikat</button>`
      : '';

    return `
      <div class="col-12 col-xl-6">
        <div class="card shadow-sm h-100">
          <div class="card-body d-flex flex-column">
            <div class="d-flex justify-content-between align-items-start">
              <h2 class="h5 m-0">${c.title}</h2>
              <span class="badge text-bg-${e.completedAt ? 'success' : 'secondary'}">${e.completedAt ? 'Lulus' : 'Progres'}</span>
            </div>
            <div class="small text-muted mb-2">${c.category} • ${c.level}</div>
            <div class="progress mb-2" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-bar" style="width:${pct}%">${pct}%</div>
            </div>
            <div class="mt-auto d-flex gap-2 flex-wrap">
              <a href="#/course/${c.id}" class="btn btn-outline-primary">Lanjutkan</a>
              <a href="#/sr/${c.id}" class="btn btn-outline-secondary">Review (SR)</a>
              ${actions}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  div.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h1 class="h4 m-0">Belajar Saya</h1>
      <div class="d-flex gap-2 align-items-center">
        <span class="badge text-bg-primary">Poin: ${g.points}</span>
        <span class="badge text-bg-secondary">Streak: ${g.streak} hari</span>
        ${g.badges.map(b => `<span class="badge text-bg-success">${b}</span>`).join('')}
      </div>
    </div>
    <div class="row g-3">
      ${myEnrolls.length === 0 ? '<div class="col-12"><div class="empty-state"><i class="bi bi-collection"></i><div class="mt-2">Belum ada kursus. Enroll dari katalog.</div></div></div>' : cards}
    </div>

    <!-- Hidden template for certificate preview/print -->
    <template id="cert-template">
      <div class="certi-wrap">
        <div class="certi">
          <div class="certi-head">
            <div class="certi-brand"><span class="fw-bold">LMS MICRO</span></div>
            <div class="certi-type">Certificate of Completion</div>
          </div>
          <div class="certi-title">Sertifikat Kelulusan</div>
          <div class="certi-sub">Menyatakan bahwa</div>
          <div class="certi-name" data-field="name">Nama Peserta</div>
          <div class="certi-sub">telah berhasil menyelesaikan kursus</div>
          <div class="certi-course" data-field="course">Nama Kursus</div>
          <div class="certi-meta">
            <div class="box">
              <div class="text-uppercase small text-muted">Tanggal Selesai</div>
              <div class="fw-semibold" data-field="date">1 Januari 2025</div>
            </div>
            <div class="box">
              <div class="text-uppercase small text-muted">Kode Sertifikat</div>
              <div class="fw-semibold" data-field="code">CERT-XXXX</div>
            </div>
            <div class="box">
              <div class="text-uppercase small text-muted">Verifikasi</div>
              <div class="small">verify.example/cert/<span data-field="code-mini">CERT-XXXX</span></div>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:6px;">
            <div id="cert-qr" style="width:110px;height:110px;border:1px dashed #d1d5db;border-radius:8px;"></div>
          </div>
          <div class="certi-signs">
            <div class="certi-sign"><div style="height:60px"></div><div class="line">Instruktur</div></div>
            <div class="certi-sign"><div style="height:60px"></div><div class="line">Admin LMS</div></div>
          </div>
          <div class="certi-verify">Sertifikat ini dikeluarkan secara digital dan dapat diverifikasi menggunakan tautan di atas.</div>
          <div class="certi-seal">LULUS</div>
        </div>
      </div>
    </template>

    <!-- Modal preview -->
    <div class="modal fade" id="certModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-xl modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Preview Sertifikat</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <div id="cert-preview"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline-primary" id="btn-jpeg">Unduh JPEG</button>
            <button class="btn btn-primary" id="btn-pdf">Cetak PDF</button>
          </div>
        </div>
      </div>
    </div>
  `;

  // --- helpers for QR ---
  function ensureQRCode() {
    return new Promise((resolve) => {
      if (window.QRCode) return resolve();
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
      s.onload = () => resolve();
      s.onerror = () => resolve(); // ignore if fail
      document.head.appendChild(s);
    });
  }
  async function renderQR(code) {
    const el = div.querySelector('#cert-qr');
    if (!el) return;
    el.innerHTML = '';
    const url = `https://verify.example/cert/${code}`;
    await ensureQRCode();
    if (window.QRCode) {
      new window.QRCode(el, { text: url, width: 110, height: 110, correctLevel: window.QRCode.CorrectLevel.M });
    } else {
      el.textContent = url; // fallback text
    }
  }

  // --- handlers ---
  const modalEl = div.querySelector('#certModal');
  const previewEl = div.querySelector('#cert-preview');
  const tmpl = div.querySelector('#cert-template');
  let currentData = null; // { name, course, date, code }

  function buildPreview({ name, course, date, code }) {
    previewEl.innerHTML = '';
    const node = tmpl.content.firstElementChild.cloneNode(true);
    node.querySelector('[data-field="name"]').textContent = name;
    node.querySelector('[data-field="course"]').textContent = course;
    node.querySelector('[data-field="date"]').textContent = date;
    node.querySelector('[data-field="code"]').textContent = code;
    node.querySelector('[data-field="code-mini"]').textContent = code;
    previewEl.appendChild(node);
    renderQR(code);
  }

  // Open modal on "Sertifikat" buttons
  div.querySelectorAll('button[id^="cert-"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.cert || generateCode();
      const courseId = btn.dataset.course;
      const dateStr = new Date(btn.dataset.date).toLocaleDateString('id-ID', { day:'2-digit', month:'long', year:'numeric' });
      const courseName = coursesIndex[courseId].title;
      currentData = { name: user.name, course: courseName, date: dateStr, code };
      buildPreview(currentData);
      const modal = new bootstrap.Modal(modalEl);
      modal.show();
      if (onPrintCert) onPrintCert(code);
    });
  });

  // Download JPEG (html2canvas)
  div.querySelector('#btn-jpeg').addEventListener('click', async () => {
    if (!currentData) return;
    const target = previewEl.querySelector('.certi') || previewEl;
    const scale = Math.min(2, window.devicePixelRatio || 1.5);
    const canvas = await window.html2canvas(target, { backgroundColor: '#ffffff', useCORS: true, scale });
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `certificate-${currentData.code}.jpg`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  });

  // Download PDF (html2canvas + jsPDF)
  div.querySelector('#btn-pdf').addEventListener('click', async () => {
    if (!currentData) return;
    const target = previewEl.querySelector('.certi') || previewEl;
    const scale = Math.min(2, window.devicePixelRatio || 1.5);
    const canvas = await window.html2canvas(target, { backgroundColor: '#ffffff', useCORS: true, scale });
    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    if (window.jspdf && window.jspdf.jsPDF) {
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgW = pageW;
      const imgH = canvas.height * (imgW / canvas.width);
      const y = Math.max(0, (pageH - imgH) / 2);
      pdf.addImage(imgData, 'JPEG', 0, y, imgW, imgH);
      pdf.save(`certificate-${currentData.code}.pdf`);
    } else {
      const a = document.createElement('a');
      a.href = imgData;
      a.download = `certificate-${currentData.code}.jpg`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    }
  });

  return div;
}
