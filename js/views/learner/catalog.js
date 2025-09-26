import { DB, updateDB } from '../../data.js';
import { getCurrentUser } from '../../auth.js';
import { routeTo } from '../../router.js';

export function CatalogView() {
  const state = { q:'', cat:'', lvl:'', page:1, perPage:6 };

  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 sticky-filters" id="filters">
      <div class="input-group" style="max-width:340px;">
        <span class="input-group-text"><i class="bi bi-search"></i></span>
        <input id="search" class="form-control" placeholder="Cari topik...">
      </div>
      <div class="d-flex gap-2">
        <select id="filter-cat" class="form-select"><option value="">Semua Kategori</option></select>
        <select id="filter-level" class="form-select">
          <option value="">Semua Level</option><option value="Pemula">Pemula</option><option value="Menengah">Menengah</option><option value="Lanjut">Lanjut</option>
        </select>
      </div>
    </div>
    <div id="list" class="catalog-grid"></div>
    <nav class="d-flex justify-content-center mt-3" aria-label="Pagination katalog">
      <ul class="pagination pagination-sm mb-0" id="pager"></ul>
    </nav>

    <!-- Modal detail/silabus -->
    <div class="modal fade" id="courseDetailModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-scrollable"><div class="modal-content">
        <div class="modal-header"><h5 class="modal-title" id="cd-title">Detail Kursus</h5>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
        <div class="modal-body">
          <img id="cd-cover" class="img-fluid rounded mb-3" alt="">
          <div class="text-muted small mb-1" id="cd-meta"></div>
          <p id="cd-desc"></p>
          <h6>Silabus (ringkas)</h6>
          <ul class="list-group list-group-flush" id="cd-syllabus"></ul>
        </div>
        <div class="modal-footer">
          <button id="cd-enroll" class="btn btn-success">Enroll</button>
          <a id="cd-open" class="btn btn-primary">Lihat Detail</a>
          <button class="btn btn-secondary" data-bs-dismiss="modal">Tutup</button>
        </div>
      </div></div>
    </div>
  `;

  const listEl = wrap.querySelector('#list');
  const pagerEl = wrap.querySelector('#pager');
  const inputQ = wrap.querySelector('#search');
  const selCat = wrap.querySelector('#filter-cat');
  const selLvl = wrap.querySelector('#filter-level');
  const modalEl = wrap.querySelector('#courseDetailModal');
  const modal = () => new bootstrap.Modal(modalEl);

  function notify(msg, type='success') {
    if (typeof Swal !== 'undefined') {
      if (type === 'success') {
        Swal.fire({toast:true, position:'top-end', icon:'success', html: msg, showConfirmButton:false, timer:1800, timerProgressBar:true});
      } else if (type === 'info') {
        Swal.fire({icon:'info', html: msg});
      } else if (type === 'error') {
        Swal.fire({icon:'error', html: msg});
      } else {
        Swal.fire({html: msg});
      }
      return;
    }
    const area = document.getElementById('alert-area') || wrap;
    const el = document.createElement('div');
    el.className = `alert alert-${type} alert-dismissible fade show`;
    el.setAttribute('role','alert');
    el.innerHTML = `${type==='success' ? '<i class="bi bi-check-circle me-1"></i>' : ''}${msg}<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>`;
    area.prepend(el);
    setTimeout(()=>{ try { bootstrap.Alert.getOrCreateInstance(el).close(); } catch(e){} }, 2200);
  }

  async function swalConfirmEnroll(titleHtml){
    if (typeof Swal === 'undefined') return { isConfirmed: confirm('Enroll?') };
    return await Swal.fire({
      title: 'Konfirmasi Enroll',
      html: `Enroll kursus <strong>${titleHtml||''}</strong>?`,
      icon: 'question', showCancelButton: true,
      confirmButtonText: 'Ya, Enroll', cancelButtonText: 'Batal', reverseButtons: true
    });
  }

  const cats = [...new Set((DB.get().courses||[]).map(c=>c.category).filter(Boolean))].sort();
  selCat.innerHTML = '<option value="">Semua Kategori</option>' + cats.map(x=>`<option>${x}</option>`).join('');

  function getEnrollSet(){
    const user = getCurrentUser();
    const d = DB.get();
    const set = new Set();
    if (user) (d.enrollments||[]).forEach(e => { if (String(e.userId)===String(user.id)) set.add(String(e.courseId)); });
    return set;
  }

  function filterData(){
    const d = DB.get(); let arr = (d.courses||[]).slice();
    if (state.q) { const q=state.q.toLowerCase(); arr = arr.filter(c => (c.title||'').toLowerCase().includes(q) || (c.description||'').toLowerCase().includes(q)); }
    if (state.cat) arr = arr.filter(c => (c.category||'')===state.cat);
    if (state.lvl) arr = arr.filter(c => (c.level||'')===state.lvl);
    arr.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
    return arr;
  }

  function buildCard(c, isEnrolled){
    const lessons=(c.lessons&&c.lessons.length)||0;
    const duration=c.durationMinutes?`${c.durationMinutes} menit`:`${Math.max(1,lessons*10)}m`;
    const rating=c.rating||4.6; const ratingsCount=c.ratingsCount||100;
    const ph = 'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#eaeef2"/><stop offset="1" stop-color="#dde3ea"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#8a94a6" font-family="Arial" font-size="36">Thumbnail</text></svg>`);
    const cover=c.cover||c.thumb||ph;
    const enrollBtn = isEnrolled
      ? `<a href="#/course/${c.id}" class="btn btn-sm btn-success">Lanjutkan Belajar</a>`
      : `<button class="btn btn-sm btn-success enroll" data-id="${c.id}">Enroll</button>`;
    return `<article class="course-card">
      <div class="course-thumb"><img src="${cover}" alt="${c.title||'Kursus'}" loading="lazy" onerror="this.src='${ph}'"></div>
      <div class="course-body">
        <h3 class="course-title" title="${c.title}">${c.title}</h3>
        <div class="course-meta"><span class="tag">${c.category||'Umum'}</span><span class="tag">${c.level||'Level'}</span><span>${lessons} pelajaran • ${duration}</span></div>
        <p class="course-desc">${c.description||'Ringkasan singkat kursus.'}</p>
      </div>
      <div class="course-footer">
        <div class="d-flex gap-2">
          <a href="#/course/${c.id}" class="btn btn-sm btn-outline-primary lihat" data-id="${c.id}">Lihat</a>
          ${enrollBtn}
        </div>
        <div class="small text-muted">★ ${rating} (${ratingsCount.toLocaleString('id-ID')})</div>
      </div>
    </article>`;
  }

  function render(){
    const all = filterData();
    const enrolled = getEnrollSet();
    const totalPages = Math.max(1, Math.ceil(all.length / state.perPage));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page-1)*state.perPage;
    const items = all.slice(start, start+state.perPage);
    listEl.innerHTML = items.map(c => buildCard(c, enrolled.has(String(c.id)))).join('');
    // pagination
    let html=''; const disPrev = state.page===1?' disabled':''; const disNext = state.page===totalPages?' disabled':'';
    html += `<li class="page-item${disPrev}"><a class="page-link" href="#" data-page="${state.page-1}">Prev</a></li>`;
    const spread=3, sp=Math.max(1,state.page-spread), ep=Math.min(totalPages,state.page+spread);
    for(let p=sp;p<=ep;p++){ html+=`<li class="page-item ${p===state.page?'active':''}"><a class="page-link" href="#" data-page="${p}">${p}</a></li>`; }
    html += `<li class="page-item${disNext}"><a class="page-link" href="#" data-page="${state.page+1}">Next</a></li>`;
    pagerEl.innerHTML = html;
  }

  async function enroll(courseId){
    const user = getCurrentUser();
    if (!user) { if (typeof Swal!=='undefined'){ Swal.fire({icon:'info', title:'Butuh Login', text:'Silakan login untuk enroll.'}); } else { alert('Silakan login untuk enroll.'); } return; }
    const d = DB.get();
    try { document.querySelectorAll('.modal.show').forEach(m => bootstrap.Modal.getOrCreateInstance(m).hide()); } catch(e){}
    const course = (d.courses||[]).find(x=> String(x.id)===String(courseId));
    const res = await swalConfirmEnroll(course?.title||'Kursus');
    if (!res || !res.isConfirmed) return;
    const exists = (d.enrollments||[]).some(e=> String(e.userId)===String(user.id) && String(e.courseId)===String(courseId));
    if (!exists) {
      updateDB(dd => {
        dd.enrollments = dd.enrollments || [];
        dd.enrollments.push({ id: 'enr_'+Date.now(), userId: user.id, courseId, progress: 0, points: 0, createdAt: Date.now() });
      });
      notify(`Kursus <strong>${course?.title||''}</strong> berhasil di-enroll. Selamat belajar!`);
    } else {
      notify('Kamu sudah terdaftar di kursus ini.', 'info');
    }
    render();
  }

  // events
  inputQ.addEventListener('input', ()=>{ state.q=inputQ.value.trim(); state.page=1; render(); });
  selCat.addEventListener('change', ()=>{ state.cat=selCat.value; state.page=1; render(); });
  selLvl.addEventListener('change', ()=>{ state.lvl=selLvl.value; state.page=1; render(); });
  pagerEl.addEventListener('click', (e)=>{ const a=e.target.closest('a[data-page]'); if(!a) return; e.preventDefault();
    const p=parseInt(a.dataset.page,10); if(!isNaN(p)){ state.page=Math.max(1,p); render(); } });

  // Enroll click
  listEl.addEventListener('click', (ev)=>{
    const btn = ev.target.closest('.enroll');
    if (btn){ ev.preventDefault(); enroll(btn.dataset.id); }
  });

  // Lihat -> tampilkan modal silabus ringkas (selalu)
  listEl.addEventListener('click', (ev)=>{
    const a = ev.target.closest('a.lihat'); if (!a) return;
    ev.preventDefault();
    const id = a.getAttribute('data-id') || a.getAttribute('href').split('/').pop();
    const d = DB.get(); const c = d.courses.find(x=> String(x.id)===String(id));
    if (!c) return;
    modalEl.querySelector('#cd-title').textContent = c.title;
    modalEl.querySelector('#cd-cover').src = c.cover || '';
    modalEl.querySelector('#cd-meta').textContent = `${c.category||''} • ${c.level||''}`;
    modalEl.querySelector('#cd-desc').textContent = c.description || '';
    const ul = modalEl.querySelector('#cd-syllabus'); ul.innerHTML='';
    (c.lessons||[]).slice(0,8).forEach((l,i)=>{
      const li = document.createElement('li'); li.className='list-group-item';
      li.innerHTML = `<strong>Modul ${i+1}:</strong> ${l.title}`; ul.appendChild(li);
    });
    const openBtn = modalEl.querySelector('#cd-open');
    openBtn.setAttribute('href', `#/syllabus/${id}`);
    openBtn.onclick = (e) => { e.preventDefault(); const href = openBtn.getAttribute('href'); const m = modal(); m.hide(); setTimeout(()=>{ try{ routeTo(href.replace('#','')); }catch(e){ window.location.hash = href; } }, 120); };
    const user = getCurrentUser();
    const enrolled = user && (DB.get().enrollments||[]).some(e=> String(e.userId)===String(user.id) && String(e.courseId)===String(id));
    const enrollBtn = modalEl.querySelector('#cd-enroll');
    enrollBtn.style.display = enrolled ? 'none':'inline-block';
    enrollBtn.onclick = ()=> enroll(id);
    modal().show();
  }, true);

  render();
  return wrap;
}
