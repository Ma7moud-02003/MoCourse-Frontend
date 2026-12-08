import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppFooter } from '../layout/app-footer/app-footer';

// Public page (no login needed): how a user deletes his account and data, in the same words
// the backend enforces (a password or a fresh Google confirmation; refused while the account
// has exam attempts, enrollments, or courses).
@Component({
  selector: 'app-data-deletion',
  imports: [RouterLink, AppFooter],
  template: `
    <div class="flex min-h-dvh flex-col">
      <main class="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 leading-[1.9]">
        <a routerLink="/" class="text-[14px] font-bold text-plum">MoCourse</a>
        <h1 class="mt-4 mb-1 text-[28px] font-bold">مسح بياناتك</h1>
        <p class="mb-6 text-[13px] text-muted">آخر تحديث: [تاريخ آخر تحديث]</p>

        <h2 class="mt-6 mb-2 text-[18px] font-bold">امسح حسابك بنفسك</h2>
        <ol class="my-4 list-decimal space-y-1 ps-6">
          <li>سجّل دخولك على MoCourse.</li>
          <li>افتح صفحة «حسابي».</li>
          <li>في آخر الصفحة اضغط «مسح حسابي» وأكّد.</li>
          <li>
            التأكيد بكلمة السر، أو بحساب جوجل لو سجلت بجوجل (بتسجل دخول بجوجل تاني عشان نتأكد إنك
            صاحب الحساب).
          </li>
        </ol>

        <h2 class="mt-6 mb-2 text-[18px] font-bold">إيه اللي بيتمسح</h2>
        <p>
          بيانات حسابك (الاسم، الإيميل، كلمة السر المشفرة، الصورة)، وتقدّمك في الدروس، وإشعاراتك،
          ومراجعاتك، ورسايلك، وبيانات صفحتك العامة لو كنت مدرّس. المسح نهائي ومش ممكن الرجوع فيه.
        </p>

        <h2 class="mt-6 mb-2 text-[18px] font-bold">إمتى الحذف بيتوقف</h2>
        <p>فيه حالات بنرفض فيها الحذف من المنصة، وكلها مرتبطة بحقوق ناس تانية أو بنتايج مسجلة:</p>
        <ul class="mt-2 list-disc space-y-1 ps-6">
          <li>
            حساب عليه محاولات امتحان: النتايج والإجابات مسجلة، وحذف الحساب بيمسحها، فبنمنع الحذف.
          </li>
          <li>
            حساب مدرّس لسه عنده كورسات فيها طلبة مشتركين: لازم ينقل الكورسات أو يحذفها الأول، عشان
            الطلبة اللي دفعوا ميتقطعش عنهم المحتوى.
          </li>
          <li>حساب لسه عنده اشتراكات مسجلة في كورسات.</li>
        </ul>
        <p class="mt-3">
          في الحالات دي، كلّمنا من <span dir="ltr">mocourseplatform@gmail.com</span> أو من صفحة
          <a routerLink="/contact" class="font-bold text-plum">تواصل معنا</a>، وبنشوف الطلب.
        </p>

        <h2 class="mt-6 mb-2 text-[18px] font-bold">حاجات بتفضل بعد الحذف</h2>
        <p>
          بيانات حسابك (الاسم والإيميل وكلمة السر والصورة والتقدّم والمراجعات والرسايل) بتتمسح خلال
          ٢٠ يوم من الحذف.
        </p>
        <p class="mt-3">
          سجلات المدفوعات والتحويلات (المبلغ، طريقة الدفع، رقم العملية، وصورة إثبات التحويل) بتفضل ٥
          سنين بعد الحذف لأنها سجلات محاسبية مطلوبة قانونًا، وبعدها بتتمسح هي كمان.
        </p>

        <h2 class="mt-6 mb-2 text-[18px] font-bold">لو عندك حساب بجوجل</h2>
        <p>
          لو سجلت بحساب جوجل، إحنا مش بنحتفظ بأي توكن أو بيانات وصول لحسابك عند جوجل، فمفيش حاجة
          إضافية نمسحها من ناحية جوجل. حذف حساب MoCourse بيمسح اللي عندنا بس.
        </p>

        <p class="mt-8 text-[13px] text-muted">
          تفاصيل أكتر عن البيانات وحقوقك في
          <a routerLink="/privacy" class="font-bold text-plum">سياسة الخصوصية</a>.
        </p>
      </main>
      <app-footer />
    </div>
  `,
})
export class DataDeletion {}
