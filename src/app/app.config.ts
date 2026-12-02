import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling, withNavigationErrorHandler } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';

// After a new deploy, a tab that was opened earlier still asks for page files (chunks) that are gone, and the
// host answers with the home page instead (so the browser says "Failed to fetch dynamically imported module").
// Reload once to pick up the new version. The flag stops a reload loop if the page is really broken.
const RELOAD_FLAG = 'mocourse_chunk_reload';
export function reloadOnceOnStaleChunk(error: unknown): boolean {
  const text = String((error as { message?: string })?.message ?? error);
  const stale = /dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError/i.test(text);
  if (!stale) return false;
  if (sessionStorage.getItem(RELOAD_FLAG)) return false;
  sessionStorage.setItem(RELOAD_FLAG, '1');
  location.reload();
  return true;
}

// App-wide settings: the router, and the HTTP client with our interceptor.
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Every new page starts at the top. Without this the browser keeps the old scroll
    // position, so opening a page from a long list lands you in the middle of it.
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
      withNavigationErrorHandler((nav) => {
        if (!reloadOnceOnStaleChunk(nav.error)) throw nav.error;
      }),
    ),
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
