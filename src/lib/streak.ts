/**
 * Calculates the current consecutive day check-in streak.
 * @param standups List of daily standup entries with check_in_time.
 */
export function calculateStreak(standups: { check_in_time: string }[]): number {
  if (!standups || standups.length === 0) return 0;
  
  // Extract and deduplicate date strings (YYYY-MM-DD)
  const dates = Array.from(new Set(
    standups.map(s => {
      // split at 'T' to get date part from ISO string
      return s.check_in_time.split('T')[0];
    })
  )).sort((a, b) => b.localeCompare(a)); // Sort descending (latest first)

  if (dates.length === 0) return 0;

  // Get local/UTC dates for today and yesterday
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  // If latest check-in is not today and not yesterday, streak is broken (0)
  if (dates[0] !== todayStr && dates[0] !== yesterdayStr) {
    return 0;
  }

  let streak = 0;
  const currentDate = new Date(dates[0]);

  for (let i = 0; i < dates.length; i++) {
    const dateStr = dates[i];
    const expectedDateStr = currentDate.toISOString().split('T')[0];

    if (dateStr === expectedDateStr) {
      streak++;
      // Move date back by 1 day
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}
