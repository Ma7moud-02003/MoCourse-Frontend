import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService, AdminStats } from '../core/admin.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { PageHero } from '../shared/page-hero/page-hero';
import { AdminTabs } from './admin-tabs';
import { adminError } from './admin-text';

// Where an admin lands after login: the numbers that matter today, and a way into every section.
@Component({
  selector: 'app-admin-home',
  imports: [AppHeader, AppFooter, AdminTabs, RouterLink, PageHero],
  templateUrl: './admin-home.html',
})
export class AdminHome implements OnInit {
  private admin = inject(AdminService);

  stats = signal<AdminStats | null>(null);
  loading = signal(true);
  note = signal('');

  ngOnInit() {
    this.admin.stats().subscribe({
      next: (s) => {
        this.stats.set(s);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.note.set(adminError(err));
      },
    });
  }
}
