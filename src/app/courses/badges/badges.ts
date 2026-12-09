import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Badge, BadgesResult, BadgesService, TIER_LABEL } from '../../core/badges.service';
import { errorMessage } from '../../core/error-message';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { BadgeMedal } from '../../shared/badge-medal/badge-medal';
import { PageHero } from '../../shared/page-hero/page-hero';

// "شاراتي": what the student earned from his exam grades and his progress, and what is still ahead.
@Component({
  selector: 'app-badges',
  imports: [AppHeader, AppFooter, PageHero, BadgeMedal, RouterLink],
  templateUrl: './badges.html',
})
export class Badges implements OnInit {
  private service = inject(BadgesService);

  result = signal<BadgesResult | null>(null);
  loading = signal(true);
  error = signal('');
  readonly tierLabel = TIER_LABEL;

  earned = computed(() => (this.result()?.badges ?? []).filter((b) => b.earned));
  locked = computed(() => (this.result()?.badges ?? []).filter((b) => !b.earned));

  ngOnInit() {
    this.service.mine().subscribe({
      next: (r) => {
        this.result.set(r);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  // 2026-12-02T... -> "2 ديسمبر 2026"
  dateText(value: string | null): string {
    if (!value) return '';
    return new Date(value).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  percent(b: Badge): number {
    return b.progress ? Math.round((b.progress.current * 100) / b.progress.target) : 0;
  }
}
