import { Component, computed, inject, input, signal } from '@angular/core';
import { DestroyRef } from '@angular/core';
import { Observable, takeUntil } from 'rxjs';
import { Subject } from 'rxjs';
import { GuardianTone, guardianMessage, whatsappLink } from '../../core/whatsapp';

/**
 * "متابعة ولي الأمر": opens a ready message to the guardian's WhatsApp number, in the teacher's
 * own WhatsApp. Nothing is sent from the platform and nothing is charged; the teacher reads,
 * edits if he wants, and presses send himself.
 */
@Component({
  selector: 'app-guardian-message',
  template: `
    @if (hasNumber()) {
      <button
        type="button"
        (click)="toggle()"
        [attr.aria-expanded]="open()"
        class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-mint-light px-2.5 py-0.5 text-[12px] font-semibold text-mint hover:bg-mint/15"
      >
        متابعة ولي الأمر
      </button>
    } @else {
      <span class="whitespace-nowrap rounded-full bg-bg px-2.5 py-0.5 text-[12px] text-muted">
        مفيش رقم لولي الأمر
      </span>
    }

    @if (open()) {
      <div class="mt-2 rounded-xl border border-line bg-bg p-3">
        <p class="text-[12.5px] font-semibold">رسالة جاهزة لولي الأمر</p>
        <p class="mt-0.5 text-[11.5px] leading-6 text-muted">
          هتفتح واتساب على رقم ولي الأمر والرسالة مكتوبة. عدّل زي ما تحب قبل ما تبعتها.
        </p>

        <div class="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="نوع الرسالة">
          @for (option of tones; track option.key) {
            <button
              type="button"
              (click)="pick(option.key)"
              [attr.aria-pressed]="tone() === option.key"
              class="cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors"
              [class]="tone() === option.key ? 'bg-plum text-white' : 'bg-white text-ink hover:bg-art'"
            >
              {{ option.label }}
            </button>
          }
        </div>

        <label class="mt-2 block text-[11.5px] font-medium" [attr.for]="'guardian-text-' + uid">
          الرسالة
        </label>
        <textarea
          [attr.id]="'guardian-text-' + uid"
          rows="7"
          dir="auto"
          [value]="text()"
          (input)="text.set($any($event.target).value)"
          class="mt-1 w-full rounded-xl border-[1.5px] border-line bg-white px-3 py-2 text-[12.5px] leading-6 outline-none focus:border-plum"
        ></textarea>

        @if (loadingProgress()) {
          <p class="mt-1 text-[11.5px] text-muted">بنجيب نسبة تقدّمه...</p>
        }

        <div class="mt-2 flex flex-wrap items-center gap-2">
          <a
            [href]="link()"
            target="_blank"
            rel="noopener"
            class="rounded-full bg-mint px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-mint/90"
          >
            افتح واتساب
          </a>
          <button
            type="button"
            (click)="close()"
            class="cursor-pointer rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-muted"
          >
            إلغاء
          </button>
        </div>
      </div>
    }
  `,
})
export class GuardianMessage {
  studentName = input.required<string>();
  courseTitle = input.required<string>();
  teacherName = input<string>('');
  guardian = input<string | null | undefined>(null);
  joinedOn = input<string>('');
  progressPercent = input<number | null>(null);
  // a page that has not loaded the percent yet hands over how to fetch it, and the message
  // is filled in as soon as it arrives
  loadProgress = input<(() => Observable<number>) | null>(null);
  defaultTone = input<GuardianTone>('general');

  readonly tones: { key: GuardianTone; label: string }[] = [
    { key: 'general', label: 'متابعة المستوى' },
    { key: 'encourage', label: 'تشجيع على الالتزام' },
    { key: 'finished', label: 'تهنئة بالإكمال' },
  ];

  private readonly destroyRef = inject(DestroyRef);
  private readonly done$ = new Subject<void>();

  readonly uid = Math.random().toString(36).slice(2, 8);
  readonly open = signal(false);
  readonly tone = signal<GuardianTone>('general');
  readonly text = signal('');
  readonly loadingProgress = signal(false);
  readonly progress = signal<number | null>(null);

  readonly hasNumber = computed(() => whatsappLink(this.guardian()) !== null);
  readonly link = computed(() => whatsappLink(this.guardian(), this.text()));

  toggle() {
    if (this.open()) {
      this.close();
      return;
    }
    this.open.set(true);
    this.progress.set(this.progressPercent());
    this.pick(this.defaultTone());
    this.fetchProgress();
  }

  pick(tone: GuardianTone) {
    this.tone.set(tone);
    this.text.set(
      guardianMessage({
        tone,
        studentName: this.studentName(),
        courseTitle: this.courseTitle(),
        teacherName: this.teacherName(),
        joinedOn: this.joinedOn(),
        progressPercent: this.progress(),
      }),
    );
  }

  close() {
    this.open.set(false);
  }

  // the percent arrives after the panel is open, so the message is written again with it
  private fetchProgress() {
    const load = this.loadProgress();
    if (this.progressPercent() != null || !load) return;
    this.loadingProgress.set(true);
    load()
      .pipe(takeUntil(this.done$))
      .subscribe({
        next: (percent) => {
          this.loadingProgress.set(false);
          if (!Number.isFinite(percent)) return;
          this.progress.set(Math.round(percent));
          this.pick(this.tone());
        },
        error: () => this.loadingProgress.set(false),
      });
  }

  constructor() {
    this.destroyRef.onDestroy(() => this.done$.next());
  }
}
