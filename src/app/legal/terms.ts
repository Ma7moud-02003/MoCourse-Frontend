import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Public page (no login needed). Meta asks for this address when a Facebook app goes live.
@Component({
  selector: 'app-terms',
  imports: [RouterLink],
  template: `
    <main class="mx-auto max-w-[720px] px-5 py-10 leading-[1.9]">
      <a routerLink="/" class="text-[14px] font-bold text-plum">MoCourse</a>
      <h1 class="mt-4 mb-6 text-[28px] font-bold">شروط الاستخدام</h1>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">المنصة</h2>
      <p>
        MoCourse منصة كورسات أونلاين. بتسجيلك واستخدامك للمنصة إنت موافق على الشروط دي.
      </p>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">حسابك</h2>
      <p>
        لازم تدخل بيانات صحيحة، وإنت المسؤول عن حسابك وعن أي حاجة بتحصل منه. مينفعش تشارك حسابك مع حد
        تاني. تقدر تسجل بإيميلك أو بجوجل أو فيسبوك.
      </p>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">المحتوى</h2>
      <p>
        الكورسات والمحتوى على المنصة ليهم أصحابهم. مينفعش تنسخهم أو تعيد نشرهم أو تبيعهم من غير إذن.
        المدرّس مسؤول عن المحتوى اللي بينزله ولازم يكون من حقه.
      </p>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">الاستخدام المسموح</h2>
      <p>
        مينفعش تستخدم المنصة في حاجة مخالفة للقانون، أو تحاول تدخل على حسابات تانية، أو تعطّل الخدمة.
        ممكن نوقف أي حساب بيخالف الشروط دي.
      </p>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">الخدمة</h2>
      <p>
        بنحاول تفضل المنصة شغالة طول الوقت، بس مبنضمنش إنها متقفش أو متتغيرش. ممكن نعدّل الشروط دي، وأي
        تعديل بيظهر في الصفحة دي.
      </p>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">بياناتك</h2>
      <p>
        إزاي بنتعامل مع بياناتك مكتوب في
        <a routerLink="/privacy" class="font-bold text-plum">سياسة الخصوصية</a>، وتقدر تمسح حسابك في أي
        وقت من صفحة «حسابي».
      </p>
    </main>
  `,
})
export class Terms {}
