import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { FileUploadService, UploadProgress } from '../../Services/upload-page.service';

@Component({
  selector: 'app-database-and-tsc',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './database-and-tsc.component.html',
  styleUrl: './database-and-tsc.component.css'
})
export class DatabaseAndTscComponent implements OnDestroy {
  private destroy$ = new Subject<void>();

  // Database upload state
  databaseVersion: string = '';
  databaseUploadProgress: number = 0;
  isDatabaseUploading: boolean = false;
  databaseUploadResult: string = '';
  databaseError: string = '';
  selectedDatabaseFile: File | null = null;
  canUploadDatabase: boolean = false;

  // Executable upload state
  exeVersion: string = '';
  exeUploadProgress: number = 0;
  isExeUploading: boolean = false;
  exeUploadResult: string = '';
  exeError: string = '';
  selectedExeFile: File | null = null;
  canUploadExe: boolean = false;

  constructor(private fileUploadService: FileUploadService) {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Handle database file selection
   */
  onDatabaseFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.handleDatabaseFileSelection(file);
    }
  }

  /**
   * Handle executable file selection
   */
  onExeFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.handleExeFileSelection(file);
    }
  }

  /**
   * Check if database upload is ready
   */
  checkDatabaseUploadReadiness(): void {
    const hasFile = !!this.selectedDatabaseFile;
    const hasVersion = this.databaseVersion.trim().length > 0;
    const versionValid = hasVersion ? this.fileUploadService.validateVersion(this.databaseVersion.trim()).isValid : true;
    
    this.canUploadDatabase = hasFile && hasVersion && versionValid && !this.isDatabaseUploading;
    
    // Clear version error if version becomes valid
    if (hasVersion && versionValid && this.databaseError.includes('version')) {
      this.databaseError = '';
    }
  }

  /**
   * Check if executable upload is ready
   */
  checkExeUploadReadiness(): void {
    const hasFile = !!this.selectedExeFile;
    const hasVersion = this.exeVersion.trim().length > 0;
    const versionValid = hasVersion ? this.fileUploadService.validateVersion(this.exeVersion.trim()).isValid : true;
    
    this.canUploadExe = hasFile && hasVersion && versionValid && !this.isExeUploading;
    
    // Clear version error if version becomes valid
    if (hasVersion && versionValid && this.exeError.includes('version')) {
      this.exeError = '';
    }
  }

  /**
   * Handle database version input change
   */
  onDatabaseVersionChange(): void {
    // Validate version format
    if (this.databaseVersion.trim()) {
      const versionValidation = this.fileUploadService.validateVersion(this.databaseVersion.trim());
      if (!versionValidation.isValid) {
        this.databaseError = versionValidation.message || 'Invalid version format';
      } else if (this.databaseError.includes('version')) {
        this.databaseError = '';
      }
    }
    this.checkDatabaseUploadReadiness();
  }

  /**
   * Handle executable version input change
   */
  onExeVersionChange(): void {
    // Validate version format
    if (this.exeVersion.trim()) {
      const versionValidation = this.fileUploadService.validateVersion(this.exeVersion.trim());
      if (!versionValidation.isValid) {
        this.exeError = versionValidation.message || 'Invalid version format';
      } else if (this.exeError.includes('version')) {
        this.exeError = '';
      }
    }
    this.checkExeUploadReadiness();
  }

  /**
   * Convert file to base64
   */
  private convertFileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
      reader.readAsDataURL(file); // Encodes file to base64 with data URL prefix
    });
  }

  /**
   * Upload database file with version - Enhanced with metadata validation
   */
  uploadDatabaseFile(): void {
    if (!this.selectedDatabaseFile || !this.databaseVersion.trim()) {
      this.databaseError = 'Please select a file and enter a version';
      return;
    }

    // Final validation before upload
    const versionValidation = this.fileUploadService.validateVersion(this.databaseVersion.trim());
    if (!versionValidation.isValid) {
      this.databaseError = versionValidation.message || 'Invalid version format';
      return;
    }

    this.resetDatabaseUpload();
    this.isDatabaseUploading = true;
    this.canUploadDatabase = false;

    // Create metadata with validation
    const versionNumber = parseFloat(this.databaseVersion.trim());
    if (isNaN(versionNumber)) {
      this.databaseError = 'Version must be a valid number';
      this.isDatabaseUploading = false;
      this.checkDatabaseUploadReadiness();
      return;
    }

    const metadata = [
      {
        attachmentTypeId: 6, // Database attachmentTypeId
        versionNo: versionNumber,
        createdBy: 1
      }
    ];

    // Validate metadata before sending
    if (!metadata || metadata.length === 0 || !metadata[0].attachmentTypeId) {
      this.databaseError = 'Invalid metadata configuration';
      this.isDatabaseUploading = false;
      this.checkDatabaseUploadReadiness();
      return;
    }

    const uploadData = {
      file: this.selectedDatabaseFile,
      version: this.databaseVersion.trim(),
      type: 'database' as const,
      createdBy: 1,
      metadata: metadata
    };

    console.log('Database Upload Data:', {
      fileName: uploadData.file.name,
      fileSize: uploadData.file.size,
      version: uploadData.version,
      type: uploadData.type,
      createdBy: uploadData.createdBy,
      metadata: uploadData.metadata
    });

    this.fileUploadService.uploadDatabaseFileWithVersion(uploadData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (progress: UploadProgress) => {
          this.databaseUploadProgress = progress.progress;
          
          if (progress.status === 'completed') {
            this.isDatabaseUploading = false;
            this.databaseUploadResult = progress.message || `Database v${this.databaseVersion} uploaded successfully!`;
            this.checkDatabaseUploadReadiness();
          }
        },
        error: (error) => {
          this.isDatabaseUploading = false;
          this.databaseUploadProgress = 0;
          this.databaseError = this.getErrorMessage(error);
          this.checkDatabaseUploadReadiness();
          console.error('Database upload error:', error);
          console.error('Upload data that failed:', uploadData);
        }
      });
  }

  /**
   * Upload executable file with version - Enhanced with metadata validation
   */
  uploadExeFile(): void {
    if (!this.selectedExeFile || !this.exeVersion.trim()) {
      this.exeError = 'Please select a file and enter a version';
      return;
    }

    // Final validation before upload
    const versionValidation = this.fileUploadService.validateVersion(this.exeVersion.trim());
    if (!versionValidation.isValid) {
      this.exeError = versionValidation.message || 'Invalid version format';
      return;
    }

    this.resetExeUpload();
    this.isExeUploading = true;
    this.canUploadExe = false;

    // Create metadata with validation
    const versionNumber = parseFloat(this.exeVersion.trim());
    if (isNaN(versionNumber)) {
      this.exeError = 'Version must be a valid number';
      this.isExeUploading = false;
      this.checkExeUploadReadiness();
      return;
    }

    const metadata = [
      {
        attachmentTypeId: 4, // EXE attachmentTypeId
        versionNo: versionNumber,
        createdBy: 1
      }
    ];

    // Validate metadata before sending
    if (!metadata || metadata.length === 0 || !metadata[0].attachmentTypeId) {
      this.exeError = 'Invalid metadata configuration';
      this.isExeUploading = false;
      this.checkExeUploadReadiness();
      return;
    }

    const uploadData = {
      file: this.selectedExeFile,
      version: this.exeVersion.trim(),
      type: 'executable' as const,
      createdBy: 1,
      metadata: metadata
    };

    console.log('Executable Upload Data:', {
      fileName: uploadData.file.name,
      fileSize: uploadData.file.size,
      version: uploadData.version,
      type: uploadData.type,
      createdBy: uploadData.createdBy,
      metadata: uploadData.metadata
    });

    this.fileUploadService.uploadExecutableFileWithVersion(uploadData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (progress: UploadProgress) => {
          this.exeUploadProgress = progress.progress;
          
          if (progress.status === 'completed') {
            this.isExeUploading = false;
            this.exeUploadResult = progress.message || `Executable v${this.exeVersion} uploaded successfully!`;
            this.checkExeUploadReadiness();
          }
        },
        error: (error) => {
          this.isExeUploading = false;
          this.exeUploadProgress = 0;
          this.exeError = this.getErrorMessage(error);
          this.checkExeUploadReadiness();
          console.error('Executable upload error:', error);
          console.error('Upload data that failed:', uploadData);
        }
      });
  }

  /**
   * Reset database upload state
   */
  resetDatabaseUpload(): void {
    this.databaseUploadProgress = 0;
    this.databaseUploadResult = '';
    this.databaseError = '';
    this.isDatabaseUploading = false;
  }

  /**
   * Reset executable upload state
   */
  resetExeUpload(): void {
    this.exeUploadProgress = 0;
    this.exeUploadResult = '';
    this.exeError = '';
    this.isExeUploading = false;
  }

  /**
   * Clear database file selection
   */
  clearDatabaseFile(): void {
    this.selectedDatabaseFile = null;
    this.canUploadDatabase = false;
    this.resetDatabaseUpload();
    this.clearFileInput('database-upload');
  }

  /**
   * Clear executable file selection
   */
  clearExeFile(): void {
    this.selectedExeFile = null;
    this.canUploadExe = false;
    this.resetExeUpload();
    this.clearFileInput('exe-upload');
  }

  /**
   * Clear file input value
   */
  private clearFileInput(inputId: string): void {
    const input = document.getElementById(inputId) as HTMLInputElement;
    if (input) {
      input.value = '';
    }
  }

  /**
   * Get formatted file size
   */
  getFileSize(file: File | null): string {
    if (!file) return '';
    return this.fileUploadService.formatFileSize(file.size);
  }

  /**
   * Extract error message from HTTP error response - Enhanced
   */
  private getErrorMessage(error: any): string {
    // Handle validation errors from API
    if (error?.error?.errors) {
      const validationErrors = error.error.errors;
      const errorMessages: string[] = [];
      
      Object.keys(validationErrors).forEach(key => {
        if (Array.isArray(validationErrors[key])) {
          errorMessages.push(...validationErrors[key]);
        } else {
          errorMessages.push(validationErrors[key]);
        }
      });
      
      return errorMessages.join(', ');
    }

    // Handle other error types
    if (error?.error?.message) {
      return error.error.message;
    } else if (error?.error?.title) {
      return error.error.title;
    } else if (error?.message) {
      return error.message;
    } else if (error?.status !== undefined) {
      switch (error.status) {
        case 0:
          return 'Unable to connect to server. Please check your connection.';
        case 400:
          return 'Bad request. Please check your file and metadata.';
        case 401:
          return 'Unauthorized. Please check your credentials.';
        case 403:
          return 'Forbidden. You do not have permission to upload files.';
        case 413:
          return 'File too large. Please try a smaller file.';
        case 415:
          return 'Unsupported file type.';
        case 422:
          return 'Invalid file data or metadata. Please check your file format and version.';
        case 500:
          return 'Server error. Please try again later.';
        case 502:
          return 'Bad gateway. Server is temporarily unavailable.';
        case 503:
          return 'Service unavailable. Please try again later.';
        default:
          return `Upload failed with status ${error.status}: ${error.statusText || 'Unknown error'}`;
      }
    } else {
      return 'An unexpected error occurred. Please try again.';
    }
  }

  /**
   * Handle drag over event
   */
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  /**
   * Handle drag leave event
   */
  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  /**
   * Handle drop event for database files
   */
  onDatabaseFileDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      this.handleDatabaseFileSelection(file);
    }
  }

  /**
   * Handle drop event for executable files
   */
  onExeFileDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      this.handleExeFileSelection(file);
    }
  }

  /**
   * Handle database file selection (common logic for both click and drop)
   */
  private handleDatabaseFileSelection(file: File): void {
    const validation = this.fileUploadService.validateDatabaseFile(file);
    if (!validation.isValid) {
      this.databaseError = validation.message || 'Invalid file';
      this.selectedDatabaseFile = null;
      this.canUploadDatabase = false;
      this.clearFileInput('database-upload');
      return;
    }

    this.selectedDatabaseFile = file;
    this.databaseError = '';
    this.databaseUploadResult = '';
    this.databaseUploadProgress = 0;
    this.checkDatabaseUploadReadiness();
  }

  /**
   * Handle executable file selection (common logic for both click and drop)
   */
  private handleExeFileSelection(file: File): void {
    const validation = this.fileUploadService.validateExecutableFile(file);
    if (!validation.isValid) {
      this.exeError = validation.message || 'Invalid file';
      this.selectedExeFile = null;
      this.canUploadExe = false;
      this.clearFileInput('exe-upload');
      return;
    }

    this.selectedExeFile = file;
    this.exeError = '';
    this.exeUploadResult = '';
    this.exeUploadProgress = 0;
    this.checkExeUploadReadiness();
  }
}