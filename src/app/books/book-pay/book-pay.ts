import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { BookService } from '../../core/book.service';
import { priceText } from '../../core/course-display';
import { errorMessage } from '../../core/error-message';
import { isWaitingForTeacher, PaymentInfo, PaymentMethod } from '../../core/purchase.service';
import { ToastService } from '../../core/toast.service';
import { UploadService } from '../../core/upload.service';

// The "buy this book" card on the book page, for a priced book the student has not bought yet.
// The money moves outside the site, so the steps are the course ones: ask to buy, pay the teacher,
// send a screenshot of the transfer, then wait for the teacher to accept it.
@Component({
  selector: 'app-book-pay',
  templateUrl: './book-pay.html',
})
export class BookPay implements OnInit {
  private books = inject(BookService);
  private uploads = inject(UploadService);
  private toasts = inject(ToastService);

  bookId = input.required<number>();
  price = input.required<number>();
  title = input<string>('');
  // the teacher accepted the payment: the reader can open the file now
  unlocked = output<void>();

  // idle   = we did not ask the backend anything yet
  // pay    = the request is open, he still has to pay and send the proof
  // review = the proof reached the teacher and we wait for his answer
  step = signal<'idle' | 'pay' | 'review'>('idle');

  readonly priceText = priceText;

  joining = signal(false);
  note = signal(''); // one line when the join request itself fails

  paymentInfo = signal<PaymentInfo | null>(null);
  paymentNote = signal('');

  readonly methods: { value: PaymentMethod; label: string }[] = [
    { value: 'instapay', label: 'إنستاباي' },
    { value: 'vodafonCach', label: 'فودافون كاش' },
    { value: 'orangeCash', label: 'أورنج كاش' },
    { value: 'bankAccount', label: 'تحويل بنكي' },
  ];
  method = signal<PaymentMethod>('instapay');
  transactionId = signal('');
  screenshot = signal<File | null>(null);
  formError = signal('');
  sending = signal(false);

  // the biggest screenshot the backend accepts (10 MB)
  private readonly maxProofBytes = 10 * 1024 * 1024;

  ngOnInit() {
    // Where his request stands, so a refresh does not lose his place
    this.books.status(this.bookId()).subscribe({
      next: (answer) => {
        if (answer.status === 'PAID') {
          this.unlocked.emit();
        } else if (answer.status === 'PENDING') {
          this.step.set('pay');
          this.loadPaymentInfo();
        } else if (answer.status === 'WAITING_APPROVAL') {
          this.step.set('review');
        } else if (answer.status === 'FAILED') {
          // the teacher's own reason when he wrote one, so the student knows what to fix
          const reason = answer.rejectionReason?.trim();
          this.note.set(
            reason ? `المدرّس رفض الطلب: ${reason}` : 'المدرّس رفض الطلب ده. راجِع بيانات الدفع وقدّم طلب جديد.',
          );
        }
      },
      error: () => undefined, // no status: he just sees the buy button
    });
  }

  // Step one: ask the backend to open a request for this book.
  buy() {
    this.joining.set(true);
    this.note.set('');
    this.books.buy(this.bookId()).subscribe({
      next: (answer) => {
        this.joining.set(false);
        // He already sent the proof before: the request is with the teacher.
        if (isWaitingForTeacher(answer.message)) {
          this.step.set('review');
          return;
        }
        this.step.set('pay');
        this.toasts.success('تم إرسال طلب الشراء');
        this.loadPaymentInfo();
      },
      error: (err: HttpErrorResponse) => {
        this.joining.set(false);
        const message = (err.error as { message?: string } | null)?.message;
        if (message === 'إنت شريت الكتاب ده بالفعل') {
          this.unlocked.emit();
          return;
        }
        this.note.set(typeof message === 'string' && /[\u0600-\u06FF]/.test(message) ? message : errorMessage(err));
      },
    });
  }

