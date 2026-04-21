import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, Validators } from '@angular/forms';
import { Subject, forkJoin, of } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';
import { MessageService } from 'primeng/api';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { ProgressBarModule } from 'primeng/progressbar';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { NutritionService } from '../../../core/services/nutrition.service';
import { MealDto, FoodDto } from '../../../core/models/nutrition.models';

const MEAL_TYPE_LABELS: Record<number, string> = {
  0: 'Breakfast',
  1: 'Lunch',
  2: 'Dinner',
  3: 'Snack',
};

@Component({
  selector: 'app-nutrition-today',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    CardModule,
    ButtonModule,
    ProgressBarModule,
    ProgressSpinnerModule,
    DialogModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    ToastModule,
    BaseChartDirective,
  ],
  providers: [MessageService],
  template: `
    <p-toast />
    <div class="nutrition-today p-3">
      @if (!summary()) {
        <div class="flex justify-content-center p-5">
          <p-progressSpinner aria-label="Loading nutrition data" />
        </div>
      } @else {
        <!-- Macro Summary -->
        <p-card styleClass="mb-3">
          <div class="flex flex-column gap-3">
            <div>
              <div class="flex justify-content-between mb-1">
                <span class="font-semibold">Calories</span>
                <span class="text-sm text-color-secondary">
                  {{ summary()!.totals.calories | number:'1.0-0' }} /
                  {{ summary()!.goal?.caloriesTarget ?? '—' }} kcal
                </span>
              </div>
              <p-progressBar [value]="caloriePercent()" [showValue]="false" ariaLabel="Calories progress" />
            </div>
            <div class="flex align-items-center gap-2">
              <span class="w-5rem text-sm">Protein</span>
              <p-progressBar [value]="proteinPercent()" [showValue]="false" styleClass="flex-1" ariaLabel="Protein progress" />
              <span class="ml-2 text-sm text-color-secondary w-4rem text-right">{{ summary()!.totals.proteinGrams | number:'1.0-0' }}g</span>
            </div>
            <div class="flex align-items-center gap-2">
              <span class="w-5rem text-sm">Carbs</span>
              <p-progressBar [value]="carbsPercent()" [showValue]="false" styleClass="flex-1" ariaLabel="Carbs progress" />
              <span class="ml-2 text-sm text-color-secondary w-4rem text-right">{{ summary()!.totals.carbsGrams | number:'1.0-0' }}g</span>
            </div>
            <div class="flex align-items-center gap-2">
              <span class="w-5rem text-sm">Fat</span>
              <p-progressBar [value]="fatPercent()" [showValue]="false" styleClass="flex-1" ariaLabel="Fat progress" />
              <span class="ml-2 text-sm text-color-secondary w-4rem text-right">{{ summary()!.totals.fatGrams | number:'1.0-0' }}g</span>
            </div>
          </div>

          @if (summary()!.totals.calories > 0) {
            <div class="flex justify-content-center mt-3" style="max-height: 200px;">
              <canvas
                baseChart
                [data]="donutChartData()"
                type="doughnut"
                [options]="{ responsive: true, maintainAspectRatio: true, plugins: { legend: { position: 'bottom' } } }"
                aria-label="Macro distribution chart"
              ></canvas>
            </div>
          }
        </p-card>

        <!-- Add Meal Button -->
        <div class="mb-3">
          <p-button
            label="+ Add Meal"
            icon="pi pi-plus"
            (onClick)="openAddMealDialog()"
            ariaLabel="Add meal"
          />
        </div>

        <!-- Meal Groups -->
        @for (group of mealGroups(); track group.mealType) {
          <p-card [header]="group.label" styleClass="mb-3">
            @if (group.meals.length === 0) {
              <p class="text-color-secondary m-0 text-sm">No entries.</p>
            } @else {
              @for (meal of group.meals; track meal.id) {
                <div class="mb-3">
                  <div class="flex justify-content-between align-items-center mb-1">
                    @if (meal.notes) {
                      <p class="text-sm text-color-secondary m-0">{{ meal.notes }}</p>
                    } @else {
                      <span></span>
                    }
                    <p-button
                      icon="pi pi-trash"
                      severity="danger"
                      [text]="true"
                      [rounded]="true"
                      size="small"
                      (onClick)="deleteMeal(meal.id)"
                      ariaLabel="Delete meal"
                    />
                  </div>
                  @for (item of meal.items; track item.id) {
                    <div class="flex justify-content-between align-items-center py-1 border-bottom-1 surface-border">
                      <div class="flex flex-column">
                        <span class="font-medium">{{ item.foodName }}</span>
                        <span class="text-xs text-color-secondary">
                          {{ item.servingQuantity }} serving · {{ item.calories | number:'1.0-0' }} kcal
                        </span>
                      </div>
                      <p-button
                        icon="pi pi-trash"
                        severity="danger"
                        [text]="true"
                        [rounded]="true"
                        size="small"
                        (onClick)="deleteMealItem(meal.id, item.id)"
                        [ariaLabel]="'Delete ' + item.foodName"
                      />
                    </div>
                  }
                </div>
              }
            }
          </p-card>
        }
      }

      <!-- Unified Add Meal Dialog -->
      <p-dialog
        header="Add Meal"
        [(visible)]="addMealDialogVisible"
        [modal]="true"
        [style]="{ width: '550px' }"
        [draggable]="false"
        ariaLabel="Add meal"
      >
        <div class="flex flex-column gap-4">
          <!-- Section A: Meal Details -->
          <div class="flex flex-column gap-3">
            <div class="flex flex-column gap-1">
              <label for="mealType" class="font-semibold">Meal Type</label>
              <p-select
                inputId="mealType"
                [formControl]="addMealForm.controls.mealType"
                [options]="mealTypeOptions"
                optionLabel="label"
                optionValue="value"
                placeholder="Select meal type"
                styleClass="w-full"
              />
            </div>
            <div class="flex flex-column gap-1">
              <label for="mealNotes" class="font-semibold">Notes (optional)</label>
              <input pInputText id="mealNotes" [formControl]="addMealForm.controls.notes" placeholder="e.g. post-workout" />
            </div>
          </div>

          <!-- Section B: Food Picker -->
          <div class="flex flex-column gap-2">
            <span class="font-semibold">Add Foods</span>
            <input
              pInputText
              placeholder="Search foods..."
              [value]="foodSearchText()"
              (input)="foodSearchText.set($any($event.target).value)"
              aria-label="Search food library"
            />
            <div style="max-height: 200px; overflow-y: auto;" role="list">
              @for (food of filteredFoods(); track food.id) {
                <div
                  class="flex justify-content-between align-items-center p-2 cursor-pointer border-round hover:surface-hover"
                  [class.surface-200]="selectedFood()?.id === food.id"
                  (click)="selectedFood.set(food)"
                  (keydown.enter)="selectedFood.set(food)"
                  role="listitem"
                  tabindex="0"
                  [attr.aria-selected]="selectedFood()?.id === food.id"
                  [attr.aria-label]="food.name + ', ' + food.caloriesPerServing + ' kcal per serving'"
                >
                  <div>
                    <span class="font-medium">{{ food.name }}</span>
                    @if (food.brand) {
                      <span class="text-sm text-color-secondary ml-1">({{ food.brand }})</span>
                    }
                  </div>
                  <span class="text-sm text-color-secondary">{{ food.caloriesPerServing }} kcal</span>
                </div>
              }
            </div>
            @if (selectedFood()) {
              <div class="flex flex-column gap-1">
                <label for="servingQty" class="font-semibold">Servings</label>
                <p-inputNumber
                  inputId="servingQty"
                  [ngModel]="servingQuantity()"
                  (ngModelChange)="servingQuantity.set($event)"
                  [min]="0.1"
                  [step]="0.5"
                  [showButtons]="true"
                  ariaLabel="Serving quantity"
                />
              </div>
            }
            <div>
              <p-button
                label="Add Food"
                icon="pi pi-plus"
                size="small"
                severity="secondary"
                [disabled]="!selectedFood() || servingQuantity() <= 0"
                (onClick)="stageFood()"
                ariaLabel="Add food to meal"
              />
            </div>
          </div>

          <!-- Section C: Staged Items -->
          <div class="flex flex-column gap-2">
            <span class="font-semibold">Foods in this meal</span>
            @if (pendingItems().length === 0) {
              <p class="text-color-secondary text-sm m-0">No foods added yet.</p>
            } @else {
              @for (item of pendingItems(); track $index) {
                <div class="flex justify-content-between align-items-center py-1 border-bottom-1 surface-border">
                  <span class="font-medium">{{ item.food.name }} <span class="text-sm text-color-secondary">× {{ item.qty }}</span></span>
                  <p-button
                    icon="pi pi-trash"
                    severity="danger"
                    [text]="true"
                    [rounded]="true"
                    size="small"
                    (onClick)="removePendingItem($index)"
                    [ariaLabel]="'Remove ' + item.food.name"
                  />
                </div>
              }
            }
          </div>
        </div>

        <ng-template pTemplate="footer">
          <p-button
            label="Cancel"
            severity="secondary"
            (onClick)="closeAddMealDialog()"
            ariaLabel="Cancel"
          />
          <p-button
            label="Save"
            [loading]="addMealLoading()"
            [disabled]="addMealForm.invalid || addMealLoading()"
            (onClick)="submitAddMeal()"
            ariaLabel="Save meal"
          />
        </ng-template>
      </p-dialog>
    </div>
  `,
})
export class NutritionTodayComponent {
  private nutritionService = inject(NutritionService);
  private fb = inject(FormBuilder);
  private messageService = inject(MessageService);

