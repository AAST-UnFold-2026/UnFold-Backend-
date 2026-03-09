const RANK_TIERS = [
  { name: 'Newcomer', tasksRequired: 0, tier: 0 },
  { name: 'Explorer', tasksRequired: 5, tier: 1 },
  { name: 'Evaluation', tasksRequired: 10, tier: 2 },
  { name: 'Builder', tasksRequired: 20, tier: 3 },
  { name: 'Specialist', tasksRequired: 35, tier: 4 },
  { name: 'Expert', tasksRequired: 50, tier: 5 },
  { name: 'Master', tasksRequired: 75, tier: 6 },
  { name: 'Legend', tasksRequired: 100, tier: 7 },
];

function computeRank(completedTasks) {
  let current = RANK_TIERS[0];
  let next = RANK_TIERS[1] || null;
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (completedTasks >= RANK_TIERS[i].tasksRequired) {
      current = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] || null;
      break;
    }
  }
  let progress = 0;
  if (next) {
    const rangeStart = current.tasksRequired;
    const rangeEnd = next.tasksRequired;
    progress = Math.round(((completedTasks - rangeStart) / (rangeEnd - rangeStart)) * 100);
  } else {
    progress = 100;
  }
  return { completedTasks, currentRank: current, nextRank: next, progress };
}

module.exports = { RANK_TIERS, computeRank };
