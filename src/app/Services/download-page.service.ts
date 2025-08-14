import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, retry, map } from 'rxjs/operators';

export interface DownloadRecord {
  companyName: string;
  technicianEmail: string;
  status: string;
  date: string;
  createdBy: number;
  databaseAttachmentId?: number;
  exeAttachmentId?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface Attachment {
  attachmentId: number;
  attachmentType: string;
  versionNo: number;
  isLatest: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class DownloadService {
  private readonly baseUrl = 'https://localhost:7064/api/downloadrecord';

  private httpOptions = {
    headers: new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    })
  };

  constructor(private http: HttpClient) {}

  createDownloadRecord(downloadRecord: DownloadRecord): Observable<any> {
    const url = `${this.baseUrl}/download-record`;
    return this.http.post<any>(url, downloadRecord, this.httpOptions)
      .pipe(retry(1), catchError(this.handleError));
  }

  getLatestAttachments(): Observable<Attachment[]> {
    return this.http.get<ApiResponse<Attachment[]>>(`${this.baseUrl}/get-attachments`).pipe(
      map(response => response.data.filter(att => att.isLatest === true)),
      catchError(this.handleError)
    );
  }

  downloadFile(attachmentId: string): Observable<Blob> {
    const url = `${this.baseUrl}/download-file/${attachmentId}`;
    return this.http.get(url, { responseType: 'blob' }).pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred';
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Client Error: ${error.error.message}`;
    } else {
      switch (error.status) {
        case 400: errorMessage = 'Bad Request - Please check your input data'; break;
        case 401: errorMessage = 'Unauthorized - Please log in again'; break;
        case 403: errorMessage = 'Forbidden - You do not have permission'; break;
        case 404: errorMessage = 'Not Found - The requested resource was not found'; break;
        case 500: errorMessage = 'Internal Server Error - Please try later'; break;
        default:
          if (error.error && error.error.message) errorMessage = error.error.message;
      }
    }
    console.error('HTTP Error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
