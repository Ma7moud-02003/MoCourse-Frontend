import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './config';

// What the phone-notification panel should show.
//   checking      = we are still working it out
//   unsupported   = this browser has no web push at all
//   ios-install   = iPhone/iPad in Safari: notifications only work from the home-screen icon
//   denied        = the user blocked notifications in the browser settings
//   off           = this device could get them, but they are not enabled
//   on            = this device gets them
//   server-off    = the platform has no VAPID keys, so nothing can be sent to anyone
export type PushState =
  | 'checking'
  | 'unsupported'
  | 'ios-install'
  | 'denied'
  | 'off'
  | 'on'
  | 'server-off';

export type PushActionResult = 'ok' | 'denied' | 'server-off' | 'error';

/**
 * Web push from the browser side: the permission, the subscription, and turning it off again.
 *
 * The notification itself is shown by `public/sw.js`, not by this page, because the whole point is
 * that it arrives while the site is closed.
 */
@Injectable({ providedIn: 'root' })
export class PushService {
  private http = inject(HttpClient);

  state = signal<PushState>('checking');
  busy = signal(false);

  private registration: ServiceWorkerRegistration | null = null;
  private started = false;

  /** Work out what this device can do. Safe to call every time the page opens. */
  async init(): Promise<void> {
    if (this.started) return;
    this.started = true;
    try {
      // iPhone/iPad in a Safari tab: PushManager does not exist there at all, and the fix is adding the
      // site to the home screen. Saying that is more useful than "unsupported".
      if (this.isIos() && !this.isInstalled()) {
        this.state.set('ios-install');
        return;
      }
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        this.state.set('unsupported');
        return;
      }
      const server = await firstValueFrom(
        this.http.get<{ enabled: boolean; publicKey: string | null }>(`${API_URL}/push/key`),
      );
      if (!server.enabled || !server.publicKey) {
        this.state.set('server-off');
        return;
      }
      if (Notification.permission === 'denied') {
        this.state.set('denied');
        return;
      }
      const registration = await this.ensureRegistration();
      const subscription = await registration.pushManager.getSubscription();
      this.state.set(subscription && Notification.permission === 'granted' ? 'on' : 'off');
    } catch {
      this.state.set('unsupported');
    }
  }

  /** Ask the browser for permission, subscribe, and tell the server. */
  async enable(): Promise<PushActionResult> {
    if (this.busy()) return 'error';
    this.busy.set(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        this.state.set('denied');
        return 'denied';
      }
      const server = await firstValueFrom(
        this.http.get<{ enabled: boolean; publicKey: string | null }>(`${API_URL}/push/key`),
      );
      if (!server.enabled || !server.publicKey) {
        this.state.set('server-off');
        return 'server-off';
      }
      const registration = await this.ensureRegistration();
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(server.publicKey) as BufferSource,
        }));
      await firstValueFrom(
        this.http.post(`${API_URL}/push/subscribe`, {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: toBase64(subscription.getKey('p256dh')),
            auth: toBase64(subscription.getKey('auth')),
          },
        }),
      );
      this.state.set('on');
      return 'ok';
    } catch {
      return 'error';
    } finally {
      this.busy.set(false);
    }
  }

  /** Turn them off on this device: the browser forgets the subscription and so does the server. */
  async disable(): Promise<PushActionResult> {
    if (this.busy()) return 'error';
    this.busy.set(true);
    try {
      const registration = await this.ensureRegistration();
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await firstValueFrom(
          this.http.delete(`${API_URL}/push/subscribe`, { body: { endpoint: subscription.endpoint } }),
        ).catch(() => undefined);
        await subscription.unsubscribe();
      }
      this.state.set('off');
      return 'ok';
    } catch {
      return 'error';
    } finally {
      this.busy.set(false);
    }
  }

  /** "جرّب إشعار": one notification from the server to this account's devices. */
  async test(): Promise<PushActionResult> {
    if (this.busy()) return 'error';
    this.busy.set(true);
    try {
      const result = await firstValueFrom(
        this.http.post<{ sent: number; removed: number; skipped?: string }>(`${API_URL}/push/test`, {}),
      );
      return result.sent > 0 ? 'ok' : 'error';
    } catch {
      return 'error';
    } finally {
      this.busy.set(false);
    }
  }

  private async ensureRegistration(): Promise<ServiceWorkerRegistration> {
    if (this.registration) return this.registration;
    this.registration = await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    return this.registration;
  }

  private isIos(): boolean {
    const ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  /** added to the home screen (that is the only place iOS delivers web push) */
  private isInstalled(): boolean {
    const standalone = (navigator as unknown as { standalone?: boolean }).standalone === true;
    return standalone || window.matchMedia('(display-mode: standalone)').matches;
  }
}

/** The browser gives the keys as ArrayBuffer; the server wants base64. */
function toBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
}

/** The public key comes as base64url; the browser wants the raw bytes. */
function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const normal = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(normal);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
