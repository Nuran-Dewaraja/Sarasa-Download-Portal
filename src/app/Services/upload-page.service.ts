import { Injectable } from '@angular/core';
import { HttpClient, HttpEventType, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

export interface UploadProgress {
  progress: number;
  status: 'uploading' | 'completed' | 'error';
  message?: string;
}

export interface UploadResponse {
  success: boolean;
  message: string;
  data?: any;
}

export interface UploadData {
  file: File;
  version: string;
  type: 'database' | 'executable';
  createdBy?: number;
  metadata?: any[];
}

@Injectable({
  providedIn: 'root'
})
export class FileUploadService {
  private readonly apiUrl = 'https://localhost:7064/api/downloadrecord/upload';

  constructor(private http: HttpClient) {}

  /**
   * Upload a database file with version and metadata
   */
  uploadDatabaseFileWithVersion(uploadData: UploadData): Observable<UploadProgress> {
    const formData = new FormData();
    formData.append('files', uploadData.file);
    
    // Create metadata array for database (attachmentTypeId: 6)
    const metadata = uploadData.metadata || [{
      attachmentTypeId: 6,
      versionNo: parseFloat(uploadData.version),
      createdBy: uploadData.createdBy || 1
    }];
    
    // Convert metadata to JSON string as expected by API
    formData.append('metadata', JSON.stringify(metadata));

    return this.uploadFile(formData);
  }

  /**
   * Upload an executable file with version and metadata
   */
  uploadExecutableFileWithVersion(uploadData: UploadData): Observable<UploadProgress> {
    const formData = new FormData();
    formData.append('files', uploadData.file);
    
    // Create metadata array for executable (attachmentTypeId: 4)
    const metadata = uploadData.metadata || [{
      attachmentTypeId: 4,
      versionNo: parseFloat(uploadData.version),
      createdBy: uploadData.createdBy || 1
    }];
    
    // Convert metadata to JSON string as expected by API
    formData.append('metadata', JSON.stringify(metadata));

    return this.uploadFile(formData);
  }

  /**
   * Upload a database file (legacy method)
   */
  uploadDatabaseFile(file: File): Observable<UploadProgress> {
    const formData = new FormData();
    formData.append('files', file);
    
    // Default metadata for database files
    const metadata = [{
      attachmentTypeId: 6,
      versionNo: 1.0,
      createdBy: 1
    }];
    
    formData.append('metadata', JSON.stringify(metadata));

    return this.uploadFile(formData);
  }

  /**
   * Upload an executable file (legacy method)
   */
  uploadExecutableFile(file: File): Observable<UploadProgress> {
    const formData = new FormData();
    formData.append('files', file);
    
    // Default metadata for executable files
    const metadata = [{
      attachmentTypeId: 4,
      versionNo: 1.0,
      createdBy: 1
    }];
    
    formData.append('metadata', JSON.stringify(metadata));

    return this.uploadFile(formData);
  }

  /**
   * Generic file upload method with error handling
   */
  private uploadFile(formData: FormData): Observable<UploadProgress> {
    return this.http.post(this.apiUrl, formData, {
      reportProgress: true,
      observe: 'events'
    }).pipe(
      map(event => {
        if (event.type === HttpEventType.UploadProgress) {
          const progress = event.total ? Math.round(100 * event.loaded / event.total) : 0;
          return {
            progress,
            status: 'uploading' as const,
            message: `Uploading... ${progress}%`
          };
        } else if (event instanceof HttpResponse) {
          const response = event.body as UploadResponse;
          return {
            progress: 100,
            status: 'completed' as const,
            message: response?.message || 'Upload completed successfully!'
          };
        } else {
          return {
            progress: 0,
            status: 'uploading' as const,
            message: 'Processing...'
          };
        }
      }),
      catchError(error => {
        console.error('Upload error:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Validate file type for database files
   */
  validateDatabaseFile(file: File): { isValid: boolean; message?: string } {
    const allowedExtensions = ['.sql', '.db', '.csv', '.zip'];
    const fileExtension = this.getFileExtension(file.name);
    
    if (!allowedExtensions.includes(fileExtension)) {
      return {
        isValid: false,
        message: 'Invalid file type. Please upload SQL, DB, or CSV files only.'
      };
    }

    // Check file size (limit to 50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB in bytes
    if (file.size > maxSize) {
      return {
        isValid: false,
        message: 'File size exceeds 50MB limit.'
      };
    }

    // Check if file is empty
    if (file.size === 0) {
      return {
        isValid: false,
        message: 'File is empty. Please select a valid file.'
      };
    }

    return { isValid: true };
  }

  /**
   * Validate file type for executable files
   */
  validateExecutableFile(file: File): { isValid: boolean; message?: string } {
    const allowedExtensions = ['.exe', '.zip'];
    const fileExtension = this.getFileExtension(file.name);
    
    if (!allowedExtensions.includes(fileExtension)) {
      return {
        isValid: false,
        message: 'Invalid file type. Please upload EXE or ZIP files only.'
      };
    }

    // Check file size (limit to 100MB)
    const maxSize = 100 * 1024 * 1024; // 100MB in bytes
    if (file.size > maxSize) {
      return {
        isValid: false,
        message: 'File size exceeds 100MB limit.'
      };
    }

    // Check if file is empty
    if (file.size === 0) {
      return {
        isValid: false,
        message: 'File is empty. Please select a valid file.'
      };
    }

    return { isValid: true };
  }

  /**
   * Validate version format
   */
  validateVersion(version: string): { isValid: boolean; message?: string } {
    if (!version || version.trim().length === 0) {
      return {
        isValid: false,
        message: 'Version is required.'
      };
    }

    // Check if version can be converted to a valid number
    const versionNumber = parseFloat(version.trim());
    if (isNaN(versionNumber) || versionNumber <= 0) {
      return {
        isValid: false,
        message: 'Version must be a valid positive number (e.g., 1.0, 2.5, 3.14)'
      };
    }

    return { isValid: true };
  }

  /**
   * Get file extension from filename
   */
  private getFileExtension(filename: string): string {
    return filename.toLowerCase().substring(filename.lastIndexOf('.'));
  }

  /**
   * Format file size for display
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Get MIME type for file validation
   */
  getMimeType(file: File): string {
    return file.type || 'application/octet-stream';
  }

  /**
   * Check if file is valid based on both extension and MIME type
   */
  isValidFileType(file: File, allowedExtensions: string[], allowedMimeTypes?: string[]): boolean {
    const extension = this.getFileExtension(file.name);
    const mimeType = this.getMimeType(file);

    const extensionValid = allowedExtensions.includes(extension);
    const mimeTypeValid = !allowedMimeTypes || allowedMimeTypes.some(type => 
      mimeType.includes(type) || type === 'application/octet-stream'
    );

    return extensionValid && mimeTypeValid;
  }
}