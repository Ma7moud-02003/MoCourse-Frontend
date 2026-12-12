import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Book, BookSale, BookService } from '../../core/book.service';
import { bookPriceText, sizeText } from '../../core/book-display';
import { priceText } from '../../core/course-display';
import { errorMessage } from '../../core/error-message';
import { TeacherCourse, TeacherService } from '../../core/teacher.service';
import { ToastService } from '../../core/toast.service';
import { UploadService } from '../../core/upload.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';

// كتبي: the teacher adds a PDF (and a cover if he wants) to one of his courses, prices it if he likes,
// takes books out, and answers the students who asked to buy one.
@Component({
  selector: 'app-teacher-books',
  imports: [RouterLink, AppHeader, AppFooter, PageHero],
  templateUrl: './teacher-books.html',
})
export class TeacherBooks implements OnInit {
  private books = inject(BookService);
  private teacher = inject(TeacherService);
  private uploads = inject(UploadService);
  private toasts = inject(ToastService);

  list = signal<Book[]>([]);
  loading = signal(true);
  loadNote = signal('');

  // his courses: the book belongs to one of them, and its students are the book's audience
  courses = signal<TeacherCourse[]>([]);

  // the add form
  adding = signal(false);
  title = signal('');
  description = signal('');
  courseId = signal<number | null>(null);
  price = signal<number | null>(null);
  pdf = signal<File | null>(null);
  cover = signal<File | null>(null);
  saving = signal(false);
  progress = signal(0);
  formNote = signal('');

  // the book he is about to delete (asked once more before it goes)
  confirmingId = signal<number | null>(null);
  deleting = signal(false);

  // the students who asked to buy one of his books, waiting for his answer
  sales = signal<BookSale[]>([]);
  salesLoading = signal(true);
  salesNote = signal('');
  // the sale where he ticked "I checked the money arrived"
  confirmed = signal<Set<number>>(new Set());
  deciding = signal<number | null>(null);
  reasonFor = signal<number | null>(null);
  reason = signal('');

  readonly sizeText = sizeText;
  readonly bookPriceText = bookPriceText;
  readonly priceText = priceText;

  ngOnInit() {
    this.load();
    this.loadCourses();
    this.loadSales();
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

  private loadCourses() {
    this.teacher.myCourses().subscribe({
      next: (courses) => this.courses.set(courses),
      // the form says why it cannot save a book instead of failing later
      error: () => this.courses.set([]),
    });
  }

  private loadSales() {
    this.salesLoading.set(true);
    this.books.sales('WAITING_APPROVAL').subscribe({
      next: (sales) => {
        this.sales.set(sales);
        this.salesLoading.set(false);
      },
      error: () => {
        this.sales.set([]);
        this.salesLoading.set(false);
      },
    });
  }

  openForm() {
    this.adding.set(true);
    this.formNote.set('');
    // one course: it is already picked, so he only writes the title and picks the file
    if (this.courseId() === null && this.courses().length === 1) this.courseId.set(this.courses()[0].id);
  }

  cancelForm() {
    if (this.saving()) return;
    this.adding.set(false);
    this.title.set('');
    this.description.set('');
    this.courseId.set(null);
    this.price.set(null);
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

  // The price box: empty means free. A typed number is the price in whole pounds.
  onPrice(event: Event) {
    const raw = (event.target as HTMLInputElement).value.trim();
    if (!raw) return this.price.set(null);
    const value = Number(raw);
    this.price.set(Number.isFinite(value) && value > 0 ? Math.round(value) : null);
  }

  save() {
    if (this.saving()) return;
    const title = this.title().trim();
    const pdf = this.pdf();
    const courseId = this.courseId();
    if (!title) return this.formNote.set('اكتب اسم الكتاب.');
    if (!courseId) return this.formNote.set('اختار الكورس اللي الكتاب بتاعه.');
    if (!pdf) return this.formNote.set('اختار ملف الـ PDF.');
    this.formNote.set('');
    this.saving.set(true);
    this.progress.set(0);

    // the PDF first, then the cover; the book is added only when both reached Cloudinary
    // 'book-pdf' is the protected kind: Cloudinary keeps it private and the API signs a short-lived link
    this.uploads.signAndUpload('book-pdf', pdf).subscribe({
      next: (res) => {
        this.progress.set(res.progress);
        if (!res.done) return;
        const pdfPublicId = res.publicId;
        const cover = this.cover();
        if (!cover) return this.create(title, courseId, pdfPublicId);
        this.uploads.signAndUpload('cover', cover).subscribe({
          next: (c) => {
            if (c.done) this.create(title, courseId, pdfPublicId, c.publicId);
          },
          error: (err) => this.fail(err, 'الغلاف'),
        });
      },
      error: (err) => this.fail(err, 'الكتاب'),
    });
  }

  private create(title: string, courseId: number, pdfPublicId: string, coverPublicId?: string) {
    const description = this.description().trim();
    const price = this.price();
    this.books
      .create({
        title,
        courseId,
        ...(description ? { description } : {}),
        ...(price ? { price } : {}),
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
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          const message = (err.error as { message?: string } | null)?.message;
          this.formNote.set(
            typeof message === 'string' && /[\u0600-\u06FF]/.test(message) ? message : errorMessage(err),
          );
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

  // ---------------------------------------------------------------- the book sales

  toggleConfirmed(id: number) {
    this.confirmed.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  startReason(sale: BookSale) {
    this.reasonFor.set(sale.id);
    this.reason.set('');
  }

  cancelReason() {
    this.reasonFor.set(null);
    this.reason.set('');
  }

  decide(sale: BookSale, status: 'PAID' | 'FAILED') {
    const reason = this.reason().trim();
    this.deciding.set(sale.id);
    this.salesNote.set('');
    this.books.decideSale(sale.id, status, status === 'FAILED' ? reason : undefined).subscribe({
      next: () => {
        this.deciding.set(null);
        this.reasonFor.set(null);
        this.reason.set('');
        this.sales.update((list) => list.filter((item) => item.id !== sale.id));
        this.toasts.success(status === 'PAID' ? 'الشراء اتقبل، والطالب يقدر يفتح الكتاب.' : 'الشراء اترفض.');
      },
      error: (err: HttpErrorResponse) => {
        this.deciding.set(null);
        const message = (err.error as { message?: string } | null)?.message;
        this.salesNote.set(
          typeof message === 'string' && /[\u0600-\u06FF]/.test(message) ? message : errorMessage(err),
        );
      },
    });
  }

  // the payment method in words (the backend writes the four values the course transfers use)
  methodText(method: string | null): string {
    const names: Record<string, string> = {
      instapay: 'إنستاباي',
      vodafonCach: 'فودافون كاش',
      orangeCash: 'أورنج كاش',
      bankAccount: 'تحويل بنكي',
    };
    return method ? (names[method] ?? method) : 'طريقة غير محددة';
  }
}
