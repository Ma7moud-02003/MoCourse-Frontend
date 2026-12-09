import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../../core/error-message';
import { RedeemResult, SubscriptionCodeService } from '../../../core/subscription-code.service';

// "عندك كود اشتراك؟" — the small card under the join card on a course page.
// The teacher made the code for this student, so typing it opens the course without any transfer.
@Component({
  selector: 'app-course-code-redeem',
  imports: [RouterLink],
  templateUrl: './course-code-redeem.html',
})
export class CourseCodeRedeem {
  private codes = inject(SubscriptionCodeService);

  courseId = input.required<number>();

  open = signal(false);
  code = signal('');
  busy = signal(false);
  problem = signal('');
  done = signal<RedeemResult | null>(null);

  type(value: string) {
    // codes are capitals only, and a student may type spaces or a dash between the halves
    this.code.set(value.toUpperCase().replace(/[\s-]/g, '').slice(0, 8));
  }

  redeem() {
    const code = this.code().trim();
    if (code.length < 8) {
      this.problem.set('الكود ٨ حروف. راجع الكود وجرّب تاني.');
      return;
    }
    this.busy.set(true);
    this.problem.set('');
    this.codes.redeem(code).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.done.set(result);
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.problem.set(errorMessage(err));
      },
    });
  }
}
