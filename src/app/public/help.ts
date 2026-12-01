import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AppFooter } from '../layout/app-footer/app-footer';

// Public page (no login needed): answers to the common questions, and where a teacher
// sends a complaint or a suggestion.
@Component({
  selector: 'app-help',
  imports: [RouterLink, AppFooter],
  template: `
    <div class="flex min-h-dvh flex-col">
      <main class="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 leading-[1.9]">
        <a routerLink="/" class="text-[14px] font-bold text-plum">MoCourse</a>
        <h1 class="mt-4 mb-6 text-[28px] font-bold">المساعدة</h1>

        <h2 class="mb-2 text-[18px] font-bold">للطلاب</h2>
        <div class="space-y-2">
          @for (q of student; track q.q) {
            <details class="rounded-[14px] border border-line bg-white px-4 py-3">
              <summary class="cursor-pointer text-[14.5px] font-semibold">{{ q.q }}</summary>
              <p class="mt-2 text-[14px] text-muted">{{ q.a }}</p>
            </details>
          }
        </div>

        <h2 class="mt-8 mb-2 text-[18px] font-bold">للمدرّسين</h2>
        <div class="space-y-2">
          @for (q of teacher; track q.q) {
            <details class="rounded-[14px] border border-line bg-white px-4 py-3">
              <summary class="cursor-pointer text-[14.5px] font-semibold">{{ q.q }}</summary>
              <p class="mt-2 text-[14px] text-muted">{{ q.a }}</p>
            </details>
          }
        </div>

        <h2 class="mt-8 mb-2 text-[18px] font-bold">شكاوى واقتراحات</h2>
        <div class="rounded-[18px] border border-line bg-white p-4">
          @if (isTeacher()) {
            <p>عندك مشكلة أو فكرة؟ ابعتها للإدارة وهنرد عليك وهيجيلك إشعار.</p>
            <a
              routerLink="/teacher/feedback"
              class="mt-3 inline-block rounded-xl bg-plum px-5 py-2.5 text-[14px] font-semibold text-white"
              >ابعت شكوى أو اقتراح</a
            >
          } @else {
            <p>
              المدرّسين بيبعتوا الشكاوى والاقتراحات للإدارة من حسابهم: بعد تسجيل الدخول بتلاقيها في
              الإعدادات تحت «للإدارة». لو إنت طالب وعندك مشكلة، كلّم مدرّس الكورس أو
              <a routerLink="/contact" class="font-bold text-plum">تواصل معنا</a>.
            </p>
            @if (!auth.isLoggedIn()) {
              <a routerLink="/login" class="mt-3 inline-block text-[14px] font-bold text-plum underline">سجّل دخول</a>
            }
          }
        </div>

        <p class="mt-8">
          ملقيتش اللي بتدوّر عليه؟ <a routerLink="/contact" class="font-bold text-plum">تواصل معنا</a>.
        </p>
      </main>
      <app-footer />
    </div>
  `,
})
export class Help {
  auth = inject(AuthService);

  isTeacher() {
    return this.auth.isLoggedIn() && (this.auth.role() ?? '').toLowerCase() === 'instructor';
  }

  readonly student = [
    {
      q: 'إزاي أشترك في كورس؟',
      a: 'افتح الكورس واضغط اشتراك. هتلاقي رقم المدرّس اللي تحوّل عليه المبلغ، حوّل وارفع صورة التحويل، والمدرّس بيراجعها ويقبلك. هيجيلك إشعار لما تتقبل.',
    },
    {
      q: 'اشتركت وما اتقبلتش لسه، أعمل إيه؟',
      a: 'المدرّس لازم يراجع التحويل الأول. لو اتأخر كلّمه، ولو التحويل اترفض هتلاقي ده في صفحة الكورس وتقدر تبعت صورة تانية.',
    },
    {
      q: 'الامتحان بيشتغل إزاي؟',
      a: 'كل امتحان له ميعاد بداية ونهاية، ولما تدخله بيبدأ عدّاد وقتك. بتدخله مرة واحدة والتصحيح بيتم تلقائي.',
    },
    {
      q: 'إزاي أجيب الشهادة؟',
      a: 'لما تخلّص دروس الكورس بتظهر شهادتك في صفحة «شهاداتي»، وتقدر تطبعها أو تنزّلها PDF.',
    },
  ];

  readonly teacher = [
    {
      q: 'إزاي أعمل كورس؟',
      a: 'من صفحتك الرئيسية اضغط كورس جديد، واكتب بياناته وضيف الأقسام والدروس. الكورس بيفضل مسودة لحد ما تنشره.',
    },
    {
      q: 'فين أكتب أرقام الدفع؟',
      a: 'من الإعدادات، تحت «أرقام الدفع». الطالب بيشوف الرقم بتاع كورسك بس وقت الاشتراك.',
    },
    {
      q: 'ينفع حد يساعدني في مراجعة التحويلات؟',
      a: 'أيوه. من الإعدادات تحت «المساعدين» ضيف إيميل طالب مسجّل عندنا، وهو يراجع التحويلات ويشوف الطلاب بس.',
    },
  ];
}
