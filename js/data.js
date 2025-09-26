// Dummy data + 'DB' helpers using localStorage
export const DB = {
  key: 'lms_micro_db_v2',
  load() {
    const raw = localStorage.getItem(this.key) || localStorage.getItem('lms_micro_db_v1');
    return raw ? JSON.parse(raw) : null;
  },
  save(data) {
    localStorage.setItem(this.key, JSON.stringify(data));
  },
  get() {
    let d = this.load();
    if (!d) { d = seedIfNeeded(); }
    migrate(d);
    ensureLessonShapes(d);
    return d;
  }
};

export function seedIfNeeded() {
  if (!DB.load()) {
    const now = new Date().toISOString();
    const data = {
      users: [
        { id: 'u1', name: 'Admin', email: 'admin@example.com', role: 'admin', password: 'admin123' },
        { id: 'u2', name: 'Learner', email: 'learner@example.com', role: 'learner', password: 'learner123' },
        { id: 'u3', name: 'Aulia', email: 'aulia@example.com', role: 'learner', password: 'password' },
        { id: 'u4', name: 'Budi', email: 'budi@example.com', role: 'learner', password: 'password' }
      ],
      courses: [
        {
          id: 'c1',
          title: 'Dasar JavaScript Modern',
          category: 'Programming',
          level: 'Pemula',
          durationMinutes: 60,
          cover: 'https://images.unsplash.com/photo-1518779578993-ec3579fee39f?w=1200&q=80&auto=format&fit=crop',
          description: 'Belajar konsep dasar JavaScript modern (ES6+) dengan contoh singkat dan kuis.',
          lessons: [
            { id: 'l1', title: 'Variabel & Tipe Data', duration: 8, type: 'text', content: '<p>let/const, number, string, boolean, object, array.</p>' },
            { id: 'l2', title: 'Fungsi & Scope', duration: 10, type: 'text', content: '<p>Function declaration, expression, arrow function, lexical scope.</p>' },
            { id: 'l3', title: 'Array Method', duration: 12, type: 'text', content: '<p>map, filter, reduce beserta contoh.</p>' }
          ],
          quiz: {
            id: 'q1',
            passScore: 70,
            randomize: true,
            questions: [
              { id: 'q1_1', type: 'mcq', question: 'Kata kunci untuk deklarasi variabel yang tidak dapat di-reassign?', options: ['var','let','const','def'], answer: 2, explanation: 'const mencegah reassignment.' },
              { id: 'q1_2', type: 'tf', question: 'Arrow function selalu memiliki this sendiri.', answer: false, explanation: 'Arrow function tidak punya this sendiri; ia mengikat lexical this.' },
              { id: 'q1_3', type: 'short', question: 'Sebutkan 1 method array untuk transformasi elemen.', answerText: 'map', explanation: 'map menghasilkan array baru dengan transformasi.' }
            ]
          },
          comments: []
        },
        {
          id: 'c2',
          title: 'HTML & CSS untuk Pemula',
          category: 'Frontend',
          level: 'Pemula',
          durationMinutes: 45,
          cover: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80&auto=format&fit=crop',
          description: 'Memahami struktur HTML, styling dasar CSS, dan layout responsif.',
          lessons: [
            { id: 'l4', title: 'Struktur HTML', duration: 10, type: 'text', content: '<p>Elemen, tag, atribut, semantic HTML.</p>' },
            { id: 'l5', title: 'CSS Dasar', duration: 12, type: 'text', content: '<p>Selector, box model, typography.</p>' },
            { id: 'l6', title: 'Responsif', duration: 8, type: 'text', content: '<p>Viewport, media query, grid/flex.</p>' }
          ],
          quiz: {
            id: 'q2',
            passScore: 70,
            randomize: true,
            questions: [
              { id: 'q2_1', type: 'mcq', question: 'Elemen HTML untuk paragraf adalah?', options: ['<div>','<p>','<span>','<section>'], answer: 1, explanation: 'Paragraf menggunakan <p>.' },
              { id: 'q2_2', type: 'tf', question: 'CSS berarti Cascading Style Sheets.', answer: true, explanation: 'Betul.' }
            ]
          },
          comments: []
        },
        {
          id: 'c3',
          title: 'Git & Workflow Tim',
          category: 'Tooling',
          level: 'Menengah',
          durationMinutes: 50,
          cover: 'https://images.unsplash.com/photo-1526378722484-bd91ca387e72?w=1200&q=80&auto=format&fit=crop',
          description: 'Branching, PR, code review, rebase vs merge.',
          lessons: [
            { id: 'l7',  title: 'Dasar Git', duration: 10, type: 'text', content: '<p>init, add, commit, log.</p>' },
            { id: 'l8',  title: 'Branch & Merge', duration: 12, type: 'text', content: '<p>branching strategy, merge conflict basics.</p>' },
            { id: 'l9',  title: 'PR & Review', duration: 10, type: 'text', content: '<p>Pull Request, code review best practice.</p>' }
          ],
          quiz: {
            id: 'q3',
            passScore: 70,
            randomize: true,
            questions: [
              { id: 'q3_1', type: 'tf', question: 'Rebase menulis ulang riwayat commit.', answer: true, explanation: 'Rebase menata ulang commit di atas basis baru.' }
            ]
          },
          comments: []
        },
        {
          id: 'c4',
          title: 'Dasar SQL & Relasi',
          category: 'Database',
          level: 'Pemula',
          durationMinutes: 55,
          cover: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&q=80&auto=format&fit=crop',
          description: 'SELECT, JOIN, agregasi, normalisasi ringan.',
          lessons: [
            { id: 'l10', title: 'SELECT & WHERE', duration: 12, type: 'text', content: '<p>Query dasar pilih kolom dan filter.</p>' },
            { id: 'l11', title: 'JOIN', duration: 15, type: 'text', content: '<p>INNER/LEFT/RIGHT.</p>' }
          ],
          quiz: {
            id: 'q4',
            passScore: 70,
            randomize: true,
            questions: [
              { id: 'q4_1', type: 'short', question: 'Perintah SQL untuk menggabungkan tabel berdasarkan relasi?', answerText: 'join', explanation: 'JOIN menggabungkan baris dari dua tabel.' }
            ]
          },
          comments: []
        },
        {
          id: 'c5',
          title: 'UI/UX: Prinsip Dasar',
          category: 'Design',
          level: 'Pemula',
          durationMinutes: 40,
          cover: 'https://images.unsplash.com/photo-1552915172-9d5f2b4f4b05?w=1200&q=80&auto=format&fit=crop',
          description: 'Hirarki visual, konsistensi, affordance.',
          lessons: [
            { id: 'l12', title: 'Hirarki Visual', duration: 8, type: 'text', content: '<p>Kontras, ukuran, ruang.</p>' },
            { id: 'l13', title: 'Aksesibilitas', duration: 10, type: 'text', content: '<p>WCAG dasar.</p>' }
          ],
          quiz: { id: 'q5', passScore: 70, randomize: true, questions: [] },
          comments: []
        },
        {
          id: 'c6',
          title: 'Kartu & Flashcards',
          category: 'Micro-learning',
          level: 'Pemula',
          durationMinutes: 30,
          cover: 'https://images.unsplash.com/photo-1523246192409-420f5e68f9b9?w=1200&q=80&auto=format&fit=crop',
          description: 'Contoh pelajaran tipe "kartu" (flashcard).',
          lessons: [
            { id: 'l14', title: 'Flashcard 1', duration: 3, type: 'flashcard', front: 'HTTP', back: 'Protokol untuk komunikasi di web.' },
            { id: 'l15', title: 'Flashcard 2', duration: 3, type: 'flashcard', front: 'API', back: 'Interface untuk berinteraksi dengan aplikasi lain.' }
          ],
          quiz: { id: 'q6', passScore: 60, randomize: true, questions: [] },
          comments: []
        }
      ],
      enrollments: [
        { userId: 'u2', courseId: 'c1', progress: { l1: true }, score: 80, completedAt: null, certificateCode: null },
        { userId: 'u2', courseId: 'c2', progress: {}, score: null, completedAt: null, certificateCode: null },
        { userId: 'u3', courseId: 'c2', progress: { l4: true, l5: true }, score: 70, completedAt: new Date().toISOString(), certificateCode: 'CERT-C2-' + Math.random().toString(36).slice(2,8).toUpperCase() }
      ],
      gamification: { users: {} },
      createdAt: now,
      updatedAt: now
    };
    DB.save(data);
    return data;
  }
  return DB.load();
}

function migrate(d) {
  d.gamification = d.gamification || { users: {} };
  d.courses.forEach(c => { c.comments = c.comments || []; c.quiz = c.quiz || { id: 'q' + Math.random().toString(36).slice(2,8), passScore: 70, randomize: true, questions: [] };});
  d.enrollments = d.enrollments || [];
  // normalize progress to object (migrate from old schema number 0)
  d.enrollments.forEach(e => { if (!e.progress || typeof e.progress !== 'object' || Array.isArray(e.progress)) e.progress = {}; });
  // fill missing gamification entries
  d.users.forEach(u => {
    d.gamification.users[u.id] = d.gamification.users[u.id] || { points: 0, streak: 0, lastActive: null, badges: [] };
  });
}

export function updateDB(mutator) {
  const d = DB.get();
  mutator(d);
  d.updatedAt = new Date().toISOString();
  DB.save(d);
}

export function findUserByEmail(email) {
  const d = DB.get();
  return d.users.find(u => u.email.toLowerCase() === String(email).toLowerCase()) || null;
}

export function getCourses() { return DB.get().courses; }
export function getCourseById(id) { return DB.get().courses.find(c => c.id === id); }
export function addCourse(course) { updateDB(d => { d.courses.push(course); }); }
export function updateCourse(course) {
  updateDB(d => {
    const idx = d.courses.findIndex(c => c.id === course.id);
    if (idx >= 0) d.courses[idx] = course;
  });
}
export function deleteCourse(id) {
  updateDB(d => {
    d.courses = d.courses.filter(c => c.id !== id);
    d.enrollments = d.enrollments.filter(e => e.courseId !== id);
  });
}

// Enrollment & progress
export function getEnrollment(userId, courseId) {
  const d = DB.get();
  return d.enrollments.find(e => e.userId === userId && e.courseId === courseId) || null;
}
export function enroll(userId, courseId) {
  const exists = getEnrollment(userId, courseId);
  if (exists) return exists;
  const en = { userId, courseId, progress: {}, score: null, completedAt: null, certificateCode: null, sr: { items: {} } };
  updateDB(d => d.enrollments.push(en));
  return en;
}
export function completeLesson(userId, courseId, lessonId) {
  updateDB(d => {
    const en = d.enrollments.find(e => e.userId === userId && e.courseId === courseId);
    if (!en) return;
    if (!en.progress || typeof en.progress !== 'object' || Array.isArray(en.progress)) en.progress = {};
    en.progress[lessonId] = true;
  });
}
export function saveScore(userId, courseId, score) {
  updateDB(d => {
    const en = d.enrollments.find(e => e.userId === userId && e.courseId === courseId);
    if (!en) return;
    en.score = score;
    const course = d.courses.find(c => c.id === courseId);
    if (course && score >= (course.quiz?.passScore || 70)) {
      if (!en.completedAt) {
        en.completedAt = new Date().toISOString();
        en.certificateCode = 'CERT-' + courseId.toUpperCase() + '-' + Math.random().toString(36).slice(2,8).toUpperCase();
      }
    }
  });
}

// Comments (diskusi)
export function addComment(courseId, user, text) {
  updateDB(d => {
    const c = d.courses.find(x => x.id === courseId);
    if (!c) return;
    c.comments.push({ id: 'cm' + Math.random().toString(36).slice(2,8), userId: user.id, name: user.name, text, createdAt: new Date().toISOString() });
  });
}
export function deleteComment(courseId, commentId) {
  updateDB(d => {
    const c = d.courses.find(x => x.id === courseId);
    if (!c) return;
    c.comments = c.comments.filter(cm => cm.id !== commentId);
  });
}


/**
 * Ensure every course keeps 30 total courses and each course has at least 10 lessons
 * with consistent dummy content, duration, and type.
 */
export function ensureLessonShapes(d){
  try {
    if (!d || !Array.isArray(d.courses)) return;
    d.courses = d.courses.slice(0, 30); // keep max 30
    d.courses.forEach((c, ci) => {
      c.lessons = Array.isArray(c.lessons) ? c.lessons : [];
      // minimum 10 lessons
      const need = Math.max(0, 10 - c.lessons.length);
      for (let i = 0; i < need; i++) {
        const idx = c.lessons.length + 1;
        c.lessons.push({
          id: `l_auto_${idx}`,
          title: `Modul ${idx}: Topik ${c.category || 'Materi'} ${idx}`,
          duration: 8 + (idx % 5) * 2,
          type: 'text',
          content: `<p>Konten modul ${idx} untuk ${c.category || 'Materi'}. Ringkas + contoh.</p>`
        });
      }
      // ensure each lesson has content/duration/type
      c.lessons.forEach((l, li) => {
        if (!l.title) l.title = `Modul ${li+1}: Topik ${c.category || 'Materi'} ${li+1}`;
        if (!l.duration) l.duration = 8 + ((li+1) % 5) * 2;
        if (!l.type) l.type = 'text';
        if (!l.id) l.id = `l_${ci+1}_${li+1}`;
        if (!l.content) l.content = `<p>Konten modul ${li+1} untuk ${c.category || 'Materi'}. Ringkas + contoh.</p>`;
      });
    });
    DB.save(d);
  } catch(e) { /*noop*/ }
}
