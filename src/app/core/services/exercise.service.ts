import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateExerciseRequest,
  LogWorkoutRequest,
  AddWorkoutSetRequest,
  UpdateOneRepMaxRequest,
  ExerciseDto,
  WorkoutSetDto,
  WorkoutDto,
  OneRepMaxDto,
  ProgressionDataPointDto,
  LiftRecommendationDto,
} from '../models/exercise.models';

@Injectable({ providedIn: 'root' })
export class ExerciseService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  private formatDate(d: Date): string {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  getExerciseLibrary(): Observable<ExerciseDto[]> {
    return this.http.get<ExerciseDto[]>(`${this.base}/api/exercise/exercises`);
  }

  createExercise(dto: CreateExerciseRequest): Observable<ExerciseDto> {
    return this.http.post<ExerciseDto>(`${this.base}/api/exercise/exercises`, dto);
  }

  deleteExercise(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/exercise/exercises/${id}`);
  }

  logWorkout(dto: LogWorkoutRequest): Observable<WorkoutDto> {
    return this.http.post<WorkoutDto>(`${this.base}/api/exercise/workouts`, dto);
  }

  addWorkoutSet(workoutId: number, dto: AddWorkoutSetRequest): Observable<WorkoutSetDto> {
    return this.http.post<WorkoutSetDto>(
      `${this.base}/api/exercise/workouts/${workoutId}/sets`,
      dto
    );
  }

  deleteWorkout(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/exercise/workouts/${id}`);
  }

  updateOneRepMax(exerciseId: number, dto: UpdateOneRepMaxRequest): Observable<OneRepMaxDto> {
    return this.http.put<OneRepMaxDto>(
      `${this.base}/api/exercise/exercises/${exerciseId}/one-rep-max`,
      dto
    );
  }

  getWorkoutHistory(startDate: Date, endDate: Date): Observable<WorkoutDto[]> {
    return this.http.get<WorkoutDto[]>(`${this.base}/api/exercise/workouts`, {
      params: {
        startDate: this.formatDate(startDate),
        endDate: this.formatDate(endDate),
      },
    });
  }

  getProgressionTrends(exerciseId: number): Observable<ProgressionDataPointDto[]> {
    return this.http.get<ProgressionDataPointDto[]>(
      `${this.base}/api/exercise/exercises/${exerciseId}/progression`
    );
  }

  getLiftRecommendations(): Observable<LiftRecommendationDto[]> {
    return this.http.get<LiftRecommendationDto[]>(`${this.base}/api/exercise/recommendations`);
  }
}
