
// Seed extra courses up to 30 with dummy details & syllabus.
import { DB, updateDB } from '../data.js';
(function seed30(){
  const d = DB.get();
  if ((d.courses||[]).length >= 30) return;
  const cats = ['Programming','Frontend','Backend','Data','Design','DevOps','Productivity'];
  const levels = ['Pemula','Menengah','Lanjut'];
  const thumbs = [
    'https://images.unsplash.com/photo-1555949963-aa79dcee981d?w=1200&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1518779578993-ec3579fee39f?w=1200&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1517433456452-f9633a875f6f?w=1200&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=1200&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1200&q=80&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1542831371-29b0f74f9713?w=1200&q=80&auto=format&fit=crop'
  ];
  let nextId = (d.courses?.length || 0) + 1;
  function genCourse(i){
    const id = 'c'+(nextId++);
    const cat = cats[i % cats.length];
    const level = levels[i % levels.length];
    const title = ['Fundamental','Praktik','Kuasai','Roadmap','Tips & Trik','Dasar','Lanjutan','Project'][i%8] + ' ' + cat + ' ' + (i+1);
    const lessons = Array.from({length:10}, (_,k)=>({
      id:'l'+id+'_'+(k+1),
      title:`Modul ${k+1}: Topik ${cat} ${k+1}`,
      duration: 8 + (k%4)*2,
      type:'text',
      content:`<p>Konten modul ${k+1} untuk ${cat}. Pembahasan ringkas + contoh.</p>`
    }));
    const questions = [
      { id: 'q'+id+'_1', type:'mcq', question:`Apa manfaat utama belajar ${cat}?`, options:['Tidak ada','Meningkatkan skill','Memperlambat pekerjaan','Menghapus data'], answer:1, explanation:'Tujuan belajar adalah meningkatkan kemampuan.'},
      { id: 'q'+id+'_2', type:'tf', question:`${cat} hanya bisa dipelajari oleh expert.`, answer:false, explanation:'Semua level bisa belajar.'},
      { id: 'q'+id+'_3', type:'short', question:`Sebutkan satu alat populer di bidang ${cat}.`, answer:'bebas', explanation:'Jawaban variatif.'}
    ];
    return {
      id,
      title,
      category: cat,
      level,
      durationMinutes: 80 + (i%5)*10,
      cover: thumbs[i % thumbs.length],
      description: `Kursus ${cat} fokus praktik. Cocok untuk ${level}. 10 modul + kuis.`,
      lessons,
      quiz: { id:'q'+id, passScore:70, randomize:true, questions },
      comments: [],
      createdAt: Date.now() - i*86400000,
      rating: 4.6 - (i%3)*0.1,
      ratingsCount: 120 + i*7
    };
  }
  const need = 30 - (d.courses?.length||0);
  const toAdd = Array.from({length: need}, (_,i)=>genCourse(i));
  updateDB(dd => dd.courses.push(...toAdd));
})();
