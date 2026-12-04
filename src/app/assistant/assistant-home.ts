import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AssistantService } from '../core/assistant.service';
import { errorMessage } from '../core/error-message';
import { JoinRequest, TeacherService } from '../core/teacher.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { PageHero } from '../shared/page-hero/page-hero';

// Where an assistant lands after login: the transfers of his teacher that wait for an answer.
// He can accept or refuse them, like the teacher. He sees no money totals.
@Component({
  selector: 'app-assistant-home',
  imports: [AppHeader, AppFooter, PageHero],
  templateUrl: './assistant-home.html',
})
export class AssistantHome implements OnInit {
  private teacher = inject(TeacherService);
  private assistant = inject(AssistantService);

  teacherName = signal('');
  requests = signal<JoinRequest[]>([]);
  loading = signal(true);
  note = signal('');
  // the requests where he ticked "I checked the transfer"; accepting needs the tick
  confirmed = signal<Set<number>>(new Set());
  deciding = signal<number | null>(null);

  ngOnInit() {
    this.assistant.myTeacher().subscribe({
      next: (r) => this.teacherName.set(r.teacher.fullName),
      error: () => undefined,
    });
    this.load();
  }

  load() {
    this.loading.set(true);
    this.note.set('');
    this.teacher.joinRequests('WAITING_APPROVAL').subscribe({
      next: (list) => {
        this.requests.set(list);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.note.set(
          err.status === 403
            ? 'حسابك مش مساعد لأي مدرّس دلوقتي. اطلب من المدرّس يضيفك.'
            : errorMessage(err),
        );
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

  decide(request: JoinRequest, status: 'PAID' | 'FAILED') {
    this.deciding.set(request.id);
    this.note.set('');
    this.teacher.decide(request.id, status).subscribe({
      next: () => {
        this.deciding.set(null);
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
