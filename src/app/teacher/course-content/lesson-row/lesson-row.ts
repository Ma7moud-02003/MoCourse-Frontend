import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurriculumService, Lesson } from '../../../core/curriculum.service';
import { errorMessage } from '../../../core/error-message';
import { ToastService } from '../../../core/toast.service';
import { HlsVideo } from '../../../core/hls-video';
import { UploadService } from '../../../core/upload.service';

// One lesson in the teacher's content list: its icon, name and badges,
// with two buttons: edit (opens a small form right here) and delete (asks once more).
@Component({
  selector: 'app-lesson-row',
  imports: [RouterLink, HlsVideo],
  templateUrl: './lesson-row.html',
})
export class LessonRow {
  private curriculum = inject(CurriculumService);
  private uploads = inject(UploadService);
  private toasts = inject(ToastService);

  lesson = input.required<Lesson>();
  // the course of this lesson, so the "view" button can open the lesson page
  courseId = input.required<number>();
  // tell the page that something changed, so it can load the list again
  changed = output<void>();

  editing = signal(false);
  confirmingDelete = signal(false);
  busy = signal(false);
  videoFailed = signal(false); // the preview could not play: a new Bunny video may still be processing
  note = signal('');

  // what he types while editing
  title = signal('');
  description = signal('');
  content = signal('');
  isPreview = signal(false);
  // a new video or PDF that replaces the current one; progress is 0-100 while it uploads
  newFile = signal<File | null>(null);
  progress = signal<number | null>(null);

  onFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.note.set('');
    this.newFile.set(null);
    if (!file) return;
    const wanted = this.lesson().type === 'video' ? 'video/' : 'application/pdf';
    if (!file.type.startsWith(wanted)) {
      input.value = '';
      this.note.set(this.lesson().type === 'video' ? 'اختار ملف فيديو.' : 'اختار ملف PDF.');
      return;
    }
    this.newFile.set(file);
  }

  startEdit() {
    const lesson = this.lesson();
    this.title.set(lesson.title);
    this.description.set(lesson.description ?? '');
    this.content.set(lesson.content ?? '');
    this.isPreview.set(lesson.isPreview);
    this.newFile.set(null);
    this.progress.set(null);
    this.note.set('');
    this.editing.set(true);
  }

  save() {
    const title = this.title().trim();
    if (title.length === 0 || title.length > 100) {
      this.note.set('اسم الدرس لازم يكون بين 1 و100 حرف.');
      return;
    }
    this.busy.set(true);
    this.note.set('');
    const changes: { title: string; description: string; isPreview: boolean; content?: string } = {
      title,
      description: this.description().trim(),
      isPreview: this.isPreview(),
    };
    if (this.lesson().type === 'text') changes.content = this.content().trim();

    this.curriculum.updateLesson(this.lesson().id, changes).subscribe({
      next: () => {
        const file = this.newFile();
        if (!file) return this.saved();
        this.replaceFile(file);
      },
      error: (err: HttpErrorResponse) => this.fail(err),
    });
  }

  private saved() {
    this.toasts.success('تم حفظ التعديلات');
    this.busy.set(false);
    this.progress.set(null);
    this.newFile.set(null);
    this.editing.set(false);
    this.changed.emit();
  }

  // the new file goes straight to Cloudinary, then the backend checks it and replaces the old one
  private replaceFile(file: File) {
    this.progress.set(0);
    this.uploads.signAndUpload(this.lesson().type === 'pdf' ? 'pdf' : 'video', file).subscribe({
      next: (r) => {
        if (!r.done) {
          this.progress.set(r.progress);
          return;
        }
        this.curriculum.attachFile(this.lesson().id, r.publicId).subscribe({
          next: () => this.saved(),
          error: (err: unknown) => this.fileFailed(err),
        });
      },
      error: (err: unknown) =>
        this.fileFailed(
          err instanceof Error && err.message === 'too-big' ? ({ status: 413 } as HttpErrorResponse) : err,
        ),
    });
  }

  private fileFailed(err: unknown) {
    this.progress.set(null);
    this.busy.set(false);
    const what = this.lesson().type === 'pdf' ? 'الملف' : 'الفيديو';
    const uploadFailed =
      err instanceof Error && (err.message === 'upload-failed' || err.message === 'upload-incomplete');
    this.note.set(
      `التعديلات اتحفظت، بس ${what} الجديد ما اترفعش. ` +
        (uploadFailed
          ? `${what} ما وصلش كامل للمخزن، جرّب ترفعه تاني.`
          : (err as HttpErrorResponse).status === 413
            ? 'الملف كبير أوي.'
            : errorMessage(err as HttpErrorResponse)),
    );
    this.changed.emit();
  }

  remove() {
    this.busy.set(true);
    this.note.set('');
    this.curriculum.deleteLesson(this.lesson().id).subscribe({
      next: () => {
        this.busy.set(false);
        this.changed.emit();
      },
      error: (err: HttpErrorResponse) => {
        this.confirmingDelete.set(false);
        this.fail(err);
      },
    });
  }

  private fail(err: HttpErrorResponse) {
    this.busy.set(false);
    this.note.set(errorMessage(err));
  }

  // "12:40" for a video, the size for a PDF, a plain word for a written lesson
  subtitle(): string {
    const lesson = this.lesson();
    if (lesson.type === 'video' && lesson.duration) {
      const minutes = Math.floor(lesson.duration / 60);
      const seconds = String(lesson.duration % 60).padStart(2, '0');
      return `${minutes}:${seconds} دقيقة`;
    }
    if (lesson.type === 'pdf' && lesson.fileSize) {
      return `ملف PDF · ${(lesson.fileSize / 1024 / 1024).toFixed(1)} MB`;
    }
    return lesson.type === 'text' ? 'درس نصي' : lesson.type === 'pdf' ? 'ملف PDF' : 'فيديو';
  }

  // a video or PDF lesson is "waiting for its file" until the file is uploaded
  needsFile(): boolean {
    const lesson = this.lesson();
    return (
      (lesson.type === 'video' && !lesson.videoUrl) || (lesson.type === 'pdf' && !lesson.pdfUrl)
    );
  }

  iconText(): string {
    const type = this.lesson().type;
    return type === 'video' ? 'فيديو' : type === 'pdf' ? 'PDF' : 'نص';
  }

  iconColor(): string {
    const type = this.lesson().type;
    return type === 'video' ? 'bg-plum' : type === 'pdf' ? 'bg-plum-dark' : 'bg-plum-deep';
  }
}
