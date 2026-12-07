import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import { AppNotification, NotificationService } from '../core/notification.service';
import { PageHero } from '../shared/page-hero/page-hero';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';

// "الإشعارات": what happened to the user's courses, requests and certificates.
@Component({
  selector: 'app-notifications',
  imports: [PageHero, AppHeader, AppFooter],
  templateUrl: './notifications.html',
})
export class Notifications implements OnInit {
  private service = inject(NotificationService);
  private auth = inject(AuthService);
  private router = inject(Router);

  items = signal<AppNotification[]>([]);
  loading = signal(true);
  loadingMore = signal(false);
  error = signal('');
  page = signal(1);
  hasMore = signal(false);
  unread = this.service.unread;

  // الكل or غير المقروء (the second one only filters what is already loaded)
  tab = signal<'all' | 'unread'>('all');
  shown = computed(() =>
    this.tab() === 'all' ? this.items() : this.items().filter((n) => !n.isRead),
  );

  // A small round icon for each kind of notification: its letter-like sign and its colors.
  icon(type: string): { sign: string; style: string } {
    const kinds: Record<string, { sign: string; style: string }> = {
      purchase: { sign: '✓', style: 'bg-mint-light text-mint' },
      enrollment: { sign: '✓', style: 'bg-mint-light text-mint' },
      certificate: { sign: '★', style: 'bg-[#fdebe4] text-[#a3402a]' },
      course: { sign: '◎', style: 'bg-art text-plum' },
      quiz: { sign: '✎', style: 'bg-[#fdebe4] text-[#a3402a]' },
      message: { sign: '✉', style: 'bg-mint-light text-mint' },
      announcement: { sign: '📣', style: 'bg-art text-plum' },
    };
    return kinds[type] ?? { sign: '!', style: 'bg-art text-plum' };
  }

  ngOnInit() {
    this.service.refreshUnread();
    this.load(1);
  }

  private load(page: number) {
    this.service.list(page).subscribe({
      next: (result) => {
        this.items.update((list) => (page === 1 ? result.items : [...list, ...result.items]));
        this.page.set(page);
        this.hasMore.set(page < (result.totalPages ?? 1));
        this.loading.set(false);
        this.loadingMore.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
        this.loadingMore.set(false);
      },
    });
  }

  more() {
    this.loadingMore.set(true);
    this.load(this.page() + 1);
  }

  // Where a notification leads. Null means it is only a message.
  private target(item: AppNotification): string[] | null {
    if (item.type === 'certificate' && item.resourceId)
      return ['/certificates', String(item.resourceId)];
    // The admin's answer to a teacher's complaint or suggestion.
    if (item.type === 'system' && item.resourceId && (this.auth.role() ?? '').toLowerCase() === 'instructor')
      return ['/teacher/feedback'];
    // A new message from a teacher or a student: it opens that conversation.
    if (item.type === 'message' && item.resourceId) return ['/messages', String(item.resourceId)];
    // The admin's answer to a student's complaint or suggestion.
    if (item.type === 'system' && item.resourceId && (this.auth.role() ?? '').toLowerCase() === 'student')
      return ['/feedback'];
    // A teacher's new complaint or suggestion, for the admin.
    if (item.type === 'system' && item.resourceId && (this.auth.role() ?? '').toLowerCase() === 'admin')
      return ['/admin/feedback'];
    // A teacher's "someone asked to join" notice is handled on his home page.
    if (item.type === 'purchase' && this.auth.role() !== 'student') return ['/teacher'];
    if (['purchase', 'enrollment', 'course'].includes(item.type) && item.resourceId) {
      return ['/courses', String(item.resourceId)];
    }
    return null;
  }

  open(item: AppNotification) {
    if (!item.isRead) {
      this.service.markRead(item.id).subscribe({
        next: () =>
          this.items.update((list) =>
            list.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
          ),
        error: () => undefined,
      });
    }
    const target = this.target(item);
    if (target) this.router.navigate(target);
  }

  readAll() {
    this.service.markAllRead().subscribe({
      next: () => this.items.update((list) => list.map((n) => ({ ...n, isRead: true }))),
      error: () => undefined,
    });
  }

  dateText(value: string): string {
    return new Date(value).toLocaleDateString('ar-EG-u-nu-latn', {
      day: 'numeric',
      month: 'long',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
}
