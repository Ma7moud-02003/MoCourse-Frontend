import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  DashboardService,
  TeacherLastInfo,
  TeacherNumbers,
} from '../../core/dashboard.service';
import { errorMessage } from '../../core/error-message';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PushService } from '../../core/push.service';
import { PageHero } from '../../shared/page-hero/page-hero';

// The teacher's dashboard: his numbers, plus what happened lately.
@Component({
  selector: 'app-teacher-dashboard',
  imports: [AppHeader, AppFooter, RouterLink, DecimalPipe, PageHero],
  templateUrl: './teacher-dashboard.html',
})
export class TeacherDashboard implements OnInit {
  private dashboard = inject(DashboardService);
  private push = inject(PushService);

  numbers = signal<TeacherNumbers | null>(null);
  last = signal<TeacherLastInfo | null>(null);
  loading = signal(true);
  error = signal('');

  ngOnInit() {
    // the first time he opens his dashboard: ask for the phone notifications once, and never again
    this.push.promptOnce();
    this.dashboard.teacherNumbers().subscribe({
      next: (n) => {
        this.numbers.set(n);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
    // The "lately" part is a bonus: if it fails, the numbers still show.
    this.dashboard.teacherLastInfo().subscribe({ next: (l) => this.last.set(l) });
  }
}
