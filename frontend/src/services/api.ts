import { Platform } from 'react-native';

const getApiBase = () => {
  // On web, use relative URL to leverage the proxy
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return '';
  }
  return process.env.EXPO_PUBLIC_BACKEND_URL || '';
};

const API_BASE = getApiBase();

interface Attachment {
  id?: string;
  filename: string;
  file_type: string;
  data: string;
  created_at?: string;
}

interface ExamRecord {
  id?: string;
  title: string;
  category: string;
  exam_date: string;
  doctor?: string;
  diagnostic_center?: string;
  notes?: string;
  attachments?: Attachment[];
  created_at?: string;
  updated_at?: string;
}

interface Profile {
  id?: string;
  name?: string;
  date_of_birth?: string;
  gender?: string;
  language: string;
  pin_hash?: string;
  biometric_enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

class ApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE}/api`;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const config: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
      }

      const text = await response.text();
      return text ? JSON.parse(text) : null;
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  // Profile endpoints
  async getProfile(): Promise<Profile | null> {
    return this.request<Profile | null>('/profile');
  }

  async createProfile(data: Partial<Profile>): Promise<Profile> {
    return this.request<Profile>('/profile', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProfile(data: Partial<Profile>): Promise<Profile> {
    return this.request<Profile>('/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Exam endpoints
  async getExams(filters?: { category?: string; year?: number; search?: string }): Promise<ExamRecord[]> {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.year) params.append('year', filters.year.toString());
    if (filters?.search) params.append('search', filters.search);
    
    const queryString = params.toString();
    const endpoint = queryString ? `/exams?${queryString}` : '/exams';
    return this.request<ExamRecord[]>(endpoint);
  }

  async getExam(id: string): Promise<ExamRecord> {
    return this.request<ExamRecord>(`/exams/${id}`);
  }

  async createExam(data: Omit<ExamRecord, 'id' | 'created_at' | 'updated_at'>): Promise<ExamRecord> {
    return this.request<ExamRecord>('/exams', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateExam(id: string, data: Partial<ExamRecord>): Promise<ExamRecord> {
    return this.request<ExamRecord>(`/exams/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteExam(id: string): Promise<void> {
    return this.request<void>(`/exams/${id}`, {
      method: 'DELETE',
    });
  }

  async addAttachment(examId: string, attachment: Omit<Attachment, 'id' | 'created_at'>): Promise<ExamRecord> {
    return this.request<ExamRecord>(`/exams/${examId}/attachments`, {
      method: 'POST',
      body: JSON.stringify(attachment),
    });
  }

  async deleteAttachment(examId: string, attachmentId: string): Promise<void> {
    return this.request<void>(`/exams/${examId}/attachments/${attachmentId}`, {
      method: 'DELETE',
    });
  }

  // Stats endpoints
  async getCategoryStats(): Promise<Record<string, number>> {
    return this.request<Record<string, number>>('/stats/categories');
  }

  async getExamYears(): Promise<string[]> {
    return this.request<string[]>('/stats/years');
  }
}

export const api = new ApiService();
export type { ExamRecord, Profile, Attachment };
