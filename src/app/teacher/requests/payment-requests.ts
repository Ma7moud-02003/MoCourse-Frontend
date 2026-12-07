import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { errorMessage } from '../../core/error-message';
import { JoinRequest, PurchaseStatus, TeacherService } from '../../core/teacher.service';
import { PageHero } from '../../shared/page-hero/page-hero';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';

// One tab of the page: a title and the status it asks the backend for.
interface Tab {
  label: string;
  status: PurchaseStatus;
}

// All the join requests on his courses, one tab per status.
// The waiting tab holds the two decisions (accept, refuse). The accepted tab holds one more: a request
// he already accepted can be taken back, which closes the student's access and says why.
@Component({
  selector: 'app-payment-requests',
  imports: [MiniArt, PageHero, AppHeader, AppFooter],
  templateUrl: './payment-requests.html',
})
export class PaymentRequests implements OnInit {
  private teacher = inject(TeacherService);

  tabs: Tab[] = [
    { label: 'مستنية موافقتك', status: 'WAITING_APPROVAL' },
    { label: 'مقبولة', status: 'PAID' },
    { label: 'مرفوضة', status: 'FAILED' },
  ];
  current = signal<PurchaseStatus>('WAITING_APPROVAL');

  requests = signal<JoinRequest[]>([]);
  loading = signal(true);
  note = signal('');

  // the requests where he ticked "I checked the money arrived"
  confirmed = signal<Set<number>>(new Set());
  deciding = signal<number | null>(null);

  ngOnInit() {
    this.load();
  }

  pick(status: PurchaseStatus) {
    this.current.set(status);
    this.load();
  }

  load() {
    this.loading.set(true);
    this.note.set('');
    this.teacher.joinRequests(this.current()).subscribe({
      next: (list) => {
        this.requests.set(list);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.requests.set([]);
        this.loading.set(false);
        this.note.set(err.status === 403 ? 'الصفحة دي للمدرّسين بس.' : errorMessage(err));
      },
    });
  }

  toggleConfirmed(id: number) {
    this.confirmed.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  // The reason box: which request it is open for and what he wants to tell the student.
  // On a waiting request it is why he refuses; on an accepted one it is why he cancels.
  reasonFor = signal<number | null>(null);
  reason = signal('');

  startReason(request: JoinRequest) {
    this.reasonFor.set(request.id);
    this.reason.set('');
  }

  cancelReason() {
    this.reasonFor.set(null);
    this.reason.set('');
  }

  // The label and the example above the box, in the words of the tab he is on.
  reasonHeading(): string {
    return this.current() === 'PAID'
      ? 'اكتب للطالب سبب إلغاء الاشتراك (هيظهر له، ويقدر يطلب يشترك تاني)'
      : 'اكتب للطالب سبب الرفض (هيظهر له في صفحة الكورس)';
  }

  reasonPlaceholder(): string {
    return this.current() === 'PAID'
      ? 'مثال: التحويل مارجعش، أو الإيصال طلع مش صح.'
      : 'مثال: صورة التحويل مش واضحة، أو المبلغ ناقص.';
  }

  decide(request: JoinRequest, status: 'PAID' | 'FAILED') {
    const reason = this.reason().trim();
    // a refusal can go without a word, but taking an accepted subscription back must say why
    if (status === 'FAILED' && this.current() === 'PAID' && !reason) {
      this.note.set('اكتب سبب إلغاء الاشتراك الأول، الطالب هيشوفه.');
      return;
    }
    this.deciding.set(request.id);
    this.note.set('');
    this.teacher.decide(request.id, status, status === 'FAILED' ? reason : undefined).subscribe({
      next: () => {
        this.deciding.set(null);
        this.reasonFor.set(null);
        this.reason.set('');
        this.requests.update((list) => list.filter((item) => item.id !== request.id));
      },
      error: (err: HttpErrorResponse) => {
        this.deciding.set(null);
        this.note.set(errorMessage(err));
      },
    });
  }

  methodText(method: string | null): string {
    if (method === 'instapay') return 'إنستاباي';
    if (method === 'vodafonCach') return 'فودافون كاش';
    if (method === 'orangeCash') return 'أورنج كاش';
    if (method === 'bankAccount') return 'تحويل بنكي';
    return 'مش محدد';
  }
}
