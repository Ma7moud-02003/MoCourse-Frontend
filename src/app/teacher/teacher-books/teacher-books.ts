import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Book, BookService } from '../../core/book.service';
import { sizeText } from '../../core/book-display';
import { errorMessage } from '../../core/error-message';
import { ToastService } from '../../core/toast.service';
import { UploadService } from '../../core/upload.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';

// كتبي: the teacher adds a PDF (and a cover if he wants), and takes books out.
@Component({
  selector: 'app-teacher-books',
  imports: [RouterLink, AppHeader, AppFooter, PageHero],
  templateUrl: './teacher-books.html',
})
export class TeacherBooks implements OnInit {
  private books = inject(BookService);
  private uploads = inject(UploadService);
  private toasts = inject(ToastService);

  list = signal<Book[]>([]);
  loading = signal(true);
  loadNote = signal('');

  // the add form
  adding = signal(false);
  title = signal('');
  description = signal('');
  pdf = signal<File | null>(null);
  cover = signal<File | null>(null);
  saving = signal(false);
  progress = signal(0);
  formNote = signal('');

  // the book he is about to delete (asked once more before it goes)
  confirmingId = signal<number | null>(null);
  deleting = signal(false);

  readonly sizeText = sizeText;

  ngOnInit() {
    this.load();
  }

  private load() {
    this.books.mine().subscribe({
      next: (list) => {
        this.list.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loadNote.set(err?.status === 403 ? 'الصفحة دي للمدرّسين بس.' : errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  openForm() {
    this.adding.set(true);
    this.formNote.set('');
  }

  cancelForm() {
    if (this.saving()) return;
    this.adding.set(false);
    this.title.set('');
    this.description.set('');
    this.pdf.set(null);
    this.cover.set(null);
    this.formNote.set('');
  }

  pickPdf(input: HTMLInputElement) {
    const file = input.files?.[0] ?? null;
    if (file && !(file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))) {
      this.pdf.set(null);
      this.formNote.set('الملف لازم يكون PDF.');
      return;
    }
    this.formNote.set('');
    this.pdf.set(file);
  }

  pickCover(input: HTMLInputElement) {
    const file = input.files?.[0] ?? null;
    if (file && !file.type.startsWith('image/')) {
      this.cover.set(null);
      this.formNote.set('الغلاف لازم يكون صورة.');
      return;
    }
    this.formNote.set('');
    this.cover.set(file);
  }

  save() {
    if (this.saving()) return;
    const title = this.title().trim();
    const pdf = this.pdf();
    if (!title) return this.formNote.set('اكتب اسم الكتاب.');
    if (!pdf) return this.formNote.set('اختار ملف الـ PDF.');
    this.formNote.set('');
    this.saving.set(true);
    this.progress.set(0);

    // the PDF first, then the cover; the book is added only when both reached Cloudinary
    this.uploads.signAndUpload('pdf', pdf).subscribe({
      next: (res) => {
        this.progress.set(res.progress);
        if (!res.done) return;
        const pdfPublicId = res.publicId;
        const cover = this.cover();
        if (!cover) return this.create(title, pdfPublicId);
        this.uploads.signAndUpload('cover', cover).subscribe({
          next: (c) => {
            if (c.done) this.create(title, pdfPublicId, c.publicId);
          },
          error: (err) => this.fail(err, 'الغلاف'),
        });
      },
      error: (err) => this.fail(err, 'الكتاب'),
    });
  }

  private create(title: string, pdfPublicId: string, coverPublicId?: string) {
    const description = this.description().trim();
    this.books
      .create({
        title,
        ...(description ? { description } : {}),
        pdfPublicId,
        ...(coverPublicId ? { coverPublicId } : {}),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.cancelForm();
          this.toasts.success('الكتاب اتضاف للمكتبة.');
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.formNote.set(errorMessage(err));
        },
      });
  }

  private fail(err: unknown, what: string) {
    this.saving.set(false);
    this.formNote.set(
      (err as Error)?.message === 'too-big' ? `حجم ${what} أكبر من المسموح.` : `مقدرناش نرفع ${what}. جرّب تاني.`,
    );
  }

  askDelete(id: number) {
    this.confirmingId.set(id);
  }

  remove(id: number) {
    if (this.deleting()) return;
    this.deleting.set(true);
    this.books.remove(id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmingId.set(null);
        this.list.update((all) => all.filter((b) => b.id !== id));
        this.toasts.success('الكتاب اتشال من المكتبة.');
      },
      error: (err) => {
        this.deleting.set(false);
        this.toasts.error(errorMessage(err));
      },
    });
  }
}
