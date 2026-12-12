import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CertificateDetails, CertificateService } from '../../core/certificate.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';

// One certificate on a page he can print or save as PDF.
@Component({
  selector: 'app-certificate-view',
  imports: [AppHeader, AppFooter, RouterLink],
  templateUrl: './certificate-view.html',
  styles: `
    /* الشهادة نفسها زي ما هي. اللي بيتغير الإطار اللي حواليها: مساحة هادية
       بلون المنصة، والشهادة قاعدة جواها بحد رفيع وظل خفيف على طبقتين. */
    .cert-stage {
      margin-top: 16px;
      padding: 14px;
      border-radius: 30px;
      border: 1px solid rgba(107, 45, 134, 0.09);
      background:
        radial-gradient(90% 120% at 100% 0%, #f1e5f8 0%, rgba(241, 229, 248, 0) 62%),
        radial-gradient(80% 100% at 0% 100%, #e4f7f0 0%, rgba(228, 247, 240, 0) 62%),
        #faf6fc;
      box-shadow: inset 0 1px 0 #fff;
    }

    /* الشهادة: ورقة واحدة، النص على الشمال ولوحة الرسمة على اليمين.
       على الموبايل اللوحة بتبقى شريط فوق والنص تحته. */
    .cert-sheet {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid rgba(107, 45, 134, 0.14);
      border-radius: 22px;
      background: #fff;
      box-shadow:
        inset 0 1px 0 #fff,
        0 1px 2px rgba(42, 22, 54, 0.05),
        0 18px 34px -26px rgba(74, 26, 96, 0.5),
        0 48px 80px -60px rgba(74, 26, 96, 0.5);
    }

    /* أزرار الشهادة: على الموبايل شريط ثابت فوق التابات عشان ميبقوش تحت الشاشة،
       وعلى الديسكتوب صف عادي تحت الشهادة. */
    @media (min-width: 1024px) {
      .cert-stage {
        padding: 20px;
        border-radius: 34px;
      }
    }

    .cert-art {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px 18px;
      background: #f7f0e8;
      border-bottom: 1px solid #e7dccc;
    }
    .cert-art-word {
      display: none;
    }
    .cert-art img {
      display: block;
      width: 100%;
      max-width: 440px;
      height: auto;
    }

    .cert-body {
      display: flex;
      flex-direction: column;
      padding: 22px 20px 20px;
      background: #fff;
    }

    .cert-brand {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 9px;
      width: 100%;
    }
    .cert-brand img {
      width: 32px;
      height: 32px;
    }
    .cert-brand span {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.4px;
      color: #4a1a60;
    }

    .cert-eyebrow {
      margin-top: 24px;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 9px;
      font-weight: 600;
      letter-spacing: 3px;
      color: var(--color-muted);
    }
    .cert-title {
      margin-top: 6px;
      font-family: var(--font-kufi);
      font-size: 30px;
      font-weight: 900;
      line-height: 1.35;
      color: #4a1a60;
    }
    .cert-rule {
      width: 40px;
      height: 3px;
      margin: 13px 0 15px;
      border-radius: 2px;
      background: var(--color-mint);
    }

    .cert-lead {
      font-size: 12.5px;
      color: var(--color-muted);
    }
    .cert-name {
      margin-top: 4px;
      font-family: var(--font-kufi);
      font-size: 21px;
      font-weight: 700;
      line-height: 1.5;
      color: var(--color-ink);
      overflow-wrap: anywhere;
    }
    .cert-course {
      margin-top: 4px;
      font-family: var(--font-kufi);
      font-size: 15px;
      font-weight: 700;
      line-height: 1.6;
      color: var(--color-plum);
      overflow-wrap: anywhere;
    }
    .cert-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 9px;
      font-size: 11px;
      color: var(--color-muted);
    }
    .cert-verify {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 18px;
      font-size: 10.5px;
      color: var(--color-muted);
    }
    .cert-verify-line {
      flex: none;
      width: 26px;
      height: 1px;
      background: var(--color-line);
    }

    .cert-foot {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 8px;
      margin-top: 24px;
    }
    .cert-sig {
      display: flex;
      flex: 1 1 0;
      flex-direction: column;
      min-width: 0;
    }
    .cert-sigline {
      height: 1px;
      margin-bottom: 7px;
      background: var(--color-line);
    }
    .cert-signame {
      font-family: 'Aref Ruqaa', serif;
      font-size: 15px;
      line-height: 1.6;
      color: #4a1a60;
      overflow-wrap: anywhere;
    }
    .cert-sigplat {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 13px;
      font-weight: 800;
      color: #4a1a60;
    }
    .cert-sigrole {
      margin-top: 2px;
      font-size: 9.5px;
      color: var(--color-muted);
    }
    .cert-seal {
      flex: none;
      width: 54px;
      height: 54px;
    }
    .cert-number {
      margin-top: 16px;
      font-size: 10.5px;
      color: var(--color-muted);
    }

    /* من 800px وطالع: عمودين زي التصميم */
    @media (min-width: 800px) {
      .cert-sheet {
        flex-direction: row;
        aspect-ratio: 1122 / 793;
        min-height: 520px;
      }
      .cert-art {
        width: 40%;
        padding: 0;
        border-bottom: 0;
        border-inline-start: 1px solid #e7dccc;
      }
      .cert-art-word {
        position: absolute;
        bottom: 26px;
        left: 0;
        right: 0;
        display: block;
        text-align: center;
        font-family: 'Plus Jakarta Sans', sans-serif;
        font-size: 22px;
        font-weight: 800;
        letter-spacing: -0.4px;
        color: #4a1a60;
      }
      .cert-art img {
        width: 100%;
        max-width: none;
      }
      .cert-body {
        width: 60%;
        padding: 34px 40px 30px;
      }
      .cert-brand img {
        width: 38px;
        height: 38px;
      }
      .cert-brand span {
        font-size: 21px;
      }
      .cert-eyebrow {
        margin-top: 30px;
        font-size: 9.5px;
      }
      .cert-title {
        font-size: 40px;
      }
      .cert-lead {
        font-size: 13px;
      }
      .cert-name {
        font-size: 27px;
      }
      .cert-course {
        font-size: 18px;
      }
      .cert-meta {
        font-size: 12px;
      }
      .cert-verify {
        margin-top: 26px;
        font-size: 11px;
      }
      .cert-foot {
        margin-top: auto;
        padding-top: 34px;
      }
      .cert-signame {
        font-size: 21px;
      }
      .cert-seal {
        width: 82px;
        height: 82px;
      }
      .cert-number {
        margin-top: 20px;
        font-size: 11px;
      }
    }

    /* الطباعة: ورقة A4 بالعرض زي الملف اللي بينزل من السيرفر */
    @media print {
      @page {
        size: A4 landscape;
        margin: 0;
      }
      .cert-stage {
        margin: 0;
        padding: 0;
        border: 0;
        background: none;
      }
      .cert-sheet {
        border: 0;
        border-radius: 0;
        box-shadow: none;
      }
    }
  `,
})
export class CertificateView implements OnInit {
  private route = inject(ActivatedRoute);
  private certificates = inject(CertificateService);

