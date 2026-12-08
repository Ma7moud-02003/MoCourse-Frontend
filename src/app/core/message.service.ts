import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { API_URL } from './config';

// One row of the conversation list: who is on the other side, the last line, and how many of his
// messages the user has not opened yet.
export interface ConversationSummary {
  id: number;
  studentId: number;
  teacherId: number;
  lastMessageAt: string | null;
  otherName: string | null;
  otherAvatar: string | null;
  lastMessage: string | null;
  lastSenderId: number | null;
  unreadCount: number;
}

export interface ChatMessage {
  id: number;
  senderId: number;
  body: string;
  createdAt: string;
  readAt: string | null;
}

// Who the user is talking to in the open conversation.
export interface ChatThread {
  id: number;
  studentId: number;
  teacherId: number;
  otherName: string | null;
  otherAvatar: string | null;
  iAmStudent: boolean;
}

export interface ChatPage {
  items: ChatMessage[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  conversation: ChatThread;
}

// A teacher the student already has a course with: the ones he is allowed to write to.
export interface MyTeacher {
  id: number;
  fullName: string;
  avatar: string | null;
  slug: string | null;
  conversationId: number | null;
}

// Messages between a student and a teacher, inside the platform (text only).
@Injectable({ providedIn: 'root' })
export class MessageService {
  private http = inject(HttpClient);

  // How many messages are unread. The number beside "الرسائل" in the menu shows this.
  unread = signal(0);

  // GET /api/messages/unread-count
  refreshUnread() {
    this.http
      .get<{ unreadCount: number }>(`${API_URL}/messages/unread-count`)
      .subscribe({ next: (r) => this.unread.set(r.unreadCount), error: () => undefined });
  }

  // GET /api/messages/conversations
  conversations() {
    return this.http.get<{ items: ConversationSummary[]; total: number }>(
      `${API_URL}/messages/conversations`,
    );
  }

  // GET /api/messages/:id?page=  (opening it marks the other side's messages read)
  thread(id: number, page = 1) {
    return this.http.get<ChatPage>(`${API_URL}/messages/${id}`, { params: { page } });
  }

  // POST /api/messages/:id
  send(id: number, body: string) {
    return this.http.post<ChatMessage>(`${API_URL}/messages/${id}`, { body });
  }

  // POST /api/messages/start  (a student opens the conversation with one of his teachers)
  start(teacherId: number) {
    return this.http.post<{ id: number }>(`${API_URL}/messages/start`, { teacherId });
  }

  // GET /api/messages/my-teachers
  myTeachers() {
    return this.http.get<{ items: MyTeacher[] }>(`${API_URL}/messages/my-teachers`);
  }
}
