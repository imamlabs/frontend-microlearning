import { DB, updateDB } from './data.js';

export function ensureGamification() {
  updateDB(d => {
    d.gamification = d.gamification || { users: {} };
    d.users.forEach(u => {
      d.gamification.users[u.id] = d.gamification.users[u.id] || { points: 0, streak: 0, lastActive: null, badges: [] };
    });
  });
}

export function addPoints(userId, pts, badgeCheck=true) {
  updateDB(d => {
    const g = d.gamification.users[userId];
    g.points += pts;
    const today = new Date().toISOString().slice(0,10);
    if (g.lastActive) {
      const last = g.lastActive.slice(0,10);
      if (isNextDay(last, today)) g.streak += 1;
      else if (last !== today) g.streak = 1;
    } else {
      g.streak = 1;
    }
    g.lastActive = new Date().toISOString();
    if (badgeCheck) {
      if (g.streak >= 3 && !g.badges.includes('Streak 3')) g.badges.push('Streak 3');
      if (g.points >= 100 && !g.badges.includes('100 Points')) g.badges.push('100 Points');
    }
  });
}

export function awardBadge(userId, badge) {
  updateDB(d => {
    const g = d.gamification.users[userId];
    if (!g.badges.includes(badge)) g.badges.push(badge);
  });
}

export function getGamification(userId) {
  const d = DB.get();
  return d.gamification?.users?.[userId] || { points: 0, streak: 0, lastActive: null, badges: [] };
}

function isNextDay(a, b) {
  const da = new Date(a);
  const db = new Date(b);
  return (db - da) / (1000*60*60*24) === 1;
}
