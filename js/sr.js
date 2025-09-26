import { DB, updateDB } from './data.js';
import { getCurrentUser } from './auth.js';

// intervals in days
const INTERVALS = [1, 2, 5, 8, 13];

export function ensureSR() {
  updateDB(d => {
    d.enrollments.forEach(e => {
      e.sr = e.sr || { // per questionId
        items: {} // qid: { step: 0.., dueAt: ISO }
      };
    });
  });
}

// Initialize SR items for a course (from its quiz)
export function initSRForCourse(userId, courseId) {
  updateDB(d => {
    const course = d.courses.find(c => c.id === courseId);
    if (!course?.quiz?.questions?.length) return;
    const en = d.enrollments.find(e => e.userId === userId && e.courseId === courseId);
    if (!en) return;
    en.sr = en.sr || { items: {} };
    course.quiz.questions.forEach(q => {
      if (!en.sr.items[q.id]) {
        en.sr.items[q.id] = { step: 0, dueAt: new Date().toISOString() };
      }
    });
  });
}

export function getDueSRItems(userId, courseId) {
  const now = new Date();
  const d = DB.get();
  const en = d.enrollments.find(e => e.userId === userId && e.courseId === courseId);
  if (!en?.sr?.items) return [];
  return Object.entries(en.sr.items)
    .filter(([qid, it]) => new Date(it.dueAt) <= now)
    .map(([qid, it]) => ({ qid, ...it }));
}

export function markSR(userId, courseId, qid, ease) {
  updateDB(d => {
    const en = d.enrollments.find(e => e.userId === userId && e.courseId === courseId);
    if (!en?.sr?.items?.[qid]) return;
    const item = en.sr.items[qid];
    if (ease === 'hard') {
      item.step = Math.max(0, item.step - 1);
    } else {
      item.step = Math.min(INTERVALS.length - 1, item.step + (ease === 'easy' ? 2 : 1));
    }
    const days = INTERVALS[item.step] || 1;
    const next = new Date();
    next.setDate(next.getDate() + days);
    item.dueAt = next.toISOString();
  });
}

// Simple analytics: due today / total items
export function getSRAnalytics() {
  const d = DB.get();
  const today = new Date();
  let due = 0, total = 0;
  d.enrollments.forEach(e => {
    const items = Object.values(e.sr?.items || {});
    total += items.length;
    due += items.filter(it => new Date(it.dueAt) <= today).length;
  });
  return { due, total };
}
