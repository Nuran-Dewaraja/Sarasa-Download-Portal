interface ServiceRecord {
  date: string;       
  company: string;
  technician: string;
  status: 'Completed' | 'In Progress' | 'Pending';
}