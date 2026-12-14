// The demo teacher account. It is his own content, left open on purpose so a
// teacher can walk around a real teacher account before he signs up.
// The demo link types it in, so a teacher only has to tap one button.
export const DEMO_EMAIL = 'teacher.demo0@test.com';
export const DEMO_PASSWORD = 'teacher2026';

// Two ways in: the /demo page (route data) and /login?demo=1 (the query).
// Anything else is a normal login, untouched.
export function isDemoEntry(demoQuery: string | null, routeData: Record<string, unknown> = {}) {
  if (routeData['demo'] === true) return true;
  return demoQuery === '1' || demoQuery === 'true';
}
