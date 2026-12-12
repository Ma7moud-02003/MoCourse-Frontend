import { Component, ElementRef, OnDestroy, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { BookService, BookToRead } from '../core/book.service';
import { bookPriceText, safePdfUrl, sizeText } from '../core/book-display';
import { BookPay } from './book-pay/book-pay';
import { errorMessage } from '../core/error-message';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';

// A phone browser cannot show a PDF inside a page (iPhone shows only page 1, many Androids offer a download),
// so the pages are drawn here with pdf.js: one canvas per page, drawn only while it is near the screen,
// so a long book does not fill the phone's memory. The pdf.js code is downloaded only when a book is opened.
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

interface PageBox {
  number: number;
  ratio: number; // height / width, so the page keeps its room before it is drawn
  drawn: boolean;
}

@Component({
  selector: 'app-book-reader',
  imports: [RouterLink, AppHeader, AppFooter, BookPay],
  templateUrl: './book-reader.html',
})
export class BookReader implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private books = inject(BookService);

  private pagesBox = viewChild<ElementRef<HTMLElement>>('pagesBox');

  book = signal<BookToRead | null>(null);
  pages = signal<PageBox[]>([]);
  current = signal(1);
  zoom = signal(1);
  loading = signal(true);
  failed = signal('');
  // the PDF could not be drawn here: the student can still open the file itself
  drawFailed = signal(false);
  readonly bookPriceText = bookPriceText;
  readonly sizeText = sizeText;

  // The address of the PDF is a signed link that lives ten minutes. It is renewed in the background well before
  // that, so a student reading slowly never lands on a page that cannot be fetched.
  private static readonly URL_RENEW_MS = 8 * 60 * 1000;
  private renewTimer: ReturnType<typeof setTimeout> | null = null;
  // one retry with a fresh link when the document does not open (the link may have aged out while the page sat open)
  private retried = false;

  private pdf: PDFDocumentProxy | null = null;
  private loadingTask: PDFDocumentLoadingTask | null = null;
  private observer: IntersectionObserver | null = null;
  private middle: IntersectionObserver | null = null;
  private tasks = new Map<number, RenderTask>();
  private destroyed = false;

  ngOnInit() {
    this.load();
  }

  // A priced book the student has not bought comes back locked: the page asks him to pay instead of
  // reading. When the teacher accepts the payment, the same book is asked for again and it opens.
  private load() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.failed.set('');
    this.loading.set(true);
    this.drawFailed.set(false);
    this.retried = false;
    this.books.get(id).subscribe({
      next: (book) => {
        this.book.set(book);
        if (book.locked) {
          // nothing to draw: the pay card takes the place of the pages
          this.loading.set(false);
          return;
        }
        void this.open(book);
      },
      error: (err) => {
        this.failed.set(err?.status === 404 ? 'الكتاب ده مش موجود أو اتشال من المكتبة، أو مش من كتب كورساتك.' : errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  /** the teacher accepted the payment: open the book for real */
  reload() {
    this.load();
  }

  ngOnDestroy() {
    this.destroyed = true;
    if (this.renewTimer) clearTimeout(this.renewTimer);
    this.observer?.disconnect();
    this.middle?.disconnect();
    for (const task of this.tasks.values()) task.cancel();
    void this.loadingTask?.destroy();
  }

  fileUrl() {
    return safePdfUrl(this.book()?.pdfUrl);
  }

  zoomIn() {
    this.zoom.update((z) => Math.min(MAX_ZOOM, Math.round((z + 0.25) * 100) / 100));
    this.redraw();
  }

  zoomOut() {
    this.zoom.update((z) => Math.max(MIN_ZOOM, Math.round((z - 0.25) * 100) / 100));
    this.redraw();
  }

  private async open(book: BookToRead) {
    const url = safePdfUrl(book.pdfUrl);
    if (!url) {
      this.drawFailed.set(true);
      this.loading.set(false);
      return;
    }
    try {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
      this.loadingTask = pdfjs.getDocument({ url });
      const pdf = await this.loadingTask.promise;
      if (this.destroyed) {
        void this.loadingTask.destroy();
        return;
      }
      this.pdf = pdf;
      // the first page tells the shape; the others are asked when they come near the screen
      const first = await pdf.getPage(1);
      const v = first.getViewport({ scale: 1 });
      const ratio = v.height / v.width;
      this.pages.set(Array.from({ length: pdf.numPages }, (_, i) => ({ number: i + 1, ratio, drawn: false })));
      this.loading.set(false);
      this.scheduleRenew();
      // wait for the page boxes to be on screen, then watch them
      setTimeout(() => this.watch(), 0);
    } catch {
      // the signed link may simply have aged out while the tab sat open: ask for a fresh one once before giving up
      if (!this.retried) {
        this.retried = true;
        this.load();
        return;
      }
      this.drawFailed.set(true);
      this.loading.set(false);
    }
  }

  /** Ask for a fresh signed link before the current one dies, and keep reading where he is. */
  private scheduleRenew() {
    if (this.renewTimer) clearTimeout(this.renewTimer);
    this.renewTimer = setTimeout(() => void this.renewUrl(), BookReader.URL_RENEW_MS);
  }

  private renewUrl() {
    const book = this.book();
    if (this.destroyed || !book || book.locked) return;
    const page = this.current();
    this.books.get(book.id).subscribe({
      next: (fresh) => {
        if (this.destroyed || fresh.locked || !fresh.pdfUrl) return;
        // the same address (a public file, or a link Cloudinary did not change): nothing to reopen
        if (fresh.pdfUrl === book.pdfUrl) {
          this.scheduleRenew();
          return;
        }
        this.book.set(fresh);
        void this.reopen(fresh, page);
      },
      // a failed renew is not a broken book: what is drawn stays, and the next draw asks again
      error: () => this.scheduleRenew(),
    });
  }

  /** Open the same book again on its fresh address, at the page he was reading. */
  private async reopen(book: BookToRead, page: number) {
    for (const task of this.tasks.values()) task.cancel();
    this.tasks.clear();
    try {
      await this.loadingTask?.destroy();
    } catch {
      // already gone
    }
    this.loadingTask = null;
    this.pdf = null;
    this.pages.set([]);
    await this.open(book);
    setTimeout(() => {
      const el = this.pagesBox()?.nativeElement?.querySelector<HTMLElement>(`[data-page="${page}"]`);
      el?.scrollIntoView({ block: 'start' });
    }, 60);
  }

  private watch() {
    const box = this.pagesBox()?.nativeElement;
    if (!box || this.destroyed) return;
    this.observer?.disconnect();
    // a page is drawn when it is within about two screens, and wiped when it is far, to spare memory
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const n = Number((entry.target as HTMLElement).dataset['page']);
          if (entry.isIntersecting) void this.draw(n, entry.target as HTMLElement);
          else this.wipe(n, entry.target as HTMLElement);
        }
      },
      { rootMargin: '1500px 0px' },
    );
    // the page number in the corner follows the page that crosses the middle of the screen
    box.querySelectorAll<HTMLElement>('[data-page]').forEach((el) => this.observer!.observe(el));
    this.trackCurrent(box);
  }

  private trackCurrent(box: HTMLElement) {
    this.middle?.disconnect();
    this.middle = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) this.current.set(Number((e.target as HTMLElement).dataset['page']));
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    box.querySelectorAll<HTMLElement>('[data-page]').forEach((el) => this.middle!.observe(el));
  }

  private async draw(n: number, el: HTMLElement) {
    const pdf = this.pdf;
    const canvas = el.querySelector('canvas');
    if (!pdf || !canvas || this.tasks.has(n) || this.isDrawn(el)) return;
    try {
      const page = await pdf.getPage(n);
      const width = el.clientWidth;
      if (width === 0 || this.destroyed) return;
      const base = page.getViewport({ scale: 1 });
      // sharp on a phone screen, but never wider than 1600 pixels, so a zoomed page does not eat the phone's memory
      const dpr = Math.min(window.devicePixelRatio || 1, 2, 1600 / width);
      const viewport = page.getViewport({ scale: (width / base.width) * dpr });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = '100%';
      canvas.style.height = 'auto';
      const task = page.render({ canvasContext: canvas.getContext('2d')!, canvas, viewport });
      this.tasks.set(n, task);
      await task.promise;
      el.dataset['drawn'] = '1';
    } catch {
      // a cancelled draw (the page left the screen) is normal; a real failure leaves the page blank
    } finally {
      this.tasks.delete(n);
    }
  }

  private isDrawn(el: HTMLElement) {
    return el.dataset['drawn'] === '1';
  }

  private wipe(n: number, el: HTMLElement) {
    this.tasks.get(n)?.cancel();
    const canvas = el.querySelector('canvas');
    if (canvas && this.isDrawn(el)) {
      canvas.width = 1;
      canvas.height = 1;
      delete el.dataset['drawn'];
    }
  }

  // After a zoom every page is drawn again at its new width.
  private redraw() {
    const box = this.pagesBox()?.nativeElement;
    if (!box) return;
    setTimeout(() => {
      for (const task of this.tasks.values()) task.cancel();
      box.querySelectorAll<HTMLElement>('[data-page]').forEach((el) => {
        delete el.dataset['drawn'];
      });
      this.watch();
    }, 0);
  }
}