  private refresh$ = new Subject<void>();

  summary = toSignal(
    this.refresh$.pipe(
      startWith(undefined),
      switchMap(() => this.nutritionService.getDailySummary())
    )
  );

  foodLibrary = toSignal(this.nutritionService.getFoodLibrary());

  addMealLoading = signal(false);
  addMealDialogVisible = signal(false);
  selectedFood = signal<FoodDto | null>(null);
  foodSearchText = signal('');
  servingQuantity = signal(1);
  pendingItems = signal<{ food: FoodDto; qty: number }[]>([]);

  addMealForm = this.fb.group({
    mealType: [0, Validators.required],
    notes: [''],
  });

  readonly mealTypeOptions = [
    { label: 'Breakfast', value: 0 },
    { label: 'Lunch', value: 1 },
    { label: 'Dinner', value: 2 },
    { label: 'Snack', value: 3 },
  ];

  private readonly today = new Date();
  private readonly todayStr = (() => {
    const d = this.today;
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  })();

  mealGroups = computed(() => {
    const meals = this.summary()?.meals ?? [];
    return [0, 1, 2, 3].map(type => ({
      mealType: type,
      label: MEAL_TYPE_LABELS[type],
      meals: meals.filter((m: MealDto) => m.mealType === type),
    }));
  });

