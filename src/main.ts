// The starting point: Angular starts the root component (App) with our settings.
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  // the page loaded fine, so a later stale-file problem may reload once again
  .then(() => setTimeout(() => sessionStorage.removeItem('mocourse_chunk_reload'), 10000))
  .catch((err) => console.error(err));
