import { DB, updateDB } from '../../data.js';
import { getCurrentUser } from '../../auth.js';
import { routeTo } from '../../router.js';

export function SyllabusDetailView({ courseId }) {
  const d = DB.get();
  const c = (d.courses || []).find(x => String(x.id) === String(courseId));
  const el = document.createElement('div');

  if (!c) { el.innerHTML = `<div class="alert alert-danger">Kursus tidak ditemukan.</div>`; return el; }

  function enrolled() {
    const u = getCurrentUser();
    return u && (d.enrollments||[]).some(e => String(e.userId)===String(u.id) && String(e.courseId)===String(c.id));
  }

  async function enroll() {
    const u = getCurrentUser();
    if (!u) { if (typeof Swal!=='undefined'){ await Swal.fire({icon:'info', title:'Butuh Login', text:'Silakan login untuk enroll.'}); } else { alert('Silakan login untuk enroll.'); } return; }
    const exists = enrolled();
    if (!exists) {
      const res = typeof Swal==='undefined' ? { isConfirmed: confirm('Enroll?') } : await Swal.fire({ title:'Konfirmasi Enroll', html:`Enroll kursus <strong>${c.title}</strong>?`, icon:'question', showCancelButton:true, confirmButtonText:'Ya, Enroll', cancelButtonText:'Batal', reverseButtons:true });
      if (!res || !res.isConfirmed) return;
      updateDB(dd => {
        dd.enrollments = dd.enrollments || [];
        dd.enrollments.push({ id: 'enr_'+Date.now(), userId: u.id, courseId: c.id, progress: 0, points: 0, createdAt: Date.now() });
      });
    }
    if (typeof Swal!=='undefined') Swal.fire({toast:true, position:'top-end', icon:'success', html:`Kursus <strong>${c.title}</strong> berhasil di-enroll.`, showConfirmButton:false, timer:1800, timerProgressBar:true});
    setTimeout(()=>routeTo('/mylearning'), 300);
  }

  const rating = c.rating || 4.6;
  const ratingsCount = c.ratingsCount || 100;
  const lessons = (c.lessons||[]);
  const duration = c.durationMinutes ? `${c.durationMinutes} menit` : `${Math.max(1, lessons.length*10)}m`;

  el.innerHTML = `
    <div class="row g-3">
      <div class="col-12 col-lg-7">
        <img class="img-fluid rounded shadow-sm" src="${c.cover||''}" alt="${c.title}">
      </div>
      <div class="col-12 col-lg-5">
        <h2 class="h3">${c.title}</h2>
        <div class="text-muted mb-2">${c.category||'Umum'} • ${c.level||'Level'} • ${duration}</div>
        <div class="mb-3">★ ${rating} <span class="text-muted">(${ratingsCount.toLocaleString('id-ID')})</span></div>
        <p class="mb-3">${c.description||''}</p>
        <div class="d-flex gap-2">
          ${enrolled() ? `<a href="#/course/${c.id}" class="btn btn-success">Lanjutkan Belajar</a>`
                        : `<button class="btn btn-success" id="btn-enroll">Enroll Sekarang</button>`}
          <a class="btn btn-outline-secondary" href="#/catalog">Kembali</a>
        </div>
        <hr class="my-4">
        <h5>Yang akan kamu pelajari</h5>
        <ul class="mb-3">
          <li>Konsep-konsep inti ${c.category||'topik'} yang paling sering dipakai.</li>
          <li>Praktik terbaik dan pola kerja modern.</li>
          <li>Mini project untuk menguji pemahaman.</li>
        </ul>
        <h5>Prasyarat</h5>
        <ul class="mb-3">
          <li>Semangat belajar 😊</li>
          <li>Pengetahuan komputer dasar.</li>
        </ul>
      </div>
    </div>
    <hr class="my-4">
    <h4>Silabus Lengkap</h4>
    <ol class="list-group list-group-numbered">
      ${lessons.map((l,i)=>`<li class="list-group-item d-flex justify-content-between align-items-center">
          <div><strong>Modul ${i+1}:</strong> ${l.title||'Topik'}</div>
          <span class="badge text-bg-light">${(l.duration||10)} menit</span>
        </li>`).join('')}
    </ol>
  `;

  const btnEnroll = el.querySelector('#btn-enroll');
  if (btnEnroll) btnEnroll.addEventListener('click', enroll);

  return el;
}
