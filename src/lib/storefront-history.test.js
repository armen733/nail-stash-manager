import { test, expect } from 'bun:test';
import { summarizeWebsiteHistory } from './storefront-history';
test('historical totals include only dates selected and preserve real counts', () => {
  expect(summarizeWebsiteHistory([{date:'2026-10-13',visits:14,page_views:31},{date:'2026-10-14',visits:21,page_views:32},{date:'2026-12-12',visits:10,page_views:28}], '2026-10-14', '2026-12-12')).toEqual({visits:31,pageViews:60,days:2});
});
test('empty history is not fabricated from live sessions', () => {
  expect(summarizeWebsiteHistory([], '2026-10-14','2026-12-12')).toEqual({visits:0,pageViews:0,days:0});
});
