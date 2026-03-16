import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FastingPeriodDto, FastingStreaksDto } from '../models/fasting.models';

@Injectable({ providedIn: 'root' })
export class FastingService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  private formatDate(d: Date): string {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  startFast(): Observable<FastingPeriodDto> {
    return this.http.post<FastingPeriodDto>(`${this.base}/api/fasting/start`, {});
  }

  endFast(): Observable<FastingPeriodDto> {
    return this.http.post<FastingPeriodDto>(`${this.base}/api/fasting/end`, {});
  }

  deleteFastingPeriod(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/fasting/${id}`);
  }

  getActiveFast(): Observable<FastingPeriodDto | null> {
    return this.http
      .get<FastingPeriodDto>(`${this.base}/api/fasting/active`, { observe: 'response' })
      .pipe(map((response) => (response.status === 204 ? null : response.body)));
  }

  getFastingHistory(startDate: Date, endDate: Date): Observable<FastingPeriodDto[]> {
    return this.http.get<FastingPeriodDto[]>(`${this.base}/api/fasting/history`, {
      params: {
        startDate: this.formatDate(startDate),
        endDate: this.formatDate(endDate),
      },
    });
  }

  getStreaks(): Observable<FastingStreaksDto> {
    return this.http.get<FastingStreaksDto>(`${this.base}/api/fasting/streaks`);
  }

  getLatestCompletedFast(): Observable<FastingPeriodDto | null> {
    const endDate = new Date();
    const startDate = new Date(
      endDate.getFullYear() - 1,
      endDate.getMonth(),
      endDate.getDate()
    );
    return this.getFastingHistory(startDate, endDate).pipe(
      map(periods => {
        const completed = periods.filter(p => p.endTime);
        if (!completed.length) return null;
        return completed.sort(
          (a, b) => new Date(b.endTime!).getTime() - new Date(a.endTime!).getTime()
        )[0];
      })
    );
  }
}
