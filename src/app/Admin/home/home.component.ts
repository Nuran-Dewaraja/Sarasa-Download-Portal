import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DownloadRecordService, DownloadRecord } from '../../Services/home.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent implements OnInit {
  startDate: string = '';
  isLoading: boolean = false;
  errorMessage: string = '';
  records: DownloadRecord[] = [];
  filteredRecords: DownloadRecord[] = [];

  constructor(private downloadRecordService: DownloadRecordService) {}

  ngOnInit() {
    const now = new Date();
    const currentMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    this.startDate = currentMonth;

    // Automatically load current month's records
    this.loadRecords();
  }

  // loadRecords(): void {
  //   if (!this.startDate) {
  //     this.errorMessage = 'Please select a month';
  //     return;
  //   }

  //   const [year, month] = this.startDate.split('-');
  //   this.isLoading = true;
  //   this.errorMessage = '';
  //   this.records = [];
  //   this.filteredRecords = [];

  //   this.downloadRecordService.getDownloadRecords(year, month).subscribe({
  //     next: (response: any) => {
  //       const data = Array.isArray(response) ? response : response?.data;

  //       if (!Array.isArray(data)) {
  //         this.errorMessage = 'Invalid data format received from server.';
  //         this.isLoading = false;
  //         return;
  //       }

  //       this.records = data;
  //       this.filteredRecords = data;
  //       this.isLoading = false;

  //       if (data.length === 0) {
  //         this.errorMessage = 'No records found for the selected month';
  //       }
  //     },
  //     error: (error) => {
  //       console.error('Failed to load records:', error);
  //       this.errorMessage = 'Failed to load records. Please try again.';
  //       this.isLoading = false;
  //       this.records = [];
  //       this.filteredRecords = [];
  //     }
  //   });
  // }


  loadRecords(): void {
  if (!this.startDate) {
    this.errorMessage = 'Please select a month';
    return;
  }

  const [year, month] = this.startDate.split('-');
  this.isLoading = true;
  this.errorMessage = '';
  this.records = [];
  this.filteredRecords = [];

  const user = JSON.parse(localStorage.getItem('User') || '{}');
  const userId = user?.id;
  const userRole = user?.role;

  this.downloadRecordService.getDownloadRecords(year, month).subscribe({
    next: (response: any) => {
      const data = Array.isArray(response) ? response : response?.data;

      if (!Array.isArray(data)) {
        this.errorMessage = 'Invalid data format received from server.';
        this.isLoading = false;
        return;
      }

      // Role-based filter
      let filteredData = data;
      if (userRole === 'User') {
        filteredData = data.filter(record => record.userId === userId);
      }

      this.records = filteredData;
      this.filteredRecords = filteredData;
      this.isLoading = false;

      if (filteredData.length === 0) {
        this.errorMessage = 'No records found for the selected month';
      }
    },
    error: (error) => {
      console.error('Failed to load records:', error);
      this.errorMessage = 'Failed to load records. Please try again.';
      this.isLoading = false;
      this.records = [];
      this.filteredRecords = [];
    }
  });
}


  downloadPDF(): void {
    if (this.filteredRecords.length === 0) {
      this.errorMessage = 'No records available to download';
      return;
    }

    const yearMonth = this.startDate.replace('-', '');
    const filename = `download-records-${yearMonth}.pdf`;
    alert(`PDF generation would create: ${filename} with ${this.filteredRecords.length} records`);
  }

  getStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'pending':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  onDelete(recipeCode: string): void {
    // Optional delete logic
  }
}
