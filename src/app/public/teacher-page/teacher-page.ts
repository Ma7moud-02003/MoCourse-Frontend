import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { realAvatar } from '../../core/avatar';
import { levelLabel } from '../../core/course.service';
import { PublicCourse, PublicTeacherPage, TeacherPageService } from '../../core/teacher-page.service';
import { facebookShareUrl, pageUrl, splitName, whatsappShareUrl } from '../../core/teacher-page';
import { whatsappLink } from '../../core/whatsapp';
import { VideoPlayer } from '../../shared/video-player/video-player';
import { ToastService } from '../../core/toast.service';
import { AppFooter } from '../../layout/app-footer/app-footer';

// The public page of one teacher (/t/<link name>). Opens without a login, so a teacher can
// post the link in a group: his photo, a short intro, the numbers, his published courses and what students said.
import { RichText } from '../../shared/rich-text/rich-text';

@Component({
  selector: 'app-public-teacher-page',
  imports: [RouterLink, DecimalPipe, AppFooter, RichText, VideoPlayer],
  templateUrl: './teacher-page.html',
  styleUrl: './teacher-page.css',
})
export class TeacherProfilePage implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(TeacherPageService);
  private toasts = inject(ToastService);
  private sanitizer = inject(DomSanitizer);
  readonly auth = inject(AuthService);

  readonly realAvatar = realAvatar;
  readonly levelLabel = levelLabel;

  data = signal<PublicTeacherPage | null>(null);
  loading = signal(true);
  notFound = signal(false);
  failed = signal(false);

  // the letter in the photo circle: the first letter of the name, not of a title like "أ."
  initial = computed(() => {
    const words = (this.data()?.teacher.fullName ?? '').trim().split(/\s+/);
    const word = words.find((w) => !/^[أدمإا]\.$/.test(w)) ?? words[0] ?? '';
    return word.charAt(0);
  });
  name = computed(() => splitName(this.data()?.teacher.fullName ?? ''));
  url = computed(() => pageUrl(window.location.origin, this.data()?.teacher.slug ?? ''));
  whatsapp = computed(() => whatsappShareUrl(this.url(), this.data()?.teacher.fullName ?? ''));
  facebook = computed(() => facebookShareUrl(this.url()));
  // "كلّمني على واتساب": a chat with the teacher himself, only when he put a number on his page
  contact = computed(() => whatsappLink(this.data()?.teacher.whatsapp, 'السلام عليكم، جاي من صفحتك على MoCourse'));
  trialFailed = signal(false);
  // An iframe src is a "resource URL": Angular throws NG0904 on a plain string there, which
  // would blank the rest of the page. The API already checks the link is a YouTube/Vimeo embed.
  introEmbed = computed<SafeResourceUrl | ''>(() => {
    const url = this.data()?.teacher.introVideo?.embedUrl;
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : '';
  });
  grades = computed(() => (this.data()?.grades ?? []).map((g) => levelLabel(g)).join(' · '));
  // the line under the name: what he teaches, and where
  tagline = computed(() => {
    const t = this.data()?.teacher;
    return [t?.subject ? `مدرس ${t.subject}` : '', t?.city ?? ''].filter(Boolean).join(' · ');
  });
  // the course students join most (shown with the ribbon), only when it is clearly ahead of zero
  topCourseId = computed(() => {
    const list = this.data()?.courses ?? [];
    const top = list.reduce<PublicCourse | null>((best, c) => (!best || c.students > best.students ? c : best), null);
    return top && top.students > 0 && list.length > 1 ? top.id : null;
  });

  ngOnInit() {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.api.show(slug).subscribe({
      next: (res) => {
        this.data.set(res);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 404) this.notFound.set(true);
        else this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  // The free lesson's description as one short line; the whole text stays out of the card.
  shortDescription(text: string | null): string {
    const line = (text ?? '').trim().replace(/\s+/g, ' ');
    return line.length > 160 ? line.slice(0, 158).trimEnd() + '…' : line;
  }

  finalPrice(c: PublicCourse): number {
    const d = c.discountPrice;
    return typeof d === 'number' && d > 0 && d < c.price ? d : c.price;
  }

  hasDiscount(c: PublicCourse): boolean {
    return this.finalPrice(c) !== c.price;
  }

  stars(rating: number): string {
    const full = Math.max(0, Math.min(5, Math.round(rating)));
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }

  // the big yellow button: one course goes straight to it, several scroll down to the list
  mainButtonLink(): string | null {
    const list = this.data()?.courses ?? [];
    return list.length === 1 ? `/courses/${list[0].id}` : null;
  }

  scrollToCourses() {
    document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async copyLink() {
    try {
      await navigator.clipboard.writeText(this.url());
      this.toasts.success('اتنسخ الرابط');
    } catch {
      this.toasts.error('مقدرناش ننسخ الرابط، انسخه من شريط العنوان.');
    }
  }
}
