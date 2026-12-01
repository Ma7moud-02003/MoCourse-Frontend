import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppFooter } from '../layout/app-footer/app-footer';

// Public page (no login needed): what the platform is and who it is for.
@Component({
  selector: 'app-about',
  imports: [RouterLink, AppFooter],
  template: `
    <div class="flex min-h-dvh flex-col">
      <main class="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 leading-[1.9]">
        <a routerLink="/" class="text-[14px] font-bold text-plum">MoCourse</a>
        <h1 class="mt-4 mb-6 text-[28px] font-bold">عن المنصة</h1>

        <p>
          MoCourse منصة كورسات أونلاين للمدرّسين والطلاب في مصر. الفكرة بسيطة: المدرّس يشرح دروسه في مكان
          واحد منظّم من غير ما يحتاج يبني موقع لوحده، والطالب يذاكر ويتابع تقدّمه من أي مكان.
        </p>

        <h2 class="mt-6 mb-2 text-[18px] font-bold">لمين المنصة؟</h2>
        <p>
          عملناها في الأساس لمدرّسين المواد الدراسية، زي الرياضيات والفيزياء والكيمياء والكمبيوتر، وللطلاب
          من أولى إعدادي لحد تالتة ثانوي. وفيها كمان مكان لكورسات المهارات زي البرمجة واللغات.
        </p>

        <h2 class="mt-6 mb-2 text-[18px] font-bold">إيه اللي هتلاقيه؟</h2>
        <ul class="list-disc space-y-1 ps-6">
          <li>كورسات مقسّمة لأقسام ودروس فيديو، وممكن يكون فيها ملفات PDF.</li>
          <li>امتحانات بوقت محدد لكل طالب، والتصحيح بيتم تلقائي.</li>
          <li>متابعة تقدّمك في كل كورس، وبتكمّل من آخر مكان وقفت عنده.</li>
          <li>شهادة رقمية برقم تحقق لما تخلّص الكورس.</li>
          <li>إشعارات لما حاجة تحصل في كورساتك أو طلباتك.</li>
        </ul>

        <h2 class="mt-6 mb-2 text-[18px] font-bold">الاشتراك والدفع</h2>
        <p>
          بتطلب الاشتراك في الكورس، وتحوّل المبلغ على الرقم اللي المدرّس كاتبه (محفظة أو إنستاباي أو حساب
          بنكي)، وتبعت صورة التحويل. المدرّس بيراجعها ويقبلك في الكورس.
        </p>

        <h2 class="mt-6 mb-2 text-[18px] font-bold">للمدرّسين</h2>
        <p>
          تقدر تعمل كورساتك وتنزّل الدروس وتحط الامتحانات وتتابع طلابك وتحويلاتك، وتضيف مساعد يراجع
          التحويلات معاك. لو عندك مشكلة أو اقتراح تقدر تبعته للإدارة من صفحة
          <a routerLink="/help" class="font-bold text-plum">المساعدة</a>.
        </p>

        <p class="mt-8">
          عايز تتواصل معانا؟ <a routerLink="/contact" class="font-bold text-plum">تواصل معنا</a>.
        </p>
      </main>
      <app-footer />
    </div>
  `,
})
export class About {}