  // Where to send the money. A teacher who did not fill his numbers yet answers 404.
  private loadPaymentInfo() {
    this.paymentNote.set('');
    this.books.paymentInfo(this.bookId()).subscribe({
      next: (info) => this.paymentInfo.set(info),
      error: (err: HttpErrorResponse) => {
        this.paymentInfo.set(null);
        this.paymentNote.set(
          err.status === 404
            ? 'المدرّس لسه مضافش بيانات الدفع. كلّمه وهو هيقولك تحوّل فين، وبعدها ارفع صورة التحويل هنا.'
            : 'مش قادرين نجيب بيانات الدفع دلوقتي، جرّب تحدّث الصفحة.',
        );
      },
    });
  }

  // We check the screenshot here too, so he knows about a wrong file before uploading it.
  onScreenshot(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.formError.set('');
    this.screenshot.set(null);
    if (!file) return;

    if (/\.(heic|heif)$/i.test(file.name) || /^image\/hei[cf]/i.test(file.type)) {
      input.value = '';
      this.formError.set('صور الآيفون بصيغة HEIC مش مدعومة. خد سكرين شوت للتحويل، أو غيّر الصورة لـ JPG أو PNG وارفعها تاني.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      input.value = '';
      this.formError.set('الملف لازم يكون صورة، زي صورة من الشاشة أو من الموبايل.');
      return;
    }
    if (file.size > this.maxProofBytes) {
      input.value = '';
      this.formError.set('الصورة كبيرة أوي، خليها أقل من 10 ميجا.');
      return;
    }
    this.screenshot.set(file);
  }

  // Step two: send the proof to the teacher.
  sendProof() {
    const screenshot = this.screenshot();
    if (!this.transactionId().trim()) {
      this.formError.set('اكتب رقم العملية اللي ظهر لك بعد ما حوّلت.');
      return;
    }
    if (!screenshot) {
      this.formError.set('ارفع صورة إثبات التحويل.');
      return;
    }

    this.formError.set('');
    this.sending.set(true);
    // the screenshot goes straight to Cloudinary first; only its public_id is sent to the backend
    this.uploads.signAndUpload('proof', screenshot).subscribe({
      next: (r) => {
        if (!r.done) return;
        this.books.sendProof(this.bookId(), this.method(), this.transactionId().trim(), r.publicId).subscribe({
          next: () => {
            this.sending.set(false);
            this.step.set('review');
            this.toasts.success('تم إرسال إثبات الدفع، وهيوصل للمدرّس');
          },
          error: (err: HttpErrorResponse) => this.proofFailed(err),
        });
      },
      error: (err: unknown) => {
        if (err instanceof Error && err.message === 'too-big') {
          this.sending.set(false);
          this.formError.set('الصورة كبيرة أوي، أكبر حجم 10 ميجا.');
          return;
        }
        this.proofFailed(err as HttpErrorResponse);
      },
    });
  }

  private proofFailed(err: HttpErrorResponse) {
    this.sending.set(false);
    const raw = err.error?.message ?? err.error?.error?.message;
    const msg = Array.isArray(raw) ? raw.join(' ') : String(raw ?? '');
    let text: string;
    if (err.status === 500) {
      text = 'الصورة مش راضية تترفع دلوقتي. جرّب تاني بعد شوية، ولو المشكلة كملت كلّم المدرّس.';
    } else if (err.status === 413 || /too large/i.test(msg)) {
      text = 'الصورة كبيرة أوي، أكبر حجم 10 ميجا.';
    } else if (err.status === 400 && /png, jpg, gif or webp|must be an image|invalid image|unsupported/i.test(msg)) {
      text = 'نوع الصورة مش مدعوم. ارفع صورة PNG أو JPG (صور الآيفون HEIC مش مدعومة، خد سكرين شوت بدلها).';
    } else if (err.status === 400 && /رقم العملية/.test(msg)) {
      text = 'رقم العملية ده متسجل قبل كده في طلب تاني. راجع الرقم واكتب رقم التحويل بتاعك.';
    } else if (err.status === 400 && /صورة الإيصال/.test(msg)) {
      text = 'صورة الإيصال دي اتقدمت قبل كده في طلب تاني. ارفع صورة التحويل الصحيحة بتاعتك.';
    } else if (err.status === 400 && /some require value is missed|transactionId/i.test(msg)) {
      text = 'اكتب رقم العملية اللي ظهر لك بعد ما حوّلت.';
    } else {
      text = errorMessage(err);
    }
    this.formError.set(text);
  }
}
