// Catalog UI/UX Enhancement — HOTFIX: no duplicate filters + stable grid
import { DB } from '../data.js';

const LS_KEY = 'catalogFiltersV2';

function getFilters(){
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || { q:'', cat:'', lvl:'', sort:'popular', page:1 }; }
  catch { return { q:'', cat:'', lvl:'', sort:'popular', page:1 }; }
}
function saveFilters(f){ localStorage.setItem(LS_KEY, JSON.stringify(f)); }

function ensureBar(container){
  // Prefer existing bar from view: look for ids used di view asli
  let bar =
    container.closest('main, .container, #app, body')?.querySelector('#filters') ||
    container.previousElementSibling;
  // If prev sibling bukan bar, cari yang mengandung kontrol filter
  if (bar && !bar.querySelector('#search, #filter-cat, #filter-level, #q, #cat, #lvl')) bar = null;
  if (!bar) {
    // Cari global sticky filters yang sudah ada
    bar = document.querySelector('.sticky-filters');
    if (bar && !bar.querySelector('#search, #filter-cat, #filter-level, #q, #cat, #lvl')) bar = null;
  }
  if (!bar) {
    // Build our own
    bar = document.createElement('div');
    bar.className = 'sticky-filters mb-3';
    bar.innerHTML = `
      <div class="row g-2 align-items-center">
        <div class="col"><input class="form-control" placeholder="Cari kursus..." id="q"></div>
        <div class="col-auto"><select id="cat" class="form-select"><option value="">Semua Kategori</option></select></div>
        <div class="col-auto"><select id="lvl" class="form-select"><option value="">Semua Level</option><option>Pemula</option><option>Menengah</option><option>Lanjut</option></select></div>
        <div class="col-auto"><select id="sort" class="form-select"><option value="popular">Populer</option><option value="new">Terbaru</option><option value="rating">Rating</option></select></div>
      </div>`;
    container.parentNode.insertBefore(bar, container);
  } else {
    // pakai bar existing → pastikan sticky dan hapus bar lain yang ganda
    bar.classList.add('sticky-filters');
    document.querySelectorAll('.sticky-filters').forEach(el => { if (el !== bar) el.remove(); });
  }
  return bar;
}

function buildCard(c){
  const lessons = (c.lessons && c.lessons.length) || 0;
  const duration = c.duration || (c.durationMinutes ? `${c.durationMinutes} menit` : `${Math.max(1, lessons*10)}m`);
  const rating = c.rating || 4.6;
  const ratingsCount = c.ratingsCount || Math.floor(Math.random()*900)+100;
  const placeholder = 'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#eaeef2"/><stop offset="1" stop-color="#dde3ea"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#8a94a6" font-family="Arial" font-size="36">Thumbnail</text></svg>`);
  const cat = c.category || 'Umum';
  const level = c.level || 'Level';
  const title = c.title || 'Kursus';

  return `
  <article class="course-card">
    <div class="course-thumb">
      <img alt="${title}" loading="lazy" src="${c.cover || c.thumb || placeholder}" onerror="this.src='${placeholder}'">
      ${c.isNew ? '<span class="badge badge-soft position-absolute m-2">Baru</span>' : ''}
    </div>
    <div class="course-body">
      <h3 class="course-title" title="${title}">${title}</h3>
      <div class="course-meta"><span class="tag">${cat}</span><span class="tag">${level}</span><span>${lessons} pelajaran • ${duration}</span></div>
      <p class="course-desc">${c.description || 'Ringkasan singkat kursus.'}</p>
    </div>
    <div class="course-footer">
      <div class="d-flex gap-2">
        <a href="#/course/${c.id}" class="btn btn-sm btn-primary">Lihat</a>
        <button class="btn btn-sm btn-outline-secondary readmore" data-id="${c.id}">Lihat selengkapnya</button>
      </div>
      <div class="small text-muted">★ ${rating} (${ratingsCount.toLocaleString('id-ID')})</div>
    </div>
  </article>`;
}

function applyFilters(data, f){
  let arr = data.slice();
  if (f.q) { const q = f.q.toLowerCase(); arr = arr.filter(c => (c.title||'').toLowerCase().includes(q) || (c.description||'').toLowerCase().includes(q)); }
  if (f.cat) arr = arr.filter(c => (c.category||'') === f.cat);
  if (f.lvl) arr = arr.filter(c => (c.level||'') === f.lvl);
  switch (f.sort) { case 'new': arr.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)); break; case 'rating': arr.sort((a,b)=>(b.rating||0)-(a.rating||0)); break; default: arr.sort((a,b)=>(b.ratingsCount||0)-(a.ratingsCount||0)); }
  return arr;
}

