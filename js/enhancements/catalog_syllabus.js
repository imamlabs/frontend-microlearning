// Modal Silabus (non-enroll)
import { getCurrentUser } from '../auth.js';
import { DB } from '../data.js';
(function init(){
  const html = `<div class="modal fade" id="syllabusModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-scrollable"><div class="modal-content">
      <div class="modal-header"><h5 class="modal-title">Silabus Kursus</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
      <div class="modal-body"><div id="syllabus-content"></div></div>
      <div class="modal-footer"><a id="syllabus-open" class="btn btn-primary">Buka Detail</a><button class="btn btn-secondary" data-bs-dismiss="modal">Tutup</button></div>
    </div></div></div>`;
  const wrap=document.createElement('div'); wrap.innerHTML=html; document.body.appendChild(wrap);
  const modalEl=document.getElementById('syllabusModal'); const modal=new bootstrap.Modal(modalEl);
  const bodyEl=document.getElementById('syllabus-content'); const openBtn=document.getElementById('syllabus-open');
  function showSyllabus(id){ const d=DB.get(); const c=d.courses.find(x=>String(x.id)===String(id)); if(!c) return;
    const lessons=(c.lessons&&c.lessons.length)? c.lessons.map((l,i)=>`<li class="list-group-item"><strong>Pertemuan ${i+1}:</strong> ${l.title||'Topik'}</li>`).join('')
      : Array.from({length:8}).map((_,i)=>`<li class="list-group-item"><strong>Modul ${i+1}:</strong> Topik dummy ${i+1}</li>`).join('');
    bodyEl.innerHTML=`<div class="mb-2"><span class="badge text-bg-info">${c.category||'Kategori'}</span><span class="badge text-bg-secondary">${c.level||'Level'}</span></div>
      <h3 class="h5">${c.title}</h3><p class="text-muted mb-2">${c.description||'Ringkasan singkat kursus.'}</p>
      <div class="card"><div class="card-header">Silabus</div><ul class="list-group list-group-flush">${lessons}</ul></div>`;
    openBtn.href=`#/course/${c.id}`; modal.show(); }
  document.addEventListener('click',(ev)=>{ const a=ev.target.closest('a[href^="#/course/"]'); if(!a) return;
    const id=a.getAttribute('href').split('/').pop(); const user=getCurrentUser(); const d=DB.get();
    const enrolled=user && d.enrollments.some(e=>e.userId===user.id && String(e.courseId)===String(id));
    if(!enrolled){ ev.preventDefault(); showSyllabus(id);} }, true);
})();