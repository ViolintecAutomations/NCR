const API_BASE_URL = 'https://localhost:8000';

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

class ApiService {
  private static token: string | null = null;

  static setToken(token: string) {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  static getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('auth_token');
    }
    return this.token;
  }

  static clearToken() {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  private static async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const token = this.getToken();
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...options.headers,
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
        throw new Error(errorData.detail || `HTTP ${response.status}`);
      }

      const data = await response.json();
      return { data };
    } catch (error) {
      console.error('API Error:', error);
      return { error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // Authentication endpoints
  static async login(email: string, password: string): Promise<ApiResponse<{ access_token: string; token_type: string }>> {
    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);

    return this.makeRequest('/auth/login', {
      method: 'POST',
      body: formData,
      headers: {}, // Don't set Content-Type for FormData
    });
  }

  static async getCurrentUser(): Promise<ApiResponse<any>> {
    return this.makeRequest('/auth/me');
  }

  static async logout(): Promise<ApiResponse<any>> {
    const result = await this.makeRequest('/auth/logout', { method: 'POST' });
    this.clearToken();
    return result;
  }

  // NCR endpoints
  static async getNCRRecords(unit: number): Promise<ApiResponse<any[]>> {
    return this.makeRequest(`/api/ncr/records/${unit}`);
  }

  static async validateNCRData(records: any[]): Promise<ApiResponse<{ valid: boolean; errors: any[] }>> {
    return this.makeRequest('/api/ncr/validate', {
      method: 'POST',
      body: JSON.stringify(records),
    });
  }

  static async submitNCRData(records: any[]): Promise<ApiResponse<any[]>> {
    return this.makeRequest('/api/ncr/submit', {
      method: 'POST',
      body: JSON.stringify(records),
    });
  }

  static async updateNCRRecord(recordId: string, recordData: any): Promise<ApiResponse<any>> {
    return this.makeRequest(`/api/ncr/records/${recordId}`, {
      method: 'PUT',
      body: JSON.stringify(recordData),
    });
  }

  static async deleteNCRRecord(recordId: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/api/ncr/records/${recordId}`, {
      method: 'DELETE',
    });
  }

  static async generateNCRNumber(unit: number, dateEntry: string): Promise<ApiResponse<{ ncr_number: string }>> {
    return this.makeRequest(`/api/ncr/generate-ncr-number/${unit}/${dateEntry}`);
  }
}

export default ApiService;