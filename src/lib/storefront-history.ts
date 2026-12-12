export interface DailyWebsiteHistory { date: string; visits: number; page_views: number }
// Historical aggregates and live sessions stay separate: the export includes a partial final day.
export function summarizeWebsiteHistory(rows: DailyWebsiteHistory[], startDay: string, endDay: string) {
  const selected = rows.filter(row => row.date >= startDay && row.date <= endDay);
  return { visits: selected.reduce((sum, row) => sum + row.visits, 0), pageViews: selected.reduce((sum, row) => sum + row.page_views, 0), days: selected.length };
}
