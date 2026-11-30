import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastStack } from './layout/toast-stack/toast-stack';

// The root component. It only holds <router-outlet>:
// the router puts the page of the current URL (login, register...) in that spot.
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastStack],
  template: '<app-toast-stack /><router-outlet />',
})
export class App {}
