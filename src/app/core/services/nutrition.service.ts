import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateCustomFoodRequest,
  LogMealRequest,
  SetNutritionGoalRequest,
  FoodDto,
  UsdaFoodResultDto,
  MealDto,
  MealItemDto,
  DailyNutritionSummaryDto,
  NutritionGoalDto,
} from '../models/nutrition.models';

@Injectable({ providedIn: 'root' })
export class NutritionService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  private formatDate(d: Date): string {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  getFoodLibrary(): Observable<FoodDto[]> {
    return this.http.get<FoodDto[]>(`${this.base}/api/nutrition/foods`);
  }

  searchUsda(query: string): Observable<UsdaFoodResultDto[]> {
    return this.http.get<UsdaFoodResultDto[]>(`${this.base}/api/nutrition/foods/search`, {
      params: { q: query },
    });
  }

  importFood(fdcId: number): Observable<FoodDto> {
    return this.http.post<FoodDto>(`${this.base}/api/nutrition/foods/import`, { fdcId });
  }

  createCustomFood(dto: CreateCustomFoodRequest): Observable<FoodDto> {
    return this.http.post<FoodDto>(`${this.base}/api/nutrition/foods`, dto);
  }

  deleteFood(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/nutrition/foods/${id}`);
  }

  logMeal(dto: LogMealRequest): Observable<MealDto> {
    return this.http.post<MealDto>(`${this.base}/api/nutrition/meals`, dto);
  }

  addMealItem(mealId: number, dto: Pick<MealItemDto, 'foodId' | 'servingQuantity'>): Observable<MealItemDto> {
    return this.http.post<MealItemDto>(
      `${this.base}/api/nutrition/meals/${mealId}/items`,
      dto
    );
  }

  updateMealItem(mealId: number, itemId: number, servingQuantity: number): Observable<void> {
    return this.http.put<void>(
      `${this.base}/api/nutrition/meals/${mealId}/items/${itemId}`,
      { servingQuantity }
    );
  }

  deleteMeal(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/nutrition/meals/${id}`);
  }

  deleteMealItem(mealId: number, itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/nutrition/meals/${mealId}/items/${itemId}`);
  }

  getMealHistory(startDate: Date, endDate: Date): Observable<MealDto[]> {
    return this.http.get<MealDto[]>(`${this.base}/api/nutrition/meals`, {
      params: {
        startDate: this.formatDate(startDate),
        endDate: this.formatDate(endDate),
      },
    });
  }

  getDailySummary(date?: Date): Observable<DailyNutritionSummaryDto> {
    const params: Record<string, string> = {};
    if (date) {
      params['date'] = this.formatDate(date);
    }
    return this.http.get<DailyNutritionSummaryDto>(`${this.base}/api/nutrition/summary`, { params });
  }

  getCurrentGoal(): Observable<NutritionGoalDto> {
    return this.http.get<NutritionGoalDto>(`${this.base}/api/nutrition/goals/current`);
  }

  setGoal(dto: SetNutritionGoalRequest): Observable<NutritionGoalDto> {
    return this.http.post<NutritionGoalDto>(`${this.base}/api/nutrition/goals`, dto);
  }
}