  caloriePercent = computed(() => {
    const s = this.summary();
    if (!s?.goal) return 0;
    return Math.min(100, (s.totals.calories / s.goal.caloriesTarget) * 100);
  });

  proteinPercent = computed(() => {
    const s = this.summary();
    if (!s?.goal) return 0;
    return Math.min(100, (s.totals.proteinGrams / s.goal.proteinGrams) * 100);
  });

  carbsPercent = computed(() => {
    const s = this.summary();
    if (!s?.goal) return 0;
    return Math.min(100, (s.totals.carbsGrams / s.goal.carbsGrams) * 100);
  });

  fatPercent = computed(() => {
    const s = this.summary();
    if (!s?.goal) return 0;
    return Math.min(100, (s.totals.fatGrams / s.goal.fatGrams) * 100);
  });

  donutChartData = computed<ChartData<'doughnut'>>(() => {
    const t = this.summary()?.totals;
    if (!t) return { labels: [], datasets: [] };
    return {
      labels: ['Protein', 'Carbs', 'Fat'],
      datasets: [{
        data: [t.proteinGrams * 4, t.carbsGrams * 4, t.fatGrams * 9],
        backgroundColor: ['#22c55e', '#3b82f6', '#f59e0b'],
      }],
    };
  });

  filteredFoods = computed(() => {
    const q = this.foodSearchText().toLowerCase();
    const foods = this.foodLibrary() ?? [];
    if (!q) return foods;
    return foods.filter(f => f.name.toLowerCase().includes(q) || (f.brand ?? '').toLowerCase().includes(q));
  });

  openAddMealDialog(): void {
    this.addMealForm.reset({ mealType: 0, notes: '' });
    this.pendingItems.set([]);
    this.selectedFood.set(null);
    this.foodSearchText.set('');
    this.servingQuantity.set(1);
    this.addMealDialogVisible.set(true);
  }

  closeAddMealDialog(): void {
    this.addMealDialogVisible.set(false);
  }

  stageFood(): void {
    const food = this.selectedFood();
    const qty = this.servingQuantity();
    if (!food || qty <= 0) return;
    this.pendingItems.update(items => [...items, { food, qty }]);
    this.selectedFood.set(null);
    this.foodSearchText.set('');
    this.servingQuantity.set(1);
  }

  removePendingItem(index: number): void {
    this.pendingItems.update(items => items.filter((_, i) => i !== index));
  }

  submitAddMeal(): void {
    if (this.addMealForm.invalid) return;
    this.addMealLoading.set(true);
    const { mealType, notes } = this.addMealForm.getRawValue();
    this.nutritionService.logMeal({
      date: this.todayStr,
      mealType: mealType!,
      notes: notes ?? undefined,
      items: [],
    }).subscribe({
      next: (newMeal) => {
        const pending = this.pendingItems();
        const itemCalls = pending.length > 0
          ? forkJoin(pending.map(item =>
              this.nutritionService.addMealItem(newMeal.id, {
                foodId: item.food.id,
                servingQuantity: item.qty,
              })
            ))
          : of([]);

        itemCalls.subscribe({
          next: () => {
            this.addMealLoading.set(false);
            this.closeAddMealDialog();
            this.pendingItems.set([]);
            this.addMealForm.reset({ mealType: 0, notes: '' });
            this.refresh$.next();
          },
          error: () => {
            this.addMealLoading.set(false);
            this.closeAddMealDialog();
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to add meal items. Please try again.' });
          },
        });
      },
      error: () => {
        this.addMealLoading.set(false);
        this.closeAddMealDialog();
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to add meal. Please try again.' });
      },
    });
  }

  deleteMeal(mealId: number): void {
    this.nutritionService.deleteMeal(mealId).subscribe({
      next: () => this.refresh$.next(),
    });
  }

  deleteMealItem(mealId: number, itemId: number): void {
    this.nutritionService.deleteMealItem(mealId, itemId).subscribe({
      next: () => this.refresh$.next(),
    });
  }
}
