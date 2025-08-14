import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DownloadService, DownloadRecord, Attachment } from '../../Services/download-page.service';
import { LoginService } from '../../Services/login.service';

@Component({
  selector: 'app-download-page',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './download-page.component.html',
  styleUrls: ['./download-page.component.css']
})
export class DownloadPageComponent implements OnInit {
  userForm!: FormGroup;
  isDownloadEnabled = false;
  isSubmitting = false;

  roles = ['General'];

  databaseAttachmentId: number | null = null;
  exeAttachmentId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private downloadService: DownloadService,
    private loginService: LoginService
  ) {}

  ngOnInit() {
    this.initializeForm();
    this.prefillLatestAttachmentIds();
  }

  initializeForm() {
    const currentUser = this.loginService.getCurrentUser();

    this.userForm = this.fb.group({
      companyName: ['', [Validators.required, Validators.minLength(2)]],
      fullName: [{ value: currentUser?.userName || '', disabled: true }, [Validators.required, Validators.minLength(2)]],
      status: ['General', Validators.required],
      date: [{ value: this.getTodayDate(), disabled: true }],
      databaseAttachmentId: ['', [Validators.required, Validators.min(1)]],
      exeAttachmentId: ['', [Validators.required, Validators.min(1)]]
    });
  }

//   initializeForm() {
//   const currentUser = this.loginService.getCurrentUser();

//   this.userForm = this.fb.group({
//     companyName: ['', [Validators.required, Validators.minLength(2)]],
//     fullName: [{ value: currentUser?.userName || '', disabled: true }, [Validators.required, Validators.minLength(2)]],
//     status: ['General', Validators.required],
//     date: [{ value: this.getTodayDate(), disabled: true }],
//     databaseAttachmentId: ['', [Validators.required, Validators.min(1)]],
//     exeAttachmentId: ['', [Validators.required, Validators.min(1)]]
//   });

//   // Enable download when form becomes valid
//   this.userForm.statusChanges.subscribe(() => {
//     this.isDownloadEnabled = this.userForm.valid;
//   });
// }


  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  prefillLatestAttachmentIds(): void {
    this.downloadService.getLatestAttachments().subscribe({
      next: (attachments: Attachment[]) => {
        console.log('Fetched attachments:', attachments);

        attachments.forEach(att => {
          const type = att.attachmentType.toLowerCase();
          if (type === 'database') {
            this.databaseAttachmentId = att.attachmentId;
            this.userForm.patchValue({ databaseAttachmentId: att.attachmentId });
          } else if (type === 'exe') {
            this.exeAttachmentId = att.attachmentId;
            this.userForm.patchValue({ exeAttachmentId: att.attachmentId });
          }
        });

        if(this.databaseAttachmentId && this.exeAttachmentId) {
          this.isDownloadEnabled = true;
        }
      },
      error: (error) => {
        console.error('Failed to load latest attachments:', error);
      }
    });
  }

  onSubmit(): void {
    if (this.userForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;

      const formValue = this.userForm.getRawValue();
      const currentUser = this.loginService.getCurrentUser();

      const downloadRecord: DownloadRecord = {
        companyName: formValue.companyName,
        technicianEmail: currentUser?.email || '',
        status: formValue.status,
        date: new Date(formValue.date).toISOString(),
        createdBy: currentUser?.userId || 0,
        databaseAttachmentId: formValue.databaseAttachmentId,
        exeAttachmentId: formValue.exeAttachmentId
      };

      this.databaseAttachmentId = formValue.databaseAttachmentId;
      this.exeAttachmentId = formValue.exeAttachmentId;

      this.downloadService.createDownloadRecord(downloadRecord).subscribe({
        next: () => {
          console.log('Record submitted');
          this.isDownloadEnabled = true;
          this.resetForm();
          this.isSubmitting = false;
        },
        error: (err) => {
          console.error('Submission failed:', err);
          this.isSubmitting = false;
        }
      });
    } else {
      this.markFormGroupTouched();
    }
  }

  onDownloadDatabase(): void {
    if (!this.databaseAttachmentId) {
      alert('Please submit the form first to enable downloads.');
      return;
    }
    this.downloadFile(this.databaseAttachmentId, 'Database');
  }

  onDownloadExe(): void {
    if (!this.exeAttachmentId) {
      alert('Please submit the form first to enable downloads.');
      return;
    }
    this.downloadFile(this.exeAttachmentId, 'EXE');
  }

  downloadFile(attachmentId: number, attachmentType: string): void {
    const filename = attachmentType === 'Database' ? 'database-folder.zip' : 'application-folder.zip';

    this.downloadService.downloadFile(attachmentId.toString()).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        window.URL.revokeObjectURL(url);
        console.log(`Downloaded: ${filename}`);
      },
      error: (error) => {
        console.error('Download failed:', error);
        alert('Download failed. Please try again.');
      }
    });
  }

  private resetForm(): void {
    const currentUser = this.loginService.getCurrentUser();
    const databaseId = this.userForm.get('databaseAttachmentId')?.value;
    const exeId = this.userForm.get('exeAttachmentId')?.value;

    this.userForm.reset();
    this.userForm.patchValue({
      fullName: currentUser?.userName || '',
      date: this.getTodayDate(),
      databaseAttachmentId: databaseId,
      exeAttachmentId: exeId
    });

    this.userForm.get('fullName')?.disable();
    this.userForm.get('date')?.disable();
  }

  private markFormGroupTouched(): void {
    Object.keys(this.userForm.controls).forEach(key => {
      this.userForm.get(key)?.markAsTouched();
    });
  }
}
