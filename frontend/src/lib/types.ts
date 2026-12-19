export type UserRole = 'warga' | 'admin' | 'kades';

export type RequestStatus = 'PENDING' | 'PROCESSING' | 'REJECTED' | 'COMPLETED';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  nik: string | null;
  no_kk: string | null;
  full_name: string;
  phone: string | null;
  address: string | null;
  birth_place: string | null;
  birth_date: string | null;
  gender: 'Laki-laki' | 'Perempuan' | null;
  religion: string | null;
  occupation: string | null;
  created_at: string;
  total_requests?: number;
}

export interface LetterType {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: number;
}

export interface LetterRequest {
  id: string;
  ticket_number: string;
  user_id: string;
  letter_type_id: string;
  letter_type_code?: string;
  letter_type_name?: string;
  letter_type_description?: string;
  letter_number: string | null;
  purpose: string;
  extra_data: Record<string, string>;
  ktp_file_path: string | null;
  kk_file_path: string | null;
  status: RequestStatus;
  admin_note: string | null;
  pdf_file_path: string | null;
  verified_by: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
  applicant_name?: string;
  applicant_nik?: string;
  applicant_no_kk?: string;
  applicant_email?: string;
  applicant_phone?: string;
  applicant_address?: string;
  applicant_birth_place?: string;
  applicant_birth_date?: string;
  applicant_gender?: string;
  applicant_religion?: string;
  applicant_occupation?: string;
  verifier_name?: string;
  approver_name?: string;
}

export interface AdminStats {
  today: number;
  pending: number;
  processing: number;
  rejected: number;
  completedMonth: number;
  totalWarga: number;
  byType: { name: string; code: string; total: number }[];
}
