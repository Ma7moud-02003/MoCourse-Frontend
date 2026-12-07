import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { errorMessage } from '../../core/error-message';
import {
  CommissionInvoice,
  CommissionService,
  TeacherCommission,
  commissionError,
} from '../../core/commission.service';
import { PageHero } from '../../shared/page-hero/page-hero';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';

// What the platform takes from his earnings: 10% of each month, his first month free.
// The page shows every month with its amount and due date, where to send the money, and
// whether adding courses and lessons is blocked right now. Nothing here moves money:
// he transfers it himself and the admin confirms it.
@Component({
  selector: 'app-teacher-commission',
  imports: [MiniArt, PageHero, AppHeader, AppFooter],
  templateUrl: './commission.html',
})
export class TeacherCommissionPage implements OnInit {
  private api = inject(CommissionService);

  data = signal<TeacherCommission | null>(null);
  loading = signal(true);
  note = signal('');
  done = signal('');
  // the month he is telling us he paid for right now
  confirming = signal<number | null>(null);
  payNote = signal('');
  sending = signal(false);

  ngOnInit() {
    this.load();
  }

  private load() {
    this.loading.set(true);
    this.api.mine().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.note.set(err.status === 403 ? 'الصفحة دي للمدرّسين بس.' : this.noteFor(err));
      },
    });
  }

  startConfirm(invoice: CommissionInvoice) {
    this.confirming.set(invoice.id);
    this.payNote.set('');
    this.note.set('');
    this.done.set('');
  }

  cancel() {
    this.confirming.set(null);
  }

  confirmPaid(invoice: CommissionInvoice) {
    const note = this.payNote().trim();
    this.sending.set(true);
    this.api.tellPaid(invoice.id, note || undefined).subscribe({
      next: (answer) => {
        this.sending.set(false);
        this.confirming.set(null);
        this.done.set(answer.message);
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.sending.set(false);
        this.note.set(this.noteFor(err));
      },
    });
  }

  // the server's own sentence when it has one (the block message, "already paid"), else the shared text
  private noteFor(err: HttpErrorResponse): string {
    if (err.status === 0 || err.status === 429 || err.status === 503) return errorMessage(err);
    return commissionError(err);
  }
}
