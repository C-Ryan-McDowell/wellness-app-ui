import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { NutritionService } from '../../../core/services/nutrition.service';
import { MealDto } from '../../../core/models/nutrition.models';

const MEAL_TYPE_LABELS: Record<number, string> = {
  0: 'Breakfast',
  1: 'Lunch',
  2: 'Dinner',
  3: 'Snack',
};

interface MealGroup {
  date: string;
  meals: MealDto[];
}

@Component({
  selector: 'app-nutrition-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    DatePickerModule,
    ProgressSpinnerModule,
  ],
  template: `
    <div class="nutrition-history p-3">
      <h2 class="text-xl font-semibold mt-0 mb-3">Meal History</h2>

      <div class="flex flex-wrap gap-3 align-items-end mb-4">
        <div class="flex flex-column gap-1">
          <label for="historyDateRange" class="font-semibold">Date Range</label>
          <p-datepicker
            inputId="historyDateRange"
            selectionMode="range"
            [ngModel]="dateRange()"
            (ngModelChange)="dateRange.set($event)"
            [showIcon]="true"
            placeholder="Select date range"
            ariaLabel="Select date range for meal history"
          />
        </div>
        <p-button
          label="Load"
          icon="pi pi-search"
          (onClick)="loadHistory()"
          [disabled]="!dateRange() || loading()"
          [loading]="loading()"
          ariaLabel="Load meal history"
        />
      </div>

      @if (loading()) {
        <div class="flex justify-content-center p-4">
          <p-progressSpinner aria-label="Loading meal history" />
        </div>
      } @else if (groupedMeals().length === 0 && searched()) {
        <p class="text-color-secondary text-center p-4">No meals found for the selected date range.</p>
      } @else {
        @for (group of groupedMeals(); track group.date) {
          <p-card [header]="group.date" styleClass="mb-3">
            @for (meal of group.meals; track meal.id) {
              <div class="mb-3">
                <div class="flex align-items-center gap-2 mb-2">
                  <span class="font-semibold text-sm surface-200 px-2 py-1 border-round">
                    {{ mealTypeLabel(meal.mealType) }}
                  </span>
                  @if (meal.notes) {
                    <span class="text-sm text-color-secondary">{{ meal.notes }}</span>
                  }
                </div>
                @if (meal.items.length === 0) {
                  <p class="text-sm text-color-secondary m-0 ml-2">No items logged.</p>
                } @else {
                  @for (item of meal.items; track item.id) {
                    <div class="flex justify-content-between align-items-center py-1 border-bottom-1 surface-border ml-2">
                      <span class="font-medium">{{ item.foodName }}</span>
                      <span class="text-sm text-color-secondary">
                        {{ item.servingQuantity }}× · {{ item.calories | number:'1.0-0' }} kcal ·
                        P {{ item.proteinGrams | number:'1.0-0' }}g ·
                        C {{ item.carbsGrams | number:'1.0-0' }}g ·
                        F {{ item.fatGrams | number:'1.0-0' }}g
                      </span>
                    </div>
                  }
                }
              </div>
            }
          </p-card>
        }
      }
    </div>
  `,
})
export class NutritionHistoryComponent {
  private nutritionService = inject(NutritionService);

  dateRange = signal<Date[] | null>(null);
  meals = signal<MealDto[]>([]);
  loading = signal(false);
  searched = signal(false);

  groupedMeals = computed<MealGroup[]>(() => {
    const all = this.meals();
    const map = new Map<string, MealDto[]>();
    for (const meal of all) {
      const existing = map.get(meal.date) ?? [];
      existing.push(meal);
      map.set(meal.date, existing);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, ms]) => ({ date, meals: ms }));
  });

  mealTypeLabel(type: number): string {
    return MEAL_TYPE_LABELS[type] ?? 'Unknown';
  }

  loadHistory(): void {
    const range = this.dateRange();
    if (!range || range.length < 2 || !range[0] || !range[1]) return;
    this.loading.set(true);
    this.searched.set(false);
    this.nutritionService.getMealHistory(range[0], range[1]).subscribe({
      next: meals => {
        this.meals.set(meals);
        this.loading.set(false);
        this.searched.set(true);
      },
      error: () => {
        this.loading.set(false);
        this.searched.set(true);
      },
    });
  }
}
