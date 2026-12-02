import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { errorMessage } from '../../core/error-message';
import { TeacherService, TodayTransfers } from '../../core/teacher.service';
import { PageHero } from '../../shared/page-hero/page-hero';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';

// Every transfer proof that arrived today, with the day's total at the top.
// He matches this list against his wallet statement: each row has the name, the amount,
// the reference number, the time, and the receipt picture. Anything the backend marked
// suspicious (like a price that changed after the request) gets a warning badge.
@Component({
  selector: 'app-today-transfers',
  imports: [MiniArt, PageHero, AppHeader, AppFooter],
  templateUrl: './today-transfers.html',
})
export class TodayTransfersPage implements OnInit {
  private teacher = inject(TeacherService);

  data = signal<TodayTransfers | null>(null);
  loading = signal(true);
  note = signal('');

  ngOnInit() {
    this.teacher.todayTransfers().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.note.set(err.status === 403 ? 'الصفحة دي للمدرّسين بس.' : errorMessage(err));
      },
    });
  }

  timeText(iso: string): string {
    return new Date(iso).toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
  }

  statusText(status: string): string {
    if (status === 'PAID') return 'مقبول';
    if (status === 'FAILED') return 'مرفوض';
    return 'مستني مراجعة';
  }

  methodText(method: string | null): string {
    if (method === 'instapay') return 'إنستاباي';
    if (method === 'vodafonCach') return 'فودافون كاش';
    if (method === 'orangeCash') return 'أورنج كاش';
    if (method === 'bankAccount') return 'تحويل بنكي';
    return 'مش محدد';
  }
}
