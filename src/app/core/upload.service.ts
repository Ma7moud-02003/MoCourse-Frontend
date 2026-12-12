import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, filter, switchMap } from 'rxjs';
import { Upload } from 'tus-js-client';
import { API_URL } from './config';

export type UploadKind = 'video' | 'pdf' | 'book-pdf' | 'cover' | 'proof' | 'question' | 'homework';

// What the backend's POST /api/upload/sign answers: everything the browser needs
// to send the file straight to Cloudinary. maxBytes is the cap for this kind,
// so the file is checked before any byte goes out.
export interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
  resourceType: 'image' | 'video' | 'raw';
  type?: 'authenticated';
  uploadUrl: string;
  kind: UploadKind;
  maxBytes: number;
}

// Videos go to Bunny Stream: the backend made an empty video and signed a resumable (TUS) upload for it.
export interface BunnyUploadSignature {
  provider: 'bunny';
  videoId: string;
  libraryId: string;
  expire: number;
  signature: string;
  tusUrl: string;
  kind: UploadKind;
  maxBytes: number;
}

export type AnyUploadSignature = UploadSignature | BunnyUploadSignature;

export function isBunny(sig: AnyUploadSignature): sig is BunnyUploadSignature {
  return (sig as BunnyUploadSignature).provider === 'bunny';
}

export interface DirectUploadResult {
  publicId: string;
  url?: string; // the file's address at Cloudinary, once it is done (not for videos)
  progress: number; // 100 when done
  done: boolean;
}

/**
 * Direct uploads: the file goes from the browser straight to Cloudinary, so big videos no longer
 * hit the API's ~4.5 MB request limit. Flow: sign -> upload (with progress) -> the caller hands
 * the returned publicId to the matching attach endpoint, which verifies the file before saving it.
 */
@Injectable({ providedIn: 'root' })
export class UploadService {
  private http = inject(HttpClient);

  sign(kind: UploadKind) {
    return this.http.post<AnyUploadSignature>(`${API_URL}/upload/sign`, { kind });
  }

  /** True when the file fits the cap for this kind. Checked before signing, so nothing is wasted. */
  fits(sig: AnyUploadSignature, file: File) {
    return file.size > 0 && file.size <= sig.maxBytes;
  }

  /**
   * POST the file to Cloudinary. Emits progress updates ({progress, done:false}) and finally
   * one {done:true} with the publicId the backend expects.
   */
  upload(sig: AnyUploadSignature, file: File): Observable<DirectUploadResult> {
    if (isBunny(sig)) return this.uploadToBunny(sig, file);
    const form = new FormData();
    form.append('file', file);
    form.append('api_key', sig.apiKey);
    form.append('timestamp', String(sig.timestamp));
    form.append('signature', sig.signature);
    form.append('folder', sig.folder);
    form.append('public_id', sig.publicId);
    if (sig.type) form.append('type', sig.type);
    return this.http
      .post<{ public_id: string; secure_url?: string }>(sig.uploadUrl, form, { reportProgress: true, observe: 'events' })
      .pipe(
        map((event: HttpEvent<{ public_id: string; secure_url?: string }>): DirectUploadResult | null => {
          if (event.type === HttpEventType.UploadProgress) {
            const total = event.total ?? file.size;
            return { publicId: '', progress: Math.round((100 * event.loaded) / total), done: false };
          }
          if (event.type === HttpEventType.Response) {
            return { publicId: event.body?.public_id ?? '', url: event.body?.secure_url, progress: 100, done: true };
          }
          return null;
        }),
        filter((r): r is DirectUploadResult => r !== null),
      );
  }

  // Resumable upload to Bunny (retries on a bad connection), with progress.
  private uploadToBunny(sig: BunnyUploadSignature, file: File): Observable<DirectUploadResult> {
    return new Observable<DirectUploadResult>((subscriber) => {
      const upload = new Upload(file, {
        endpoint: sig.tusUrl,
        retryDelays: [0, 3000, 5000, 10000, 20000],
        headers: {
          AuthorizationSignature: sig.signature,
          AuthorizationExpire: String(sig.expire),
          VideoId: sig.videoId,
          LibraryId: sig.libraryId,
        },
        metadata: { filetype: file.type, title: file.name },
        onProgress: (sent, total) =>
          subscriber.next({ publicId: '', progress: Math.round((100 * sent) / total), done: false }),
        onError: (err) => subscriber.error(err),
        onSuccess: () => {
          subscriber.next({ publicId: sig.videoId, progress: 100, done: true });
          subscriber.complete();
        },
      });
      upload.start();
      return () => upload.abort();
    });
  }

  /** Sign + upload in one call. Throws Error('too-big') when the file is over the cap. */
  signAndUpload(kind: UploadKind, file: File): Observable<DirectUploadResult> {
    return this.sign(kind).pipe(
      switchMap((sig) => {
        if (!this.fits(sig, file)) throw new Error('too-big');
        return this.upload(sig, file);
      }),
    );
  }
}
