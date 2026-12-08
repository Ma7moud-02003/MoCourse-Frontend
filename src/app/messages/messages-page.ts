import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { realAvatar } from '../core/avatar';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/error-message';
import {
  ChatMessage,
  ChatThread,
  ConversationSummary,
  MessageService,
  MyTeacher,
} from '../core/message.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';

// "الرسائل": a student and his teacher talking inside the platform.
// One page for both sides: the list of conversations on one side, the open one on the other.
// Text only. A student can write only to a teacher he has a course with.
@Component({
  selector: 'app-messages',
  imports: [RouterLink, AppHeader, AppFooter],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[1040px] flex-1 px-4 pb-16 sm:px-5">
        <div class="mt-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 class="text-[24px] font-bold">الرسائل</h1>
            <p class="mt-1 text-[13.5px] text-muted">
              {{ isStudent() ? 'كلّم مدرّسك اللي بتدرس معاه.' : 'رسايل طلابك، وردّك بيوصلهم هنا.' }}
            </p>
          </div>
          @if (activeId()) {
            <a
              routerLink="/messages"
              class="rounded-full border border-line bg-white px-4 py-2 text-[13px] font-semibold text-muted transition-colors hover:text-plum"
            >
              كل المحادثات
            </a>
          }
        </div>

        @if (listError()) {
          <p class="mt-4 rounded-xl bg-alert-bg px-4 py-3 text-[13px] leading-7 text-alert-ink">{{ listError() }}</p>
        }

        <div class="mt-4 grid gap-4 md:grid-cols-[320px_1fr]">
          <!-- ===== The conversations ===== -->
          <section
            [class]="activeId() ? 'hidden md:block' : 'block'"
            class="rounded-[22px] border border-line bg-white p-2"
            aria-label="المحادثات"
          >
            @if (loadingList()) {
              <p class="p-4 text-[13.5px] text-muted">بنجيب المحادثات...</p>
            } @else if (conversations().length === 0) {
              <p class="p-4 text-[13.5px] leading-7 text-muted">
                {{ isStudent() ? 'لسه مفيش محادثات. اختار مدرّس من تحت وابدأ.' : 'لسه مفيش رسايل من الطلاب.' }}
              </p>
            } @else {
              <ul>
                @for (c of conversations(); track c.id) {
                  <li>
                    <button
                      type="button"
                      (click)="open(c.id)"
                      [class]="
                        'mb-1 flex w-full cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2.5 text-start transition-colors ' +
                        (c.id === activeId() ? 'bg-[#efe6f5]' : 'hover:bg-bg')
                      "
                    >
                      @if (realAvatar(c.otherAvatar); as pic) {
                        <img [src]="pic" alt="" class="size-11 shrink-0 rounded-full object-cover" />
                      } @else {
                        <span
                          aria-hidden="true"
                          class="grid size-11 shrink-0 place-items-center rounded-full bg-art text-[15px] font-bold text-plum"
                        >
                          {{ (c.otherName || '؟').charAt(0) }}
                        </span>
                      }
                      <span class="min-w-0 flex-1">
                        <span class="flex items-center justify-between gap-2">
                          <span class="truncate text-[14px] font-semibold">{{ c.otherName || 'حساب محذوف' }}</span>
                          <span class="shrink-0 text-[11.5px] text-muted">{{ when(c.lastMessageAt) }}</span>
                        </span>
                        <span class="mt-0.5 flex items-center justify-between gap-2">
                          <span class="truncate text-[12.5px] text-muted">{{
                            c.lastMessage || 'لسه مفيش رسايل'
                          }}</span>
                          @if (c.unreadCount > 0) {
                            <span
                              class="shrink-0 rounded-full bg-coral px-1.5 text-[11px] font-bold leading-[18px] text-white"
                              [attr.aria-label]="c.unreadCount + ' رسالة جديدة'"
                            >
                              {{ c.unreadCount > 9 ? '9+' : c.unreadCount }}
                            </span>
                          }
                        </span>
                      </span>
                    </button>
                  </li>
                }
              </ul>
            }
          </section>

          <!-- ===== The open conversation ===== -->
          <section
            [class]="activeId() ? 'flex' : 'hidden md:flex'"
            class="min-h-[420px] flex-col overflow-hidden rounded-[22px] border border-line bg-white"
            aria-label="المحادثة"
          >
            @if (!activeId()) {
              <div class="grid flex-1 place-items-center px-6 py-16 text-center">
                <p class="text-[14px] leading-7 text-muted">
                  اختار محادثة من القائمة.<br />
                  {{ isStudent() ? 'ولو لسه مفيش، ابدأ محادثة مع مدرّس من تحت.' : '' }}
                </p>
              </div>
            } @else if (loadingThread()) {
              <p class="p-6 text-[13.5px] text-muted">بنجيب الرسايل...</p>
            } @else if (threadError()) {
              <div class="p-6">
                <p class="rounded-xl bg-alert-bg px-4 py-3 text-[13px] leading-7 text-alert-ink">{{ threadError() }}</p>
              </div>
            } @else {
              <!-- who you are talking to -->
              <div class="flex items-center gap-3 border-b border-line px-4 py-3">
                <a
                  [routerLink]="activeId() ? '/messages' : '/messages'"
                  class="grid size-9 place-items-center rounded-full border border-line text-muted md:hidden"
                  aria-label="رجوع"
                >
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M15 6l-6 6 6 6" />
                  </svg>
                </a>
                @if (realAvatar(thread()?.otherAvatar ?? null); as pic) {
                  <img [src]="pic" alt="" class="size-9 rounded-full object-cover" />
                } @else {
                  <span
                    aria-hidden="true"
                    class="grid size-9 place-items-center rounded-full bg-art text-[13px] font-bold text-plum"
                  >
                    {{ (thread()?.otherName || '؟').charAt(0) }}
                  </span>
                }
                <p class="text-[14.5px] font-semibold">{{ thread()?.otherName || 'حساب محذوف' }}</p>
              </div>

              <!-- the messages -->
              <div #scroller class="flex-1 space-y-2 overflow-y-auto bg-bg/50 px-3 py-4">
                @if (hasMore()) {
                  <button
                    type="button"
                    (click)="older()"
                    class="mx-auto block cursor-pointer rounded-full border border-line bg-white px-4 py-1.5 text-[12.5px] font-medium text-muted"
                  >
                    {{ loadingOlder() ? 'بنجيب...' : 'الرسايل الأقدم' }}
                  </button>
                }
                @for (m of messages(); track m.id) {
                  <div [class]="'flex ' + (m.senderId === myId() ? 'justify-end' : 'justify-start')">
                    <div
                      [class]="
                        'max-w-[85%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-7 sm:max-w-[70%] ' +
                        (m.senderId === myId()
                          ? 'rounded-ee-md bg-plum text-white'
                          : 'rounded-es-md border border-line bg-white text-ink')
                      "
                    >
                      <p class="whitespace-pre-line break-words" dir="auto">{{ m.body }}</p>
                      <p
                        [class]="
                          'mt-1 text-[10.5px] ' + (m.senderId === myId() ? 'text-white/70' : 'text-muted')
                        "
                      >
                        {{ when(m.createdAt) }}
                      </p>
                    </div>
                  </div>
                }
              </div>

              <!-- writing -->
              <form class="border-t border-line p-2.5" (submit)="$event.preventDefault(); send()">
                <div class="flex items-end gap-2">
                  <textarea
                    rows="1"
                    maxlength="2000"
                    [value]="draft()"
                    (input)="draft.set($any($event.target).value)"
                    (keydown.enter)="onEnter($event)"
                    placeholder="اكتب رسالتك..."
                    class="max-h-32 min-h-[42px] flex-1 resize-y rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] leading-6 outline-none focus:border-plum"
                  ></textarea>
                  <button
                    type="submit"
                    [disabled]="!canSend()"
                    class="cursor-pointer rounded-xl bg-plum px-5 py-2.5 text-[13.5px] font-semibold text-white disabled:cursor-default disabled:opacity-50"
                  >
                    {{ sending() ? '...' : 'ابعت' }}
                  </button>
                </div>
              </form>
            }
          </section>
        </div>

        <!-- a student: start with one of his teachers -->
        @if (isStudent() && newTeachers().length) {
          <section class="mt-5 rounded-[22px] border border-line bg-white p-4">
            <h2 class="text-[16px] font-bold">ابدأ محادثة</h2>
            <p class="mt-1 text-[13px] text-muted">المدرّسين اللي عندك كورس معاهم.</p>
            <ul class="mt-3 space-y-2">
              @for (t of newTeachers(); track t.id) {
                <li class="flex items-center justify-between gap-3 rounded-2xl bg-bg px-3 py-2.5">
                  <span class="flex min-w-0 items-center gap-2.5">
                    @if (realAvatar(t.avatar); as pic) {
                      <img [src]="pic" alt="" class="size-9 rounded-full object-cover" />
                    } @else {
                      <span
                        aria-hidden="true"
                        class="grid size-9 place-items-center rounded-full bg-art text-[13px] font-bold text-plum"
                      >
                        {{ (t.fullName || '؟').charAt(0) }}
                      </span>
                    }
                    <span class="truncate text-[13.5px] font-semibold">{{ t.fullName }}</span>
                  </span>
                  <button
                    type="button"
                    [disabled]="startingId() === t.id"
                    (click)="startWith(t)"
                    class="cursor-pointer rounded-xl border border-plum px-4 py-1.5 text-[13px] font-semibold text-plum disabled:opacity-50"
                  >
                    {{ startingId() === t.id ? '...' : 'راسله' }}
                  </button>
                </li>
              }
            </ul>
          </section>
        }
      </main>
      <app-footer />
    </div>
  `,
})
export class MessagesPage implements OnInit, OnDestroy {
  private service = inject(MessageService);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  readonly realAvatar = realAvatar;

  conversations = signal<ConversationSummary[]>([]);
  loadingList = signal(true);
  listError = signal('');

  activeId = signal<number | null>(null);
  thread = signal<ChatThread | null>(null);
  messages = signal<ChatMessage[]>([]);
  loadingThread = signal(false);
  loadingOlder = signal(false);
  threadError = signal('');
  page = signal(1);
  hasMore = signal(false);

  draft = signal('');
  sending = signal(false);

  myTeachers = signal<MyTeacher[]>([]);
  startingId = signal<number | null>(null);

  // the teachers he has no conversation with yet (the "start" list)
  newTeachers = computed(() => this.myTeachers().filter((t) => !t.conversationId));

  // who I am in the open conversation, so my own messages sit on my side
  myId = computed(() => {
    const t = this.thread();
    if (!t) return null;
    return t.iAmStudent ? t.studentId : t.teacherId;
  });

  private scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private poll?: ReturnType<typeof setInterval>;

  isStudent() {
    return (this.auth.role() ?? '').toLowerCase() === 'student';
  }

  ngOnInit() {
    this.service.refreshUnread();
    this.loadConversations();
    if (this.isStudent()) this.loadTeachers();

    // /messages opens the list, /messages/5 opens that conversation (also from a notification)
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (id) {
        this.openThread(id);
      } else {
        this.activeId.set(null);
        this.thread.set(null);
        this.messages.set([]);
      }
    });

    // a light check for new messages while the page is open (never on a hidden tab)
    this.poll = setInterval(() => {
      if (document.hidden) return;
      this.loadConversations(true);
      const open = this.activeId();
      if (open) this.openThread(open, true);
      this.service.refreshUnread();
    }, 20000);
  }

  ngOnDestroy() {
    if (this.poll) clearInterval(this.poll);
  }

  private loadConversations(silent = false) {
    if (!silent) this.loadingList.set(true);
    this.service.conversations().subscribe({
      next: (res) => {
        this.conversations.set(res.items);
        this.loadingList.set(false);
        this.listError.set('');
      },
      error: (err: HttpErrorResponse) => {
        this.loadingList.set(false);
        if (!silent) this.listError.set(this.message(err));
      },
    });
  }

  private loadTeachers() {
    this.service.myTeachers().subscribe({
      next: (res) => this.myTeachers.set(res.items),
      error: () => undefined,
    });
  }

  // opening a conversation also puts its address in the bar, so a refresh keeps it open
  open(id: number) {
    this.router.navigate(['/messages', id]);
  }

  private openThread(id: number, silent = false) {
    this.activeId.set(id);
    if (!silent) {
      this.loadingThread.set(true);
      this.threadError.set('');
      this.page.set(1);
      this.messages.set([]);
    }
    this.service.thread(id, 1).subscribe({
      next: (res) => {
        this.thread.set(res.conversation);
        if (!silent || this.page() === 1) this.messages.set(res.items);
        this.hasMore.set(res.totalPages > this.page());
        this.loadingThread.set(false);
        if (!silent) {
          this.scrollToEnd();
          this.service.refreshUnread();
          this.loadConversations(true);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.loadingThread.set(false);
        this.threadError.set(this.message(err));
      },
    });
  }

  older() {
    const id = this.activeId();
    if (!id || this.loadingOlder()) return;
    const next = this.page() + 1;
    this.loadingOlder.set(true);
    this.service.thread(id, next).subscribe({
      next: (res) => {
        this.messages.update((list) => [...res.items, ...list]);
        this.page.set(next);
        this.hasMore.set(next < res.totalPages);
        this.loadingOlder.set(false);
      },
      error: () => this.loadingOlder.set(false),
    });
  }

  canSend() {
    return !this.sending() && this.draft().trim().length > 0;
  }

  // Enter sends, Shift+Enter starts a new line
  onEnter(event: Event) {
    const key = event as KeyboardEvent;
    if (key.shiftKey) return;
    event.preventDefault();
    this.send();
  }

  send() {
    const id = this.activeId();
    const text = this.draft().trim();
    if (!id || !text || this.sending()) return;
    this.sending.set(true);
    this.service.send(id, text).subscribe({
      next: (m) => {
        this.sending.set(false);
        this.draft.set('');
        this.messages.update((list) => [...list, m]);
        this.scrollToEnd();
        this.loadConversations(true);
      },
      error: (err: HttpErrorResponse) => {
        this.sending.set(false);
        this.toast.error(this.message(err));
      },
    });
  }

  startWith(teacher: MyTeacher) {
    this.startingId.set(teacher.id);
    this.service.start(teacher.id).subscribe({
      next: (conversation) => {
        this.startingId.set(null);
        this.loadConversations(true);
        this.loadTeachers();
        this.router.navigate(['/messages', conversation.id]);
      },
      error: (err: HttpErrorResponse) => {
        this.startingId.set(null);
        this.toast.error(this.message(err));
      },
    });
  }

  // "النهارده 3:20 م" for today, otherwise the day
  when(iso: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    const today = new Date();
    const sameDay =
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate();
    if (sameDay) {
      return date.toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
    }
    return date.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' });
  }

  private scrollToEnd() {
    setTimeout(() => {
      const el = this.scroller()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 0);
  }

  private message(err: HttpErrorResponse): string {
    if (err.status === 403) return 'تقدر تراسل مدرّس بعد ما تشترك في كورس من كورساته.';
    if (err.status === 404) return 'المحادثة مش موجودة.';
    return errorMessage(err);
  }
}
