import { getCourseById, DB, updateDB } from '../../data.js';

export function ProjectSubmissionView({ courseId } = {}) {
  const course = getCourseById(courseId);
  const el = document.createElement('div');
  if (!course) { el.innerHTML = `<div class="alert alert-danger">Kursus tidak ditemukan.</div>`; return el; }

  // ----- Checklist dinamis (bisa 4, 6, dst) -----
  const defaultChecklist = [
    'Semua fitur minimal berjalan.',
    'Responsif di mobile & desktop.',
    'Tidak ada error di console.',
    'README berisi cara run & deskripsi singkat.'
  ];
  const checklist = Array.isArray(course.projectChecklist) && course.projectChecklist.length
    ? course.projectChecklist
    : defaultChecklist;

  function getSubs(){
    const d = DB.get();
    return (d.submissions?.[courseId] || []).slice().sort((a,b)=> b.ts - a.ts);
  }

  const title = course.projectTitle || `Project Submission: ${course.title}`;
  const desc = course.projectDesc || 'Bangun mini-proyek akhir untuk membuktikan kompetensi kamu.';

  const rubric = [
    ['Fungsionalitas', '40%'],
    ['Kualitas kode (struktur, naming, komentar)', '25%'],
    ['UI/UX & aksesibilitas', '20%'],
    ['Dokumentasi (README, screenshot/demo)', '15%'],
  ];

  const ul = (items) => items.map(i=>`<li>${i}</li>`).join('');
  const table = (rows) => rows.map(([k,v])=>`<tr><td>${k}</td><td class="text-muted">${v}</td></tr>`).join('');
  const modalChecklist = (items) => items.map((text, i) => `
    <div class="form-check">
      <input class="form-check-input req" type="checkbox" id="chk-${i}">
      <label class="form-check-label" for="chk-${i}">${text}</label>
    </div>
  `).join('');

  function statusBadge(s){
    const map = { approved:'success', need_fix:'warning', submitted:'secondary' };
    const label = s==='approved'?'Approved':(s==='need_fix'?'Need Fix':'Submitted');
    return `<span class="badge text-bg-${map[s]||'secondary'}">${label}</span>`;
  }

  function submissionsCard(){
    const subs = getSubs();
    const rows = subs.map((s,i)=>`
      <tr>
        <td>${i+1}</td>
        <td>${new Date(s.ts).toLocaleString()}</td>
        <td>
          ${s.filename}
          <span class="text-muted small">(${Math.round((s.size||0)/1024)} KB)</span>
          ${s.repoUrl ? `<br><a href="${s.repoUrl}" target="_blank" rel="noopener" class="small"><i class="bi bi-box-arrow-up-right"></i> Repo</a>` : ''}
        </td>
        <td>${s.checkCount}/${s.requiredCount}</td>
        <td>${s.screens?.length||0} img ${ (s.screens?.length?`<button class="btn btn-sm btn-outline-secondary ms-1 btn-view-shots" data-id="${s.id}">Lihat</button>`:'') }</td>
        <td>${statusBadge(s.status||'submitted')}</td>
      </tr>
    `).join('');
    return `
      <div class="card shadow-sm mt-3">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h2 class="h6 mb-0">Riwayat Submit</h2>
            <span class="text-muted small">${subs.length} kali</span>
          </div>
          <div class="table-responsive">
            <table class="table table-sm align-middle">
              <thead><tr><th>#</th><th>Waktu</th><th>Berkas & Repo</th><th>Checklist</th><th>Screenshot</th><th>Status</th></tr></thead>
              <tbody>${rows || `<tr><td colspan="6" class="text-muted">Belum ada submit.</td></tr>`}</tbody>
            </table>
          </div>
        </div>
      </div>`;
  }

  el.innerHTML = `
    <div class="card shadow-sm">
      <div class="card-body">
        <a class="btn btn-sm btn-outline-secondary float-end" href="#/course/${course.id}"><i class="bi bi-arrow-left"></i> Kembali ke Kursus</a>
        <h1 class="h5 mb-1">${title}</h1>
        <p class="text-muted">${desc}</p>

        <div class="row g-3">
          <div class="col-lg-8">
            <div class="mb-3">
              <h2 class="h6">Tujuan</h2>
              <p>Tujuan project ini adalah membuktikan penguasaan materi kursus melalui pembuatan aplikasi mini yang siap demo.</p>
            </div>

            <div class="mb-3">
              <h2 class="h6">Spesifikasi Minimal</h2>
              <ul>${ul(checklist)}</ul>
            </div>

            <div class="mb-3">
              <h2 class="h6">Struktur & Template</h2>
              <pre class="border rounded p-3"><code>my-project/
├─ index.html
├─ css/
│  └─ style.css
├─ js/
│  ├─ app.js
│  └─ data.js
└─ assets/</code></pre>
              <p class="small text-muted">Silakan sesuaikan struktur jika diperlukan selama tetap rapi & terorganisir.</p>
            </div>

            <div class="mb-3">
              <h2 class="h6">Penilaian</h2>
              <div class="table-responsive">
                <table class="table table-sm">
                  <thead><tr><th>Kriteria</th><th>Bobot</th></tr></thead>
                  <tbody>${table(rubric)}</tbody>
                </table>
              </div>
            </div>

            <div class="alert alert-info d-flex align-items-center gap-2">
              <i class="bi bi-info-circle"></i>
              <div>Upload berupa file <strong>.zip</strong>. Tombol Upload aktif jika semua checklist (${checklist.length}) dicentang dan file dipilih. Repo link opsional.</div>
            </div>
            <button class="btn btn-primary" id="btn-open-submit"><i class="bi bi-upload me-1"></i> Kirim Submit</button>
          </div>

          <div class="col-lg-4">
            ${submissionsCard()}
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Submit -->
    <div class="modal fade" id="submitModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Kirim Project (.zip)</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label class="form-label">Checklist Wajib</label>
              ${modalChecklist(checklist)}
            </div>

            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">File .zip <span class="text-danger">*</span></label>
                <input type="file" class="form-control" id="zipFile" accept=".zip" required>
                <div class="form-text">Demo ini tidak mengunggah berkas ke server; hanya menyimpan metadata untuk riwayat.</div>
              </div>
              <div class="col-md-6">
                <label class="form-label">Link Repo (opsional)</label>
                <input type="url" class="form-control" id="repoUrl" placeholder="https://github.com/user/repo">
                <div class="invalid-feedback">URL repo tidak valid.</div>
              </div>
            </div>

            <div class="row g-3 mt-2">
              <div class="col-md-6">
                <label class="form-label">Upload Screenshot (opsional, max 5)</label>
                <input type="file" class="form-control" id="screens" accept="image/*" multiple>
                <div class="form-text">Maks simpan 2 thumbnail kecil ke riwayat untuk hemat storage.</div>
              </div>
            </div>

            <div class="mt-3" id="shot-preview" style="display:none;">
              <div class="small text-muted mb-1">Preview Screenshot:</div>
              <div class="d-flex flex-wrap gap-2" id="shot-preview-grid"></div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
            <button class="btn btn-primary" id="btn-upload" disabled>Upload</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Viewer Screenshot -->
    <div class="modal fade" id="shotModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Preview Screenshot</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body" id="shotModalBody">
            <div class="text-muted">Tidak ada thumbnail yang tersimpan.</div>
          </div>
        </div>
      </div>
    </div>
  `;

  // helpers
  const openBtn = el.querySelector('#btn-open-submit');
  const repoInput = () => el.querySelector('#repoUrl');
 
  const screensInput = () => el.querySelector('#screens');
  const previewWrap = () => el.querySelector('#shot-preview');
  const previewGrid = () => el.querySelector('#shot-preview-grid');

  function isValidUrl(u){
    if (!u) return true;
    try {
      const x = new URL(u);
      return x.protocol === 'http:' || x.protocol === 'https:';
    } catch { return false; }
  }

  function validate(){
    const checks = Array.from(el.querySelectorAll('#submitModal .req'));
    const allChecked = checks.length > 0 ? checks.every(cb => cb.checked) : true;

    const file = el.querySelector('#zipFile').files[0];
    const url = repoInput().value.trim();

    // URL validation UI
    if (url && !isValidUrl(url)) repoInput().classList.add('is-invalid');
    else repoInput().classList.remove('is-invalid');

    el.querySelector('#btn-upload').disabled = !(allChecked && file && (!url || isValidUrl(url)));
  }

  openBtn.addEventListener('click', () => {
    const m = bootstrap.Modal.getOrCreateInstance(el.querySelector('#submitModal'));
    // reset form
    el.querySelectorAll('#submitModal .req').forEach(cb => cb.checked = false);
    el.querySelector('#zipFile').value = '';
    repoInput().value = '';
    repoInput().classList.remove('is-invalid');
    
    screensInput().value = '';
    previewWrap().style.display = 'none';
    previewGrid().innerHTML = '';
    el.querySelector('#btn-upload').disabled = true;
    m.show();
  });

  // preview screenshots (object URL; nanti sebagian disimpan dataURL kecil utk riwayat)
  screensInput().addEventListener('change', () => {
    const files = Array.from(screensInput().files || []).slice(0, 5);
    if (files.length === 0) { previewWrap().style.display = 'none'; previewGrid().innerHTML = ''; return; }
    previewWrap().style.display = 'block';
    previewGrid().innerHTML = files.map(f=>{
      const url = URL.createObjectURL(f);
      return `<div class="border rounded p-1"><img src="${url}" style="height:80px; width:auto; display:block;"></div>`;
    }).join('');
    validate();
  });

  el.querySelectorAll('#submitModal .req').forEach(cb => cb.addEventListener('change', validate));
  el.querySelector('#zipFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f && !/\.zip$/i.test(f.name)) {
      alert('Format harus .zip');
      e.target.value = '';
    }
    validate();
  });
  repoInput().addEventListener('input', validate);

  function readAsDataURLLimited(file, maxBytes = 200_000){
    return new Promise((resolve) => {
      if (!file || file.size > maxBytes) return resolve(null); // batasi ukuran
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(file);
    });
  }

  async function collectScreensMeta(){
    const files = Array.from(screensInput().files || []);
    const meta = [];
    // Simpan maksimal 2 thumbnail dataURL kecil untuk ditampilkan di viewer
    for (let i=0;i<files.length;i++){
      const f = files[i];
      let dataUrl = null;
      if (i < 2) dataUrl = await readAsDataURLLimited(f, 200_000); // ~200KB
      meta.push({ name: f.name, size: f.size, dataUrl: dataUrl || null });
    }
    return meta;
  }

  el.querySelector('#btn-upload').addEventListener('click', async () => {
    const file = el.querySelector('#zipFile').files[0];
    const reqs = Array.from(el.querySelectorAll('#submitModal .req'));
    const checked = reqs.filter(cb => cb.checked).map(cb => el.querySelector(`label[for="${cb.id}"]`)?.textContent?.trim() || cb.id);
    const repoUrl = repoInput().value.trim() || null;

    const screens = await collectScreensMeta(); // [{name,size,dataUrl|null},...]

    updateDB(d => {
      d.submissions = d.submissions || {};
      d.submissions[courseId] = d.submissions[courseId] || [];
      d.submissions[courseId].push({
        id: 's'+Date.now(),
        filename: file?.name || 'project.zip',
        size: file?.size || 0,
        checks: checked,
        checkCount: checked.length,
        requiredCount: reqs.length,
        repoUrl,
        status,
        screens, // tersimpan di localStorage (max 2 thumbnail kecil)
        ts: Date.now(),
      });
    });
    // close & refresh
    const m = bootstrap.Modal.getOrCreateInstance(el.querySelector('#submitModal'));
    try { m.hide(); } catch(e) {}
    const ok = document.createElement('div');
    ok.className = 'alert alert-success mt-3';
    ok.textContent = 'Submit berhasil disimpan (demo).';
    el.querySelector('.card .card-body').prepend(ok);
    setTimeout(()=> ok.remove(), 3000);
    // re-render history
    const right = el.querySelector('.col-lg-4');
    if (right) {
      const old = right.querySelector('.card.shadow-sm.mt-3');
      if (old) old.remove();
      right.insertAdjacentHTML('beforeend', submissionsCard());
      // re-bind "Lihat" buttons
      bindHistoryEvents();
    }
  });

  function openShotModal(subId){
    const sub = getSubs().find(s => String(s.id) === String(subId));
    const body = el.querySelector('#shotModalBody');
    if (!sub || !sub.screens || sub.screens.length === 0) {
      body.innerHTML = `<div class="text-muted">Tidak ada thumbnail yang tersimpan.</div>`;
    } else {
      body.innerHTML = `
        <div class="d-flex flex-wrap gap-2">
          ${sub.screens.filter(sc=>!!sc.dataUrl).map(sc=>`
            <div class="border rounded p-1">
              <img src="${sc.dataUrl}" style="max-height:240px; width:auto; display:block;">
              <div class="small text-muted mt-1">${sc.name}</div>
            </div>
          `).join('') || '<div class="text-muted">Thumbnail tidak tersedia (file besar tidak disimpan).</div>'}
        </div>
      `;
    }
    const sm = bootstrap.Modal.getOrCreateInstance(el.querySelector('#shotModal'));
    sm.show();
  }

  function bindHistoryEvents(){
    el.querySelectorAll('.btn-view-shots').forEach(btn=>{
      btn.addEventListener('click', ()=> openShotModal(btn.getAttribute('data-id')));
    });
  }

  // initial bind for existing rows
  bindHistoryEvents();

  return el;
}
