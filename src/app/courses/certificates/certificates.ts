import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CertificateCheck,
  CertificateDetails,
  CertificateService,
  CertificateSummary,
} from '../../core/certificate.service';
import { errorMessage } from '../../core/error-message';
import { PageHero } from '../../shared/page-hero/page-hero';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';

// "شهاداتي": the certificates the student earned, a preview of the chosen one,
// and a box to check any certificate number.
@Component({
  selector: 'app-certificates',
  imports: [PageHero, AppHeader, AppFooter, RouterLink],
  templateUrl: './certificates.html',
  styles: `
    /* The certificate card: a printed surface with a foil edge, a soft wash in the
       corners and a tear-off stub that carries the number. */
    .cert-frame {
      --pad: 18px;
      position: relative;
      overflow: hidden;
      border-radius: 26px;
      padding: var(--pad) var(--pad) 0;
      border: 1px solid rgba(107, 45, 134, 0.12);
      background:
        radial-gradient(130% 100% at 100% 0%, #f3eaf9 0%, rgba(243, 234, 249, 0) 58%),
        radial-gradient(100% 80% at 0% 100%, #e9f8f2 0%, rgba(233, 248, 242, 0) 62%),
        #fff;
      box-shadow:
        inset 0 1px 0 #fff,
        0 1px 2px rgba(42, 22, 54, 0.05),
        0 16px 30px -22px rgba(74, 26, 96, 0.45),
        0 44px 70px -56px rgba(74, 26, 96, 0.5);
    }
    .cert-foil {
      position: absolute;
      inset-inline: 0;
      top: 0;
      height: 4px;
      background: linear-gradient(90deg, #2fb58c, #6b2d86 52%, #e5484d);
    }
    .cert-grain {
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0.5;
      mix-blend-mode: multiply;
      background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3'/><feColorMatrix type='saturate' values='0'/></filter><rect width='120' height='120' filter='url(%23n)' opacity='.06'/></svg>");
    }
    .cert-wordmark {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: -0.3px;
      color: var(--color-plum-deep);
    }
    .cert-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border-radius: 9999px;
      background: var(--color-mint-light);
      color: var(--color-mint);
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 700;
    }
    .cert-name {
      margin-top: 4px;
      font-family: var(--font-kufi);
      font-size: 25px;
      font-weight: 900;
      line-height: 1.45;
      color: var(--color-ink);
      overflow-wrap: anywhere;
    }
    .cert-course {
      display: inline-block;
      margin-top: 4px;
      max-width: 100%;
      font-family: var(--font-kufi);
      font-size: 15px;
      font-weight: 700;
      line-height: 1.7;
      color: var(--color-plum);
      overflow-wrap: anywhere;
    }
    /* the small facts under the course name: label over value, never a run-on line */
    .cert-facts {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 8px;
      margin-top: 18px;
      padding: 12px 6px 2px;
    }
    .cert-facts span {
      display: block;
      font-size: 10px;
      color: var(--color-muted);
    }
    .cert-facts b {
      display: block;
      margin-top: 1px;
      font-size: 11.5px;
      font-weight: 700;
      color: var(--color-ink);
      overflow-wrap: anywhere;
    }

    .cert-stub {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin: 18px calc(-1 * var(--pad)) 0;
      padding: 13px var(--pad) 15px;
      border-top: 1px dashed rgba(107, 45, 134, 0.3);
      background: rgba(255, 255, 255, 0.55);
    }
    /* the two half-circles that make the stub look torn off */
    .cert-stub::before,
    .cert-stub::after {
      content: '';
      position: absolute;
      top: -9px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: var(--color-bg);
    }
    .cert-stub::before {
      inset-inline-start: -9px;
    }
    .cert-stub::after {
      inset-inline-end: -9px;
    }
    .cert-stub-num {
      display: block;
      margin-top: 1px;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: var(--color-plum-deep);
    }
    .cert-copy {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border-radius: 9999px;
      border: 1px solid rgba(107, 45, 134, 0.25);
      background: #fff;
      padding: 6px 11px;
      font-size: 11.5px;
      font-weight: 700;
      color: var(--color-plum);
      cursor: pointer;
    }
    .cert-copy:hover {
      border-color: var(--color-plum);
    }

    /* one certificate in the list */
    .cert-pick {
      display: flex;
      width: 100%;
      align-items: center;
      gap: 10px;
      border-radius: 16px;
      border: 1px solid var(--color-line);
      background: #fff;
      padding: 9px 11px;
      text-align: start;
      cursor: pointer;
      transition:
        border-color 0.15s,
        box-shadow 0.15s;
    }
    .cert-pick:hover {
      border-color: rgba(107, 45, 134, 0.35);
    }
    .cert-pick-on {
      border-color: rgba(107, 45, 134, 0.45);
      box-shadow: 0 0 0 3px rgba(107, 45, 134, 0.08);
    }
    .cert-pick-thumb {
      flex: none;
      width: 30px;
      height: 38px;
      color: var(--color-plum);
    }
    .cert-pick-dot {
      flex: none;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 1.5px solid var(--color-line);
    }
    .cert-pick-on .cert-pick-dot {
      border-color: var(--color-mint);
      background: var(--color-mint);
      box-shadow: inset 0 0 0 3px #fff;
    }

    /* nothing earned yet */
    .cert-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      overflow: hidden;
      border-radius: 24px;
      border: 1px dashed var(--color-line);
      background: #fff;
      padding: 30px 22px;
      text-align: center;
    }
    .cert-empty-seal {
      width: 64px;
      height: 64px;
      color: var(--color-plum);
      opacity: 0.45;
    }

    @media (min-width: 800px) {
      .cert-frame {
        --pad: 26px;
      }
      .cert-name {
        font-size: 30px;
      }
      .cert-course {
        font-size: 17px;
      }
      .cert-facts {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        margin-top: 22px;
      }
      .cert-facts b {
        font-size: 12px;
      }
      .cert-stub-num {
        font-size: 14px;
      }
    }
  `,
})
export class Certificates implements OnInit {
  private certificates = inject(CertificateService);

