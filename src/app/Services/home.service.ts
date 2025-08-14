import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DownloadRecord {
  date: string;
  companyName: string;
  technicianEmail: string;
  status: string;
  
}

@Injectable({
  providedIn: 'root'
})
export class DownloadRecordService {
  private apiUrl = 'https://localhost:7064/api/downloadrecord/download-records';

  constructor(private http: HttpClient) {}

  getDownloadRecords(year: string, month: string): Observable<DownloadRecord[]> {
  const yearMonth = `${year}${month.padStart(2, '0')}`; 
  return this.http.get<DownloadRecord[]>(`${this.apiUrl}/${yearMonth}`);
}

}