import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import { AppNotification, NotificationService } from '../core/notification.service';
import { PushService } from '../core/push.service';
import { ToastService } from '../core/toast.service';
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
  // the phone-notification panel: permission, subscription, and turning it off again
  push = inject(PushService);
  private toast = inject(ToastService);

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
      purchase: { sign: '✓', style: 'bg-mint-light text-mint-ink' },
      enrollment: { sign: '✓', style: 'bg-mint-light text-mint-ink' },
      certificate: { sign: '★', style: 'bg-[#fdebe4] text-[#a3402a]' },
      course: { sign: '◎', style: 'bg-art text-plum' },
      quiz: { sign: '✎', style: 'bg-[#fdebe4] text-[#a3402a]' },
      message: { sign: '✉', style: 'bg-mint-light text-mint-ink' },
      announcement: { sign: '📣', style: 'bg-art text-plum' },
      homework: { sign: '✎', style: 'bg-[#fdebe4] text-[#a3402a]' },
      commission: { sign: '٪', style: 'bg-art text-plum' },
      book: { sign: '📖', style: 'bg-art text-plum' },
    };
    return kinds[type] ?? { sign: '!', style: 'bg-art text-plum' };
  }

  ngOnInit() {
    this.service.refreshUnread();
    this.load(1);
    // works out whether this device can get notifications, and whether it already does
    this.push.init();
  }

  async enablePush() {
    const result = await this.push.enable();
    if (result === 'ok') this.toast.success('الإشعارات اتفعّلت على الجهاز ده');
    else if (result === 'denied') this.toast.error('المتصفح رفض الإشعارات. افتح إعدادات الموقع واسمح بيها.');
    else if (result === 'server-off') this.toast.error('الإشعارات مش متاحة دلوقتي.');
    else this.toast.error('مقدرناش نفعّل الإشعارات. جرّب تاني.');
  }

  async disablePush() {
    const result = await this.push.disable();
    if (result === 'ok') this.toast.success('الإشعارات اتقفلت على الجهاز ده');
    else this.toast.error('مقدرناش نقفل الإشعارات. جرّب تاني.');
  }

  async testPush() {
    const result = await this.push.test();
    if (result === 'ok') this.toast.success('بعتنالك إشعار. لو مش شايفه، شوف إعدادات إشعارات المتصفح.');
    else this.toast.error('الإشعار مجاش. اقفل الإشعارات وفعّلها تاني.');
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
    // the platform's monthly dues: the page that shows the month, the amount and how to pay
    if (item.type === 'commission') return ['/teacher/commission'];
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
    // A book sale: the student opens the book, the teacher opens the page that answers it.
    if (item.type === 'book') {
      if ((this.auth.role() ?? '').toLowerCase() === 'instructor') return ['/teacher/books'];
      if (item.resourceId) return ['/books', String(item.resourceId)];
      return null;
    }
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
