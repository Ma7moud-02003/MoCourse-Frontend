import { NgClass } from '@angular/common';
import { Component, input } from '@angular/core';

// The frame shared by the auth pages. The form itself is passed in from outside and shows
// where <ng-content /> is. All the styling is Tailwind classes in the html file, there is no
// separate css file.
@Component({
  selector: 'app-auth-shell',
  imports: [NgClass],
  templateUrl: './auth-shell.html',
})
export class AuthShell {
  // These values come from the page that uses the shell (see login.html)
  image = input.required<string>();
  headline = input.required<string>();
  caption = input.required<string>();

  // 'card' is the sign-in page: no picture on a phone, the picture kept small in the panel on a
  // big screen. 'classic' is what every other auth page keeps: picture on one side, form on the
  // other. The default is 'classic', so a page that says nothing looks exactly as it did before.
  variant = input<'classic' | 'card'>('classic');
}
