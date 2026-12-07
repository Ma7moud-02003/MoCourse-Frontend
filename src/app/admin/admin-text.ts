import { HttpErrorResponse } from '@angular/common/http';
import { errorMessage } from '../core/error-message';

// Arabic words for the admin screens, and a clear sentence for each refusal the backend can give.

export function statusText(status: string): string {
  if (status === 'PAID') return 'مقبول';
  if (status === 'FAILED') return 'مرفوض';
  if (status === 'WAITING_APPROVAL') return 'مستني مراجعة';
  return 'لسه ما بعتش إيصال';
}

export function methodText(method: string | null): string {
  if (method === 'instapay') return 'إنستاباي';
  if (method === 'vodafonCach') return 'فودافون كاش';
  if (method === 'orangeCash') return 'أورنج كاش';
  if (method === 'bankAccount') return 'تحويل بنكي';
  return 'مش محدد';
}

export function roleText(role: string): string {
  switch (role.toLowerCase()) {
    case 'instructor':
      return 'مدرّس';
    case 'admin':
      return 'أدمن';
    case 'assistant':
      return 'مساعد';
    default:
      return 'طالب';
  }
}

export function levelText(level: string | null): string {
  const names: Record<string, string> = {
    prep_1: 'أولى إعدادي',
    prep_2: 'تانية إعدادي',
    prep_3: 'تالتة إعدادي',
    secondary_1: 'أولى ثانوي',
    secondary_2: 'تانية ثانوي',
    secondary_3: 'تالتة ثانوي',
  };
  return level ? (names[level] ?? level) : 'غير محدد';
}

export function dateText(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// What an admin action in the log means, in plain words.
export function actionText(action: string): string {
  const names: Record<string, string> = {
    'transfer.accept': 'قبل تحويل',
    'transfer.reject': 'رفض تحويل',
    'user.role': 'غيّر دور مستخدم',
    'user.suspend': 'أوقف حساب',
    'user.unsuspend': 'رجّع حساب',
    'user.delete': 'مسح حساب',
    'course.hide': 'خبّى كورس',
    'course.show': 'أظهر كورس',
    'course.delete': 'مسح كورس',
    'category.add': 'أضاف تصنيف',
    'category.rename': 'غيّر اسم تصنيف',
    'category.delete': 'مسح تصنيف',
    'review.delete': 'مسح تقييم',
    'assistant.remove': 'شال مساعد',
    'feedback.reply': 'رد على رسالة مدرّس',
    'feedback.resolve': 'حلّ رسالة مدرّس',
  };
  return names[action] ?? action;
}

// The backend refuses some admin actions on purpose (for example suspending yourself). This turns
// its English reason into an Arabic one; anything else falls back to the general messages.
export function adminError(err: HttpErrorResponse): string {
  const raw = Array.isArray(err.error?.message) ? err.error.message.join(' ') : String(err.error?.message ?? '');
  const known: [string, string][] = [
    ['cannot change your own role', 'مينفعش تغيّر دور حسابك أنت.'],
    ['cannot suspend your own', 'مينفعش توقف حسابك أنت.'],
    ['cannot be suspended here', 'حساب الأدمن ما يتوقفش من هنا.'],
    ['cannot delete your own', 'مينفعش تمسح حسابك أنت.'],
    ['cannot be deleted here', 'حساب الأدمن ما يتمسحش من هنا.'],
    ['still has courses, so his role', 'المدرّس ده عنده كورسات، فمينفعش يتغيّر دوره.'],
    ['exam attempts', 'الحساب ده عليه محاولات امتحان، فمينفعش يتمسح.'],
    ['still has enrollments or courses', 'الحساب ده عليه اشتراكات أو كورسات، فمينفعش يتمسح. أوقفه بدل المسح.'],
    ['teacher is suspended', 'المدرّس موقوف، فكورساته هتفضل مخفية لحد ما ترجّعه.'],
    ['Courses still use this category', 'فيه كورسات لسه على التصنيف ده، فمينفعش يتمسح.'],
    ['Category already exists', 'التصنيف ده موجود قبل كده.'],
    ['Only purchases waiting for approval', 'التحويل ده اتراجع قبل كده.'],
    ['Students already attempted an exam', 'طلاب دخلوا امتحان في الكورس ده، فمينفعش يتمسح.'],
    ['linked records', 'الكورس عليه طلاب أو بيانات مرتبطة، فمينفعش يتمسح.'],
  ];
  for (const [part, text] of known) if (raw.includes(part)) return text;
  if (err.status === 401 || err.status === 403) return 'الصفحة دي للأدمن بس.';
  return errorMessage(err);
}
