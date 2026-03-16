import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LogWeightRequest, WeightLogDto, WeightTrendsDto, BmiDto } from '../models/weight.models';

@Injectable({ providedIn: 'root' })
export class WeightService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  private formatDate(d: Date): string {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  logWeight(dto: LogWeightRequest): Observable<WeightLogDto> {
    return this.http.post<WeightLogDto>(`${this.base}/api/weight`, dto);
  }

  deleteWeightLog(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/weight/${id}`);
  }

  getWeightHistory(startDate: Date, endDate: Date, primaryOnly?: boolean): Observable<WeightLogDto[]> {
    const params: Record<string, string> = {
      startDate: this.formatDate(startDate),
      endDate: this.formatDate(endDate),
    };
    if (primaryOnly !== undefined) {
      params['primaryOnly'] = String(primaryOnly);
    }
    return this.http.get<WeightLogDto[]>(`${this.base}/api/weight/history`, { params });
  }

  getWeightTrends(startDate: Date, endDate: Date): Observable<WeightTrendsDto> {
    return this.http.get<WeightTrendsDto>(`${this.base}/api/weight/trends`, {
      params: {
        startDate: this.formatDate(startDate),
        endDate: this.formatDate(endDate),
      },
    });
  }

  getBmi(): Observable<BmiDto> {
    return this.http.get<BmiDto>(`${this.base}/api/weight/bmi`);
  }
}
