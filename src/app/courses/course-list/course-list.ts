import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime } from 'rxjs';
import { realAvatar } from '../../core/avatar';
import {
  COURSE_LEVELS,
  CourseCard,
  CourseLevel,
  CourseService,
  TeacherCard,
} from '../../core/course.service';
import {
  finalPrice,
  hasDiscount,
  isNew,
  priceText,
} from '../../core/course-display';
import { errorMessage } from '../../core/error-message';
import { AuthService } from '../../core/auth.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PublicHeader } from '../../layout/public-header/public-header';

// How many cards we ask for at a time (the backend's default is 10, we like 9: 3 rows of 3).
const PAGE_SIZE = 9;

// The filter buttons at the top. The empty value means "no filter".
const LEVELS: { value: CourseLevel | ''; label: string }[] = [
  { value: '', label: 'الكل' },
  ...COURSE_LEVELS,
];

// The price slider goes from 0 to this number. At the top end it means "no upper limit".
export const PRICE_TOP = 1000;

@Component({
  selector: 'app-course-list',
  imports: [AppHeader, PublicHeader, AppFooter, RouterLink],
  styleUrl: './course-list.css',
  templateUrl: './course-list.html',
})
export class CourseList implements OnInit {
  private courseService = inject(CourseService);
  // the template picks the top bar: the full one when logged in, the visitor one otherwise
  readonly auth = inject(AuthService);
  private router = inject(Router);
  readonly realAvatar = realAvatar;

  readonly levels = LEVELS;
  readonly priceText = priceText;
  readonly finalPrice = finalPrice;
  readonly hasDiscount = hasDiscount;
  readonly isNew = isNew;

  // What the user chose (this is what we send to the server)
  search = signal('');
  level = signal<CourseLevel | ''>('');
  page = signal(1);
  minPrice = signal(0);
  maxPrice = signal(PRICE_TOP);
  readonly priceTop = PRICE_TOP;

  // the teachers row above the courses: a bonus, the page works without it
  teachers = signal<TeacherCard[]>([]);
  // the price slider stays folded behind its chip, so the filters keep one short line
  priceOpen = signal(false);
  // the grade menu
  levelOpen = signal(false);
  levelLabel = computed(() => this.levels.find((l) => l.value === this.level())?.label ?? '');

  // What came back from the server
  items = signal<CourseCard[]>([]);
  total = signal(0);
  totalPages = signal(0);

  // The three states the page can be in
  loading = signal(true);
  error = signal('');

  // The teachers row follows the search box: typing a teacher's name (or his subject)
  // keeps only the teachers that match, so the same box finds a course or a teacher.
  shownTeachers = computed(() => {
    const text = this.search().trim().toLowerCase();
    const list = this.teachers();
    if (!text) return list;
    return list.filter(
      (t) =>
        t.fullName.toLowerCase().includes(text) ||
        (t.subject ?? '').toLowerCase().includes(text),
    );
  });

  // Any filter is on? Used to show the "امسح الفلاتر" button in the empty state.
  priceIsSet = computed(() => this.minPrice() > 0 || this.maxPrice() < PRICE_TOP);
  hasFilters = computed(
    () =>
      this.search() !== '' ||
      this.level() !== '' ||
      this.priceIsSet(),
  );

  // Typing in the search box should not send a request for every letter.
  // We push the text here and wait 300ms of quiet before asking the server.
  private typing = new Subject<string>();

  // Every request gets a number. When an older answer arrives after a newer one,
  // we ignore it, so the grid never shows results for a search the user already changed.
  private lastRequest = 0;

  // Only for the grey placeholder cards while loading
  readonly skeletons = [1, 2, 3, 4, 5, 6];

  constructor() {
    this.typing.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((text) => {
      this.search.set(text);
      this.page.set(1);
      this.load();
    });
  }

  ngOnInit() {
    // The teachers row is a bonus: without it the list still works.
    this.courseService.teachers().subscribe({
      next: (list) => this.teachers.set(list),
      error: () => {},
    });
    this.load();
  }

  // The one place that asks the backend for a page of courses.
  load() {
    const requestId = ++this.lastRequest;
    this.loading.set(true);
    this.error.set('');

    this.courseService
      .list({
        title: this.search(),
        level: this.level(),
        minPrice: this.minPrice(),
        // the top of the slider means "no limit", so we do not send it
        maxPrice: this.maxPrice() < PRICE_TOP ? this.maxPrice() : null,
        page: this.page(),
        limit: PAGE_SIZE,
      })
      .subscribe({
        next: (res) => {
          if (requestId !== this.lastRequest) return; // a newer request is on its way
          this.items.set(res.items);
          this.total.set(res.total);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          if (requestId !== this.lastRequest) return;
          // The token is old or wrong: send the student to the login page.
          // A visitor has no token, so a 401 there is a real answer and not a dead session.
          if (err.status === 401 && this.auth.isLoggedIn()) {
            this.auth.logout();
            return;
          }
          this.error.set(errorMessage(err));
          this.loading.set(false);
        },
      });
  }

  // The letter in the circle when the teacher has no photo: the first letter of the name,
  // not of a title like "أ." (the same rule as the teacher's public page).
  initial(name: string): string {
    const words = (name ?? '').trim().split(/\s+/);
    const word = words.find((w) => !/^[أدمإا]\.$/.test(w)) ?? words[0] ?? '';
    return word.charAt(0);
  }

  // The whole card is already a link, so the teacher name is a click handler (a link inside a link is not valid HTML).
  openTeacher(event: Event, slug: string) {
    event.preventDefault();
    event.stopPropagation();
    this.router.navigate(['/t', slug]);
  }

  onSearch(value: string) {
    this.typing.next(value);
  }

  // The search button: do not wait for the typing pause.
  searchNow(text: string) {
    this.search.set(text);
    this.page.set(1);
    this.load();
  }

  pickLevel(level: CourseLevel | '') {
    this.levelOpen.set(false);
    this.setLevel(level);
  }

  setLevel(level: CourseLevel | '') {
    this.level.set(level);
    this.page.set(1);
    this.load();
  }

  // The two slider handles. The min can never pass the max.
  setMin(value: number) {
    this.minPrice.set(Math.min(value, this.maxPrice()));
  }
  setMax(value: number) {
    this.maxPrice.set(Math.max(value, this.minPrice()));
  }

  // Called when he lets go of a handle: now we ask the server.
  applyPrice() {
    this.page.set(1);
    this.load();
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // "امسح الفلاتر" in the empty state
  clearFilters() {
    this.search.set('');
    this.level.set('');
    this.minPrice.set(0);
    this.maxPrice.set(PRICE_TOP);
    this.page.set(1);
    this.load();
  }
}