  items = signal<CertificateSummary[]>([]);
  loading = signal(true);
  error = signal('');

  // the certificate shown in the big preview
  selectedId = signal(0);
  selected = signal<CertificateDetails | null>(null);

  // the "check a number" box
  checking = signal(false);
  checkResult = signal<CertificateCheck | null>(null);
  checkError = signal('');

  downloading = signal(false);
  downloadError = signal('');

  // the copy button under the number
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
    this.certificates.mine().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
        if (list.length > 0) this.select(list[0].id);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  // Show one certificate in the preview (the list only has a short version, so we ask for the full one).
  select(id: number) {
    this.selectedId.set(id);
    this.selected.set(null);
    this.certificates.one(id).subscribe({
      next: (c) => this.selected.set(c),
      error: () => {},
    });
  }

  // The "تحقق" button.
  check(number: string) {
    const text = number.trim();
    this.checkResult.set(null);
    this.checkError.set('');
    if (!text) {
      this.checkError.set('اكتب رقم الشهادة الأول.');
      return;
    }
    this.checking.set(true);
    this.certificates.verify(text).subscribe({
      next: (result) => {
        this.checkResult.set(result);
        this.checking.set(false);
      },
      error: (err) => {
        this.checkError.set(errorMessage(err));
        this.checking.set(false);
      },
    });
  }

  // Copies the number so he can send it to whoever asks for it.
  async copyNumber(number: string) {
    try {
      await navigator.clipboard.writeText(number);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      // the browser refused the clipboard: the number is on the screen to select by hand
    }
  }

  // 2026-11-27 -> "27 نوفمبر 2026"
  dateText(value: string): string {
    return new Date(value).toLocaleDateString('ar-EG-u-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
}
