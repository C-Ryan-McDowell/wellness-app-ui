import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  LogMeditationSessionRequest,
  MeditationSessionDto,
  MeditationStreaksDto,
  MoodTrendsDto,
} from '../models/meditation.models';

@Injectable({ providedIn: 'root' })
export class MeditationService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  private formatDate(d: Date): string {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  logSession(dto: LogMeditationSessionRequest): Observable<MeditationSessionDto> {
    return this.http.post<MeditationSessionDto>(`${this.base}/api/meditation`, dto);
  }

  deleteSession(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/meditation/${id}`);
  }

  getMeditationHistory(startDate: Date, endDate: Date): Observable<MeditationSessionDto[]> {
    return this.http.get<MeditationSessionDto[]>(`${this.base}/api/meditation/history`, {
      params: {
        startDate: this.formatDate(startDate),
        endDate: this.formatDate(endDate),
      },
    });
  }

  getStreaks(): Observable<MeditationStreaksDto> {
    return this.http.get<MeditationStreaksDto>(`${this.base}/api/meditation/streaks`);
  }

  getMoodTrends(startDate: Date, endDate: Date): Observable<MoodTrendsDto> {
    return this.http.get<MoodTrendsDto>(`${this.base}/api/meditation/mood-trends`, {
      params: {
        startDate: this.formatDate(startDate),
        endDate: this.formatDate(endDate),
      },
    });
  }
}
