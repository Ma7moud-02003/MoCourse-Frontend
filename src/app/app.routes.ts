import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/auth.guard';
import { AuthService } from './core/auth.service';

// Where the bare address (/) sends you: the page for your role when you are logged in.
// A student goes to the courses page, a teacher to the teacher area, an admin to the admin area.
const homePage = () => inject(AuthService).home();

// Which URL shows which page. loadComponent = lazy loading:
// a page's code is downloaded only when someone opens it.
export const routes: Routes = [
  // The courses page is the first thing a student sees.
  { path: '', pathMatch: 'full', redirectTo: homePage },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login').then((m) => m.Login),
  },
  {
    // the demo entry: the demo teacher account, already typed in and one tap away
    path: 'demo',
    data: { demo: true },
    loadComponent: () => import('./auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/register/register').then((m) => m.Register),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./auth/reset-password/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'privacy',
    loadComponent: () => import('./legal/privacy').then((m) => m.Privacy),
  },
  {
    path: 'terms',
    loadComponent: () => import('./legal/terms').then((m) => m.Terms),
  },
  {
    // a teacher's public page: no login needed, so the link can be shared anywhere
    path: 't/:slug',
    loadComponent: () =>
      import('./public/teacher-page/teacher-page').then((m) => m.TeacherProfilePage),
  },
  {
    // the teacher edits what that page shows
    path: 'teacher/public-page',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/public-page/public-page').then((m) => m.PublicPageSettings),
  },
  {
    // public pages linked from the footer
    path: 'about',
    loadComponent: () => import('./public/about').then((m) => m.About),
  },
  {
    path: 'contact',
    loadComponent: () => import('./public/contact').then((m) => m.Contact),
  },
  {
    path: 'help',
    loadComponent: () => import('./public/help').then((m) => m.Help),
  },
  {
    path: 'data-deletion',
    loadComponent: () => import('./legal/data-deletion').then((m) => m.DataDeletion),
  },
  {
    // the 6-digit code from the confirmation email
    path: 'verify-email',
    loadComponent: () => import('./auth/verify-email/verify-email').then((m) => m.VerifyEmail),
  },
  {
    // the catalogue opens for everybody: a visitor sees the courses before he has an account
    path: 'courses',
    loadComponent: () => import('./courses/course-list/course-list').then((m) => m.CourseList),
  },
  {
    // the student's own overview: numbers, last courses, where to continue
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./courses/student-dashboard/student-dashboard').then((m) => m.StudentDashboard),
  },
  {
    // the courses a student joined and how far he got in each
    path: 'my-courses',
    canActivate: [authGuard],
    loadComponent: () => import('./courses/my-courses/my-courses').then((m) => m.MyCourses),
  },
  {
    // the certificates a student earned
    path: 'certificates',
    canActivate: [authGuard],
    loadComponent: () => import('./courses/certificates/certificates').then((m) => m.Certificates),
  },
  {
    // the badges a student earned from his grades and progress
    path: 'badges',
    canActivate: [authGuard],
    loadComponent: () => import('./courses/badges/badges').then((m) => m.Badges),
  },
  {
    // every note the student wrote on lessons
    path: 'my-notes',
    canActivate: [authGuard],
    loadComponent: () => import('./courses/my-notes/my-notes').then((m) => m.MyNotes),
  },
  {
    // one certificate, ready to print
    path: 'certificates/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./courses/certificate-view/certificate-view').then((m) => m.CertificateView),
  },
  {
    // the user's own account: photo, name, password
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./profile/profile').then((m) => m.ProfilePage),
  },
  {
    // the student's own reviews: edit, delete, write a new one
    path: 'my-reviews',
    canActivate: [authGuard],
    loadComponent: () => import('./my-reviews/my-reviews').then((m) => m.MyReviews),
  },
  {
    // a student writes to the admin: the same page the teacher's "للإدارة" opens
    path: 'feedback',
    canActivate: [authGuard],
    loadComponent: () => import('./feedback/feedback').then((m) => m.FeedbackPage),
  },
  {
    // messages between a student and his teacher (both sides use the same page)
    path: 'messages',
    canActivate: [authGuard],
    loadComponent: () => import('./messages/messages-page').then((m) => m.MessagesPage),
  },
  {
    // one conversation open, so a notification can lead straight to it
    path: 'messages/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./messages/messages-page').then((m) => m.MessagesPage),
  },
  {
    // the user's notifications (students and teachers)
    path: 'notifications',
    canActivate: [authGuard],
    loadComponent: () => import('./notifications/notifications').then((m) => m.Notifications),
  },
  {
    // one course: its details, its units and their prices. Public; the lessons themselves need an account.
    path: 'courses/:id',
    loadComponent: () =>
      import('./courses/course-details/course-details').then((m) => m.CourseDetailsPage),
  },
  {
    // the teacher area: where a teacher lands after login
    path: 'teacher',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/teacher-home').then((m) => m.TeacherHome),
  },
  {
    // the library: every book the teachers added
    path: 'books',
    canActivate: [authGuard],
    loadComponent: () => import('./books/library').then((m) => m.Library),
  },
  {
    // one book, read page by page on the phone
    path: 'books/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./books/book-reader').then((m) => m.BookReader),
  },
  {
    // the teacher's own books: add and delete
    path: 'teacher/books',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/teacher-books/teacher-books').then((m) => m.TeacherBooks),
  },
  {
    // أسئلة الطلبة: the questions students asked on his lessons, answered from one page
    path: 'teacher/community',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/community/community').then((m) => m.TeacherCommunity),
  },
  {
    // the join requests, one tab per status
    path: 'teacher/requests',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/requests/payment-requests').then((m) => m.PaymentRequests),
  },
  {
    // every transfer proof that arrived today, with the day's total
    path: 'teacher/transfers',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/transfers/today-transfers').then((m) => m.TodayTransfersPage),
  },
  {
    // the platform's cut from his monthly earnings
    path: 'teacher/commission',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/commission/commission').then((m) => m.TeacherCommissionPage),
  },
  {
    // the record of one student in one course
    path: 'teacher/students/:courseId/:studentId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/student-record/student-record').then((m) => m.StudentRecord),
  },
  {
    // the teacher's own questions, written once and used in any exam
    path: 'teacher/questions',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/question-bank/question-bank').then((m) => m.QuestionBank),
  },
  {
    // every student of every course
    path: 'teacher/students',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/all-students/all-students').then((m) => m.AllStudents),
  },
  {
    // complaints and suggestions to the admin (teachers and students)
    path: 'teacher/feedback',
    canActivate: [authGuard],
    loadComponent: () => import('./feedback/feedback').then((m) => m.FeedbackPage),
  },
  {
    // where students send the money
    path: 'teacher/payment-info',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/payment-info/payment-info').then((m) => m.PaymentInfo),
  },
  {
    // the teacher's numbers and what happened lately
    path: 'teacher/dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/teacher-dashboard/teacher-dashboard').then((m) => m.TeacherDashboard),
  },
  {
    // الواجب: every homework the teacher wrote on this course's lessons
    path: 'teacher/courses/:id/homework',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/course-homework/course-homework').then((m) => m.CourseHomeworkPage),
  },
  {
    // correcting one homework: every student's solution, and the correction he writes
    path: 'teacher/courses/:courseId/homework/:homeworkId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/homework-review/homework-review').then((m) => m.HomeworkReviewPage),
  },
  {
    // the teacher's reports: every course's students, money and completion
    path: 'teacher/reports',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/reports/reports').then((m) => m.TeacherReports),
  },
  {
    // a teacher opens a new course
    path: 'teacher/courses/new',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/course-form/course-form').then((m) => m.CourseForm),
  },
  {
    // a teacher changes a course he already has (same form as a new course)
    path: 'teacher/courses/:id/edit',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/course-form/course-form').then((m) => m.CourseForm),
  },
  {
    // the students who joined one of his courses
    path: 'teacher/courses/:id/students',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/course-students/course-students').then((m) => m.CourseStudents),
  },
  {
    // per-student subscription codes: the teacher makes them, the student types one instead of paying
    path: 'teacher/courses/:id/codes',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/course-codes/course-codes').then((m) => m.CourseCodes),
  },
  {
    // a teacher adds sections and lessons to his course
    path: 'teacher/courses/:id/content',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/course-content/course-content').then((m) => m.CourseContent),
  },
  {
    // all the exams of all his courses
    path: 'teacher/exams',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/exams-list/exams-list').then((m) => m.ExamsList),
  },
  {
    // the exams of one course: just the list
    path: 'teacher/courses/:id/exams',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/course-exams/course-exams').then((m) => m.CourseExams),
  },
  {
    // a new exam
    path: 'teacher/courses/:id/exams/new',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/exam-new/exam-new').then((m) => m.ExamNew),
  },
  {
    // one exam: its settings, its questions, publishing
    path: 'teacher/courses/:id/exams/:examId',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/exam-detail/exam-detail').then((m) => m.ExamDetail),
  },
  {
    // a new question in an exam
    path: 'teacher/courses/:id/exams/:examId/questions/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/question-form/question-form').then((m) => m.QuestionForm),
  },
  {
    // edit one question
    path: 'teacher/courses/:id/exams/:examId/questions/:questionId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./teacher/question-form/question-form').then((m) => m.QuestionForm),
  },
  {
    // the teacher adds or removes his assistants
    path: 'teacher/assistants',
    canActivate: [authGuard],
    loadComponent: () => import('./teacher/assistants/assistants').then((m) => m.AssistantsPage),
  },
  {
    // the assistant area: where an assistant lands after login (transfers waiting for an answer)
    path: 'assistant',
    canActivate: [authGuard],
    loadComponent: () => import('./assistant/assistant-home').then((m) => m.AssistantHome),
  },
  {
    // the teacher's students, for the assistant to review
    path: 'assistant/students',
    canActivate: [authGuard],
    loadComponent: () => import('./assistant/assistant-students').then((m) => m.AssistantStudents),
  },
  {
    // admin: where an admin lands after login: the numbers
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-home').then((m) => m.AdminHome),
  },
  {
    // admin: all transfers of all teachers
    path: 'admin/transfers',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-transfers').then((m) => m.AdminTransfers),
  },
  {
    // admin: the platform's commission from every teacher, month by month
    path: 'admin/commission',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-commission').then((m) => m.AdminCommissionPage),
  },
  {
    // admin: all accounts
    path: 'admin/users',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-users').then((m) => m.AdminUsers),
  },
  {
    // admin: teachers and their numbers
    path: 'admin/teachers',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-teachers').then((m) => m.AdminTeachers),
  },
  {
    // admin: all courses
    path: 'admin/courses',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-courses').then((m) => m.AdminCourses),
  },
  {
    // admin: the sections
    path: 'admin/categories',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-categories').then((m) => m.AdminCategories),
  },
  {
    // admin: all reviews
    path: 'admin/reviews',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-reviews').then((m) => m.AdminReviews),
  },
  {
    // admin: teacher assistants
    path: 'admin/assistants',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-assistants').then((m) => m.AdminAssistants),
  },
  {
    // admin: complaints and suggestions from teachers
    path: 'admin/feedback',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-feedback').then((m) => m.AdminFeedbackPage),
  },
  {
    // admin: a message to one teacher or to all of them
    path: 'admin/announcements',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./admin/admin-announcements').then((m) => m.AdminAnnouncementsPage),
  },
  {
    // admin: what the admins did
    path: 'admin/logs',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-logs').then((m) => m.AdminLogs),
  },
  {
    // "واجباتي": every homework of every course the student is in, newest first
    path: 'my-homework',
    canActivate: [authGuard],
    loadComponent: () => import('./courses/my-homework/my-homework').then((m) => m.MyHomeworkPage),
  },
  {
    // one lesson: its video, its file, or its written text
    path: 'courses/:courseId/lessons/:lessonId',
    canActivate: [authGuard],
    loadComponent: () => import('./courses/lesson-page/lesson-page').then((m) => m.LessonPage),
  },
  {
    // الواجب as the student sees it: the teacher's words, his photos, the correction
    path: 'courses/:courseId/homework/:homeworkId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./courses/homework-page/homework-page').then((m) => m.HomeworkPage),
  },
  {
    // one exam: answer its questions and see the score
    path: 'courses/:courseId/quizzes/:quizId',
    canActivate: [authGuard],
    loadComponent: () => import('./courses/quiz-page/quiz-page').then((m) => m.QuizPage),
  },
  // the old home page is gone; its address now goes to the page for your role
  { path: 'home', pathMatch: 'full', redirectTo: homePage },
  { path: '**', redirectTo: homePage },
];
