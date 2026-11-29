import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Public page (no login needed). Meta asks for this address when a Facebook app goes live.
@Component({
  selector: 'app-privacy',
  imports: [RouterLink],
  template: `
    <main class="mx-auto max-w-[720px] px-5 py-10 leading-[1.9]">
      <a routerLink="/" class="text-[14px] font-bold text-plum">MoCourse</a>
      <h1 class="mt-4 mb-6 text-[28px] font-bold">سياسة الخصوصية</h1>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">إيه البيانات اللي بنحتفظ بيها</h2>
      <p>
        اسمك وإيميلك وكلمة السر (محفوظة مشفّرة ومحدش يقدر يقراها)، ونوع حسابك (طالب أو مدرّس)، وبيانات
        استخدامك جوه المنصة زي الكورسات اللي اشتركت فيها وتقدمك ونتايج الامتحانات.
      </p>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">تسجيل الدخول بجوجل أو فيسبوك</h2>
      <p>
        لو سجلت بجوجل أو فيسبوك بناخد منهم اسمك وإيميلك بس. مبنحفظش أي توكن منهم، ومبنقدرش نشوف باسوردك
        عندهم، ومبننشرش حاجة على حسابك، ومبنوصلش لأصحابك ولا لأي بيانات تانية.
      </p>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">إزاي بنستخدم بياناتك</h2>
      <p>
        بنستخدمها بس عشان نشغّل حسابك ونعرض كورساتك وتقدمك ونبعتلك كود تأكيد الإيميل. مبنبيعش بياناتك
        ومبنشاركها مع حد لأغراض إعلانات.
      </p>

      <h2 class="mt-6 mb-2 text-[18px] font-bold">مسح بياناتك</h2>
      <p>
        تقدر تمسح حسابك وبياناتك في أي وقت من صفحة «حسابي» داخل التطبيق. التفاصيل في
        <a routerLink="/data-deletion" class="font-bold text-plum">صفحة مسح البيانات</a>.
      </p>
    </main>
  `,
})
export class Privacy {}
