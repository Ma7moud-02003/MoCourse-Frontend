import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Public page (no login needed). Meta asks for this address ("User data deletion") when a Facebook app goes live.
@Component({
  selector: 'app-data-deletion',
  imports: [RouterLink],
  template: `
    <main class="mx-auto max-w-[720px] px-5 py-10 leading-[1.9]">
      <a routerLink="/" class="text-[14px] font-bold text-plum">MoCourse</a>
      <h1 class="mt-4 mb-6 text-[28px] font-bold">مسح بياناتك</h1>

      <p>تقدر تمسح حسابك وكل بياناتك بنفسك في أي وقت:</p>
      <ol class="my-4 list-decimal ps-6">
        <li>سجّل دخولك على MoCourse.</li>
        <li>افتح صفحة «حسابي».</li>
        <li>في آخر الصفحة اضغط «مسح حسابي» وأكّد (بالباسورد، أو بجوجل لو سجلت بجوجل).</li>
      </ol>
      <p>
        المسح نهائي، وبيمسح اسمك وإيميلك وتقدمك. لو مسحت التطبيق من إعدادات فيسبوك، احنا مش بنحتفظ
        بأي توكن من فيسبوك، فمفيش حاجة تانية متعلقة بفيسبوك نمسحها.
      </p>
      <p class="mt-4">
        المدرّس اللي عنده كورسات فيها طلبة محتاج يحذف أو ينقل الكورسات الأول. والحساب اللي عنده محاولات
        امتحان مينفعش يتحذف.
      </p>
      <p class="mt-6">
        <a routerLink="/privacy" class="font-bold text-plum">سياسة الخصوصية</a>
      </p>
    </main>
  `,
})
export class DataDeletion {}