function mount(container){
  const d = DB.get(); const courses = d.courses || [];
  const f = getFilters();

  // Use / create the filter bar
  const bar = ensureBar(container);

  // Map controls (support id dari view lama atau bawaan modul)
  const elQ   = bar.querySelector('#search, #q');
  const elCat = bar.querySelector('#filter-cat, #cat');
  const elLvl = bar.querySelector('#filter-level, #lvl');
  const elSort= bar.querySelector('#sort');

  // Isi kategori kalau kosong
  if (elCat && elCat.options.length <= 1) {
    const cats = [...new Set(courses.map(c=>c.category).filter(Boolean))].sort();
    elCat.innerHTML = '<option value="">Semua Kategori</option>' + cats.map(x=>`<option ${x===f.cat?'selected':''}>${x}</option>`).join('');
  }

  // Restore filter values
  if (elQ)   elQ.value   = f.q   || '';
  if (elCat) elCat.value = f.cat || '';
  if (elLvl) elLvl.value = f.lvl || '';
  if (elSort) elSort.value = f.sort || 'popular';

  // Filter + paginate
  const filtered = applyFilters(courses, f);
  const perPage = 24;
  const end = Math.min(filtered.length, f.page * perPage);
  const toShow = filtered.slice(0, end);

  // Render grid — replace class sepenuhnya biar gak bentrok bootstrap .row
  container.className = 'catalog-grid';
  container.innerHTML = toShow.map(buildCard).join('');

  // Read more
  container.addEventListener('click', (e)=>{
    const btn = e.target.closest('.readmore'); if (!btn) return;
    const card = btn.closest('.course-card'); const p = card.querySelector('.course-desc');
    const expanded = p.getAttribute('data-expanded') === '1';
    if (expanded) { p.style.webkitLineClamp = '3'; p.style.overflow='hidden'; p.setAttribute('data-expanded','0'); btn.textContent='Lihat selengkapnya'; }
    else { p.style.webkitLineClamp = 'unset'; p.style.overflow='visible'; p.setAttribute('data-expanded','1'); btn.textContent='Ringkas'; }
  }, { once:true, passive:true });

  // Load more / infinite
  let loadWrap = container.nextElementSibling;
  if (!loadWrap || !loadWrap.classList.contains('catalog-load')) {
    loadWrap = document.createElement('div'); loadWrap.className = 'catalog-load d-grid mt-3'; container.after(loadWrap);
  }
  if (end < filtered.length) {
    loadWrap.innerHTML = '<button class="btn btn-outline-primary" id="loadMore">Muat lagi</button>';
    loadWrap.querySelector('#loadMore').onclick = () => { f.page++; saveFilters(f); mount(container); };
    if ('IntersectionObserver' in window) {
      const sentinel = document.createElement('div'); sentinel.id='sentinel'; loadWrap.appendChild(sentinel);
      const io = new IntersectionObserver((entries)=>{ if (entries[0].isIntersecting) { io.disconnect(); f.page++; saveFilters(f); mount(container); } });
      io.observe(sentinel);
    }
  } else {
    loadWrap.innerHTML = '';
  }

  // Bind filter events (pakai yang tersedia saja)
  const onChange = () => {
    const nf = {
      q:   elQ   ? elQ.value.trim()   : '',
      cat: elCat ? elCat.value        : '',
      lvl: elLvl ? elLvl.value        : '',
      sort: elSort ? elSort.value     : 'popular',
      page: 1
    };
    saveFilters(nf);
    mount(container);
  };
  if (elQ)   elQ.oninput  = onChange;
  if (elCat) elCat.onchange= onChange;
  if (elLvl) elLvl.onchange= onChange;
  if (elSort) elSort.onchange= onChange;
}

function init(){
  const el = document.querySelector('#catalog') || document.querySelector('[data-catalog]') || document.querySelector('#list');
  if (el) mount(el);
}
document.addEventListener('DOMContentLoaded', init);
window.addEventListener('hashchange', init);

// Detail modal untuk 'Lihat selengkapnya' (kartu tetap stabil)
(function ensureDetailModal(){
  if (document.getElementById('courseDetailModal')) return;
  const html = `<div class="modal fade" id="courseDetailModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-scrollable"><div class="modal-content">
      <div class="modal-header"><h5 class="modal-title" id="cd-title">Detail Kursus</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
      <div class="modal-body">
        <img id="cd-cover" src="" alt="" class="img-fluid rounded mb-3">
        <div class="text-muted small mb-1" id="cd-meta"></div>
        <p id="cd-desc"></p>
        <h6>Silabus (ringkas)</h6>
        <ul class="list-group list-group-flush" id="cd-syllabus"></ul>
      </div>
      <div class="modal-footer">
        <a id="cd-open" class="btn btn-primary">Buka Halaman Kursus</a>
        <button class="btn btn-secondary" data-bs-dismiss="modal">Tutup</button>
      </div>
    </div></div></div>`;
  const wrap = document.createElement('div'); wrap.innerHTML = html; document.body.appendChild(wrap);
})();
document.addEventListener('click', (ev)=>{
  const btn = ev.target.closest('.readmore'); if (!btn) return;
  ev.preventDefault();
  const card = btn.closest('.course-card');
  const title = card.querySelector('.course-title')?.textContent || 'Detail Kursus';
  const cover = card.querySelector('.course-thumb img')?.getAttribute('src') || '';
  const meta = card.querySelector('.course-meta')?.textContent || '';
  const desc = card.querySelector('.course-desc')?.textContent || '';
  const link = card.querySelector('a[href^="#/course/"]')?.getAttribute('href') || '#';
  document.getElementById('cd-title').textContent = title;
  document.getElementById('cd-cover').src = cover;
  document.getElementById('cd-meta').textContent = meta;
  document.getElementById('cd-desc').textContent = desc;
  document.getElementById('cd-open').setAttribute('href', link);
  try { const id = link.split('/').pop(); const d = DB.get(); const c = d.courses.find(x=> String(x.id)===String(id));
    const ul = document.getElementById('cd-syllabus'); ul.innerHTML='';
    (c?.lessons||[]).slice(0,8).forEach((l,i)=>{ const li=document.createElement('li'); li.className='list-group-item'; li.innerHTML=`<strong>Modul ${i+1}:</strong> ${l.title}`; ul.appendChild(li); });
  } catch {}
  const modal = new bootstrap.Modal(document.getElementById('courseDetailModal')); modal.show();
}, true);
