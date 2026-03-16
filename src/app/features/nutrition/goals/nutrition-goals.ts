import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { switchMap, startWith, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { NutritionService } from '../../../core/services/nutrition.service';

@Component({
  selector: 'app-nutrition-goals',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CardModule,
    ButtonModule,
    InputNumberModule,
    MessageModule,
    ProgressSpinnerModule,
  ],
  template: `
    <div class="nutrition-goals p-3">
      <h2 class="text-xl font-semibold mt-0 mb-3">Nutrition Goals</h2>

      <!-- Current Goal -->
      <p-card header="Current Goal" styleClass="mb-4">
        @if (currentGoal() === undefined) {
          <div class="flex justify-content-center p-3">
            <p-progressSpinner aria-label="Loading current goal" />
          </div>
        } @else if (currentGoal() === null) {
          <p class="text-color-secondary m-0">No goal set yet. Use the form below to set one.</p>
        } @else {
          <div class="grid">
            <div class="col-6 md:col-3">
              <div class="text-sm text-color-secondary mb-1">Calories</div>
              <div class="text-xl font-bold">{{ currentGoal()!.caloriesTarget }} kcal</div>
            </div>
            <div class="col-6 md:col-3">
              <div class="text-sm text-color-secondary mb-1">Protein</div>
              <div class="text-xl font-bold">{{ currentGoal()!.proteinGrams }}g</div>
            </div>
            <div class="col-6 md:col-3">
              <div class="text-sm text-color-secondary mb-1">Carbs</div>
              <div class="text-xl font-bold">{{ currentGoal()!.carbsGrams }}g</div>
            </div>
            <div class="col-6 md:col-3">
              <div class="text-sm text-color-secondary mb-1">Fat</div>
              <div class="text-xl font-bold">{{ currentGoal()!.fatGrams }}g</div>
            </div>
          </div>
          <p class="text-sm text-color-secondary mt-3 mb-0">
            Effective: {{ currentGoal()!.effectiveDate }}
          </p>
        }
      </p-card>

      <!-- Set New Goal -->
      <p-card header="Set New Goal">
        @if (saveSuccess()) {
          <p-message severity="success" text="Goal saved successfully!" styleClass="mb-3 w-full" />
        }
        <form [formGroup]="goalForm" (ngSubmit)="submitGoal()" class="flex flex-column gap-3">
          <div class="grid">
            <div class="col-12 md:col-6 flex flex-column gap-1">
              <label for="caloriesTarget" class="font-semibold">
                Calories Target (kcal) <span aria-hidden="true">*</span>
              </label>
              <p-inputNumber
                inputId="caloriesTarget"
                formControlName="caloriesTarget"
                [min]="0"
                [showButtons]="true"
                ariaLabel="Calories target"
              />
            </div>
            <div class="col-12 md:col-6 flex flex-column gap-1">
              <label for="proteinGrams" class="font-semibold">
                Protein (g) <span aria-hidden="true">*</span>
              </label>
              <p-inputNumber
                inputId="proteinGrams"
                formControlName="proteinGrams"
                [min]="0"
                [showButtons]="true"
                ariaLabel="Protein grams target"
              />
            </div>
          </div>
          <div class="grid">
            <div class="col-12 md:col-6 flex flex-column gap-1">
              <label for="carbsGrams" class="font-semibold">
                Carbs (g) <span aria-hidden="true">*</span>
              </label>
              <p-inputNumber
                inputId="carbsGrams"
                formControlName="carbsGrams"
                [min]="0"
                [showButtons]="true"
                ariaLabel="Carbs grams target"
              />
            </div>
            <div class="col-12 md:col-6 flex flex-column gap-1">
              <label for="fatGrams" class="font-semibold">
                Fat (g) <span aria-hidden="true">*</span>
              </label>
              <p-inputNumber
                inputId="fatGrams"
                formControlName="fatGrams"
                [min]="0"
                [showButtons]="true"
                ariaLabel="Fat grams target"
              />
            </div>
          </div>
          <div class="flex gap-2">
            <p-button
              type="submit"
              label="Save Goal"
              [loading]="saving()"
              [disabled]="goalForm.invalid || saving()"
              ariaLabel="Save nutrition goal"
            />
          </div>
        </form>
      </p-card>
    </div>
  `,
})
export class NutritionGoalsComponent {
  private nutritionService = inject(NutritionService);
  private fb = inject(FormBuilder);

  private refresh$ = new Subject<void>();

  currentGoal = toSignal(
    this.refresh$.pipe(
      startWith(undefined),
      switchMap(() => this.nutritionService.getCurrentGoal().pipe(catchError(() => of(null))))
    )
  );

  saving = signal(false);
  saveSuccess = signal(false);

  goalForm = this.fb.group({
    caloriesTarget: [2000, [Validators.required, Validators.min(0)]],
    proteinGrams: [150, [Validators.required, Validators.min(0)]],
    carbsGrams: [200, [Validators.required, Validators.min(0)]],
    fatGrams: [65, [Validators.required, Validators.min(0)]],
  });

  submitGoal(): void {
    if (this.goalForm.invalid) return;
    this.saving.set(true);
    this.saveSuccess.set(false);
    const v = this.goalForm.getRawValue();
    this.nutritionService.setGoal({
      caloriesTarget: v.caloriesTarget!,
      proteinGrams: v.proteinGrams!,
      carbsGrams: v.carbsGrams!,
      fatGrams: v.fatGrams!,
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.saveSuccess.set(true);
        this.refresh$.next();
      },
      error: () => this.saving.set(false),
    });
  }
}
