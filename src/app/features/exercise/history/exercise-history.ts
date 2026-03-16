import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { DatePickerModule } from 'primeng/datepicker';
import { AccordionModule } from 'primeng/accordion';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { toSignal } from '@angular/core/rxjs-interop';
import { ExerciseService } from '../../../core/services/exercise.service';
import { WorkoutDto } from '../../../core/models/exercise.models';

@Component({
  selector: 'app-exercise-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    TableModule,
    DatePickerModule,
    AccordionModule,
    ProgressSpinnerModule,
  ],
  template: `
    <div class="exercise-history p-3">
      <h2 class="text-xl font-semibold mt-0 mb-3">Workout History</h2>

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
            ariaLabel="Select date range for workout history"
          />
        </div>
        <p-button
          label="Load"
          icon="pi pi-search"
          (onClick)="loadHistory()"
          [disabled]="!dateRange() || historyLoading()"
          [loading]="historyLoading()"
          ariaLabel="Load workout history"
        />
      </div>

      @if (historyLoading()) {
        <div class="flex justify-content-center p-4">
          <p-progressSpinner aria-label="Loading workout history" />
        </div>
      } @else if (workouts().length === 0 && historySearched()) {
        <p class="text-color-secondary text-center p-4">No workouts found for the selected date range.</p>
      } @else {
        <p-accordion [multiple]="true">
          @for (workout of workouts(); track workout.id) {
            <p-accordion-panel [value]="workout.id.toString()">
              <p-accordion-header>
                {{ workout.name }} — {{ workout.date | date:'mediumDate' }}
              </p-accordion-header>
              <p-accordion-content>
                @if (workout.sets.length === 0) {
                  <p class="text-color-secondary m-0">No sets recorded.</p>
                } @else {
                  <p-table
                    [value]="workout.sets"
                    responsiveLayout="scroll"
                    [ariaLabel]="workout.name + ' sets'"
                  >
                    <ng-template pTemplate="header">
                      <tr>
                        <th scope="col">Exercise</th>
                        <th scope="col">Set #</th>
                        <th scope="col">Weight (kg)</th>
                        <th scope="col">Reps</th>
                        <th scope="col">RPE</th>
                        <th scope="col">Warmup</th>
                        <th scope="col">Est. 1RM</th>
                        <th scope="col"><span class="sr-only">Actions</span></th>
                      </tr>
                    </ng-template>
                    <ng-template pTemplate="body" let-s>
                      <tr>
                        <td>{{ exerciseName(s.exerciseId) }}</td>
                        <td>{{ s.setNumber }}</td>
                        <td>{{ s.weightKg }}</td>
                        <td>{{ s.reps }}</td>
                        <td>{{ s.rpe ?? '—' }}</td>
                        <td>
                          @if (s.isWarmup) {
                            <span class="pi pi-check text-green-500" aria-label="Warmup set"></span>
                          }
                        </td>
                        <td>{{ s.estimatedOneRepMaxKg != null ? s.estimatedOneRepMaxKg : '—' }}</td>
                        <td>
                          <p-button
                            icon="pi pi-chart-line"
                            [text]="true"
                            [rounded]="true"
                            size="small"
                            (onClick)="viewProgression(s.exerciseId)"
                            [ariaLabel]="'View progression for ' + exerciseName(s.exerciseId)"
                          />
                        </td>
                      </tr>
                    </ng-template>
                  </p-table>
                }
              </p-accordion-content>
            </p-accordion-panel>
          }
        </p-accordion>
      }
    </div>
  `,
})
export class ExerciseHistoryComponent {
  private exerciseService = inject(ExerciseService);
  private router = inject(Router);

  private readonly today = new Date();
  private readonly thirtyDaysAgo = new Date(
    this.today.getFullYear(),
    this.today.getMonth(),
    this.today.getDate() - 30
  );

  dateRange = signal<Date[]>([this.thirtyDaysAgo, this.today]);
  workouts = signal<WorkoutDto[]>([]);
  historyLoading = signal(false);
  historySearched = signal(false);

  exercises = toSignal(this.exerciseService.getExerciseLibrary());

  private exerciseMap = computed(() => {
    const list = this.exercises() ?? [];
    return new Map(list.map(e => [e.id, e.name]));
  });

  exerciseName(exerciseId: number): string {
    return this.exerciseMap().get(exerciseId) ?? 'Unknown';
  }

  loadHistory(): void {
    const range = this.dateRange();
    if (!range || range.length < 2 || !range[0] || !range[1]) return;
    this.historyLoading.set(true);
    this.historySearched.set(false);
    this.exerciseService.getWorkoutHistory(range[0], range[1]).subscribe({
      next: workouts => {
        this.workouts.set(workouts);
        this.historyLoading.set(false);
        this.historySearched.set(true);
      },
      error: () => {
        this.historyLoading.set(false);
        this.historySearched.set(true);
      },
    });
  }

  viewProgression(exerciseId: number): void {
    this.router.navigate(['/exercise/progression', exerciseId]);
  }
}
