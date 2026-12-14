import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AssistantService, MyAssistant } from '../../core/assistant.service';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/error-message';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { PageHero } from '../../shared/page-hero/page-hero';
import { SettingsTabs } from '../settings-tabs/settings-tabs';

// The teacher's assistants: add one by the email of an existing account, or remove him.
// An assistant can check the students and accept or refuse transfers. He cannot touch
// courses, payment numbers or the money totals.
@Component({
  selector: 'app-assistants',
  imports: [AppHeader, AppFooter, SettingsTabs, PageHero, MiniArt],
  templateUrl: './assistants.html',
})
export class AssistantsPage implements OnInit {
  private service = inject(AssistantService);
  private confirms = inject(ConfirmService);

  assistants = signal<MyAssistant[]>([]);
  loading = signal(true);
  email = signal('');
  busy = signal(false);
  removing = signal<number | null>(null);
  note = signal('');
  ok = signal('');

  ngOnInit() {
    this.load();
  }

  load() {
    this.service.list().subscribe({
      next: (list) => {
        this.assistants.set(list);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.note.set(this.message(err));
      },
    });
  }

  add() {
    const email = this.email().trim();
    if (!email || this.busy()) return;
    this.busy.set(true);
    this.note.set('');
    this.ok.set('');
    this.service.add(email).subscribe({
      next: (answer) => {
        this.busy.set(false);
        this.email.set('');
        this.ok.set(answer.message);
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.note.set(this.message(err));
      },
    });
  }

  async remove(item: MyAssistant) {
    if (this.removing() !== null) return;
    const sure = await this.confirms.ask({
      message: `تحذف ${item.assistant.fullName} من المساعدين؟`,
      danger: true,
    });
    if (!sure) return;
    this.removing.set(item.assistant.id);
    this.note.set('');
    this.ok.set('');
    this.service.remove(item.assistant.id).subscribe({
      next: (answer) => {
        this.removing.set(null);
        this.ok.set(answer.message);
        this.assistants.update((list) => list.filter((a) => a.id !== item.id));
      },
      error: (err: HttpErrorResponse) => {
        this.removing.set(null);
        this.note.set(this.message(err));
      },
    });
  }

  // The backend writes its answers for this feature in Arabic: show them as they are.
  private message(err: HttpErrorResponse): string {
    const msg = err.error?.message;
    if (err.status === 403) return 'الصفحة دي للمدرّسين بس.';
    if (typeof msg === 'string' && /[\u0600-\u06FF]/.test(msg)) return msg;
    if (Array.isArray(msg) && msg.some((m) => String(m).includes('email'))) return 'اكتب إيميل صحيح.';
    return errorMessage(err);
  }
}
