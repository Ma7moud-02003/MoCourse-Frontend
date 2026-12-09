import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';
import { errorMessage } from '../../core/error-message';
import { ToastService } from '../../core/toast.service';
import { UploadService } from '../../core/upload.service';
import { HomeworkForStudent, HomeworkPhoto, HomeworkService } from '../../core/homework.service';
import { dayText, dueText, markText, stateLabel, stateTone, submissionState } from '../../core/homework-display';

// الواجب as the student sees it: what the teacher asked for, photographing his solution, and the
// teacher's correction once it comes back.
@Component({
  selector: 'app-homework-page',
  imports: [RouterLink, AppHeader, AppFooter, PageHero],
  templateUrl: './homework-page.html',
})
export class HomeworkPage implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private homeworks = inject(HomeworkService);
  private uploads = inject(UploadService);
  private toasts = inject(ToastService);

  courseId = 0;
  homeworkId = 0;
  data = signal<HomeworkForStudent | null>(null);
  loading = signal(true);
  failed = signal('');

  // the photos he picked, and their previews on screen
  files = signal<File[]>([]);
  previews = signal<string[]>([]);
  note = signal('');
  busy = signal(false);
  progress = signal(0);
  formError = signal('');
  // "غيّر الحل": the form comes back until the teacher corrects it
  editing = signal(false);

  // helpers the template uses
  readonly dueText = dueText;
  readonly dayText = dayText;
  readonly markText = markText;
  readonly stateLabel = stateLabel;
  readonly stateTone = stateTone;
  readonly submissionState = submissionState;

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('courseId'));
    this.homeworkId = Number(this.route.snapshot.paramMap.get('homeworkId'));
    this.load();
  }

  ngOnDestroy() {
    this.revokePreviews();
  }

  private load() {
    this.loading.set(true);
    this.failed.set('');
    this.homeworks.mine(this.homeworkId).subscribe({
      next: (data) => {
        this.data.set(data);
        this.note.set(data.submission?.note ?? '');
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.failed.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  // The photos he picked. Four at most, and the server checks each one before it is saved.
  pick(event: Event) {
    const input = event.target as HTMLInputElement;
    const picked = Array.from(input.files ?? []);
    input.value = '';
    if (picked.length === 0) return;

    this.formError.set('');
    if (picked.length > 4) this.formError.set('٤ صور بالكتير، اختار أهم ٤.');
    const keep = picked.slice(0, 4);

    this.revokePreviews();
    this.files.set(keep);
    this.previews.set(keep.map((file) => URL.createObjectURL(file)));
  }

  drop(index: number) {
    const next = this.files().filter((_, i) => i !== index);
    const preview = this.previews()[index];
    if (preview) URL.revokeObjectURL(preview);
    this.files.set(next);
    this.previews.set(this.previews().filter((_, i) => i !== index));
  }

  private revokePreviews() {
    for (const url of this.previews()) URL.revokeObjectURL(url);
    this.previews.set([]);
  }

  submit() {
    const files = this.files();
    if (files.length === 0) {
      this.formError.set('صوّر حلّك الأول، وبعدين سلّم.');
      return;
    }
    this.busy.set(true);
    this.progress.set(0);
    this.formError.set('');

    const photos: HomeworkPhoto[] = [];
    const next = (index: number) => {
      if (index >= files.length) {
        this.send(photos);
        return;
      }
      this.uploads.signAndUpload('homework', files[index]).subscribe({
        next: (result) => {
          if (!result.done) {
            this.progress.set(Math.round(((index + result.progress / 100) / files.length) * 100));
            return;
          }
          if (result.url) photos.push({ url: result.url, publicId: result.publicId });
          this.progress.set(Math.round(((index + 1) / files.length) * 100));
          next(index + 1);
        },
        error: (err: { message?: string }) => {
          this.busy.set(false);
          this.formError.set(
            err?.message === 'too-big'
              ? 'الصورة كبيرة. خلي كل صورة أقل من ١٠ ميجا.'
              : 'الصورة مارفعتش، اتأكد من النت وجرّب تاني.',
          );
        },
      });
    };
    next(0);
  }

  private send(photos: HomeworkPhoto[]) {
    this.homeworks.submit(this.homeworkId, { images: photos, note: this.note().trim() || null }).subscribe({
      next: (submission) => {
        this.busy.set(false);
        this.editing.set(false);
        this.files.set([]);
        this.revokePreviews();
        this.data.update((data) => (data ? { ...data, submission } : data));
        this.toasts.success('حلّك وصل للمدرّس');
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.formError.set(errorMessage(err));
      },
    });
  }
}
