import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialog } from './layout/confirm-dialog/confirm-dialog';
import { ToastStack } from './layout/toast-stack/toast-stack';

// The root component. It only holds <router-outlet>:
// the router puts the page of the current URL (login, register...) in that spot.
// The toast and the confirm dialog sit here too, so every page has them.
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastStack, ConfirmDialog],
  template: '<app-toast-stack /><app-confirm-dialog /><router-outlet />',
})
export class App {}