  certificate = signal<CertificateDetails | null>(null);
  loading = signal(true);
  errorText = signal('');

  downloading = signal(false);
  downloadError = signal('');

  // the copy button next to the number
  copied = signal(false);

  // saves the designed PDF from the server
  download(id: number) {
    this.downloading.set(true);
    this.downloadError.set('');
    this.certificates.pdf(id).subscribe({
      next: () => this.downloading.set(false),
      error: () => {
        this.downloading.set(false);
        this.downloadError.set('مقدرناش ننزّل الملف. جرّب تاني بعد شوية.');
      },
    });
  }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.loading.set(false);
      this.errorText.set('الشهادة مش موجودة.');
      return;
    }
    this.certificates.one(id).subscribe({
      next: (certificate) => {
        this.certificate.set(certificate);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        // 401 means it belongs to someone else, 404 means there is no such certificate
        this.errorText.set(
          err.status === 401 || err.status === 404
            ? 'الشهادة دي مش موجودة أو مش بتاعتك.'
            : 'حصلت مشكلة، جرّب تاني بعد شوية.',
        );
      },
    });
  }

  print() {
    window.print();
  }

  // Copies the number so he can send it to whoever asks for it.
  async copyNumber(number: string) {
    try {
      await navigator.clipboard.writeText(number);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      // the browser refused the clipboard: the number is on the sheet to select by hand
    }
  }

  dateText(value: string): string {
    return new Date(value).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  }
}
