import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PanelModule } from 'primeng/panel';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { CheckboxModule } from 'primeng/checkbox';
import { toSignal } from '@angular/core/rxjs-interop';
import { ExerciseService } from '../../../core/services/exercise.service';
import { LiftRecommendationDto, WorkoutDto } from '../../../core/models/exercise.models';

const PROGRESSION_TYPE_LABELS: Record<number, string> = {
  0: 'Linear',
  1: '%1RM',
  2: 'RPE',
};

interface MuscleGroupGroup {
  muscleGroup: string;
  recommendations: LiftRecommendationDto[];
}

@Component({
  selector: 'app-exercise-today',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    PanelModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    TableModule,
    TagModule,
    MessageModule,
    ProgressSpinnerModule,
    CheckboxModule,
  ],
  template: `
    <div class="exercise-today p-3">

      <!-- Lift Recommendations Panel -->
      <p-panel header="Today's Recommendations" styleClass="mb-3">
        @if (recommendations() === undefined) {
          <div class="flex justify-content-center p-4">
            <p-progressSpinner aria-label="Loading recommendations" />
          </div>
        } @else if (recommendationsByMuscleGroup().length === 0) {
          <p class="text-color-secondary m-0">No recommendations available.</p>
        } @else {
          @for (group of recommendationsByMuscleGroup(); track group.muscleGroup) {
            <div class="mb-3">
              <h3 class="text-base font-semibold mt-0 mb-2">{{ group.muscleGroup }}</h3>
              <p-table
                [value]="group.recommendations"
                responsiveLayout="scroll"
                [ariaLabel]="group.muscleGroup + ' recommendations'"
              >
                <ng-template pTemplate="header">
                  <tr>
                    <th scope="col">Exercise</th>
                    <th scope="col">Type</th>
                    <th scope="col">Suggested Weight (kg)</th>
                    <th scope="col">Suggested Reps</th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-rec>
                  <tr>
                    <td>{{ rec.exerciseName }}</td>
                    <td>
                      <p-tag [value]="progressionTypeLabel(rec.progressionType)" />
                    </td>
                    <td>
                      @if (rec.suggestedWeightKg != null) {
                        {{ rec.suggestedWeightKg }}
                      } @else if (rec.progressionType === 1) {
                        <p-message severity="warn" text="No 1RM set" />
                      } @else {
                        —
                      }
                    </td>
                    <td>{{ rec.suggestedReps ?? '—' }}</td>
                  </tr>
                </ng-template>
              </p-table>
            </div>
          }
        }
      </p-panel>

      <!-- Log Workout Panel -->
      <p-panel header="Log Workout">
        @if (!activeWorkout()) {
          <!-- Start Workout Form -->
          <div class="flex flex-column gap-3">
            <div class="flex flex-column gap-1">
              <label for="workoutName" class="font-semibold">Workout Name <span aria-hidden="true">*</span></label>
              <input
                pInputText
                id="workoutName"
                [ngModel]="workoutName()"
                (ngModelChange)="workoutName.set($event)"
                placeholder="e.g. Push Day"
                aria-label="Workout name"
              />
            </div>
            <div class="flex flex-column gap-1">
              <label for="workoutDuration" class="font-semibold">Duration (minutes)</label>
              <p-inputNumber
                inputId="workoutDuration"
                [ngModel]="workoutDuration()"
                (ngModelChange)="workoutDuration.set($event)"
                [min]="0"
                placeholder="Optional"
                ariaLabel="Workout duration in minutes"
              />
            </div>
            <p-button
              label="Start Workout"
              icon="pi pi-play"
              [loading]="startingWorkout()"
              [disabled]="!workoutName().trim() || startingWorkout()"
              (onClick)="startWorkout()"
              ariaLabel="Start workout"
            />
          </div>
        } @else {
          <!-- Active Workout -->
          <div class="mb-3">
            <span class="font-semibold text-lg">{{ activeWorkout()!.name }}</span>
          </div>

          <!-- Add Set Form -->
          <div class="flex flex-column gap-3 mb-4 p-3 surface-50 border-round">
            <h3 class="m-0 text-base font-semibold">Add Set</h3>
            <div class="flex flex-wrap gap-3">
              <div class="flex flex-column gap-1">
                <label for="setExercise" class="font-semibold">Exercise <span aria-hidden="true">*</span></label>
                <p-select
                  inputId="setExercise"
                  [options]="exercises() ?? []"
                  optionLabel="name"
                  optionValue="id"
                  [ngModel]="selectedExerciseId()"
                  (ngModelChange)="selectedExerciseId.set($event)"
                  placeholder="Select exercise"
                  ariaLabel="Select exercise"
                />
              </div>
              <div class="flex flex-column gap-1">
                <label for="setNumber" class="font-semibold">Set #</label>
                <p-inputNumber
                  inputId="setNumber"
                  [ngModel]="setNumber()"
                  (ngModelChange)="setNumber.set($event)"
                  [min]="1"
                  ariaLabel="Set number"
                />
              </div>
              <div class="flex flex-column gap-1">
                <label for="setWeight" class="font-semibold">Weight (kg) <span aria-hidden="true">*</span></label>
                <p-inputNumber
                  inputId="setWeight"
                  [ngModel]="setWeight()"
                  (ngModelChange)="setWeight.set($event)"
                  [min]="0"
                  [maxFractionDigits]="2"
                  placeholder="e.g. 80"
                  ariaLabel="Set weight in kilograms"
                />
              </div>
              <div class="flex flex-column gap-1">
                <label for="setReps" class="font-semibold">Reps <span aria-hidden="true">*</span></label>
                <p-inputNumber
                  inputId="setReps"
                  [ngModel]="setReps()"
                  (ngModelChange)="setReps.set($event)"
                  [min]="0"
                  placeholder="e.g. 8"
                  ariaLabel="Number of reps"
                />
              </div>
              <div class="flex flex-column gap-1">
                <label for="setRpe" class="font-semibold">RPE</label>
                <p-inputNumber
                  inputId="setRpe"
                  [ngModel]="setRpe()"
                  (ngModelChange)="setRpe.set($event)"
                  [min]="1"
                  [max]="10"
                  [maxFractionDigits]="1"
                  placeholder="Optional"
                  ariaLabel="RPE rating"
                />
              </div>
              <div class="flex flex-column gap-1 justify-content-end">
                <div class="flex align-items-center gap-2">
                  <p-checkbox
                    inputId="isWarmup"
                    [binary]="true"
                    [ngModel]="isWarmup()"
                    (ngModelChange)="isWarmup.set($event)"
                  />
                  <label for="isWarmup">Warmup</label>
                </div>
              </div>
            </div>
            <p-button
              label="Add Set"
              icon="pi pi-plus"
              [loading]="addingSet()"
              [disabled]="!canAddSet() || addingSet()"
              (onClick)="addSet()"
              ariaLabel="Add set to workout"
            />
          </div>

          <!-- Sets Table -->
          @if (activeWorkout()!.sets.length > 0) {
            <p-table
              [value]="activeWorkout()!.sets"
              responsiveLayout="scroll"
              ariaLabel="Workout sets"
              styleClass="mb-3"
            >
              <ng-template pTemplate="header">
                <tr>
                  <th scope="col">Exercise</th>
                  <th scope="col">Set #</th>
                  <th scope="col">Weight (kg)</th>
                  <th scope="col">Reps</th>
                  <th scope="col">RPE</th>
                  <th scope="col">Warmup</th>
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
                </tr>
              </ng-template>
            </p-table>
          }

          <p-button
            label="Finish Workout"
            icon="pi pi-stop"
            severity="secondary"
            (onClick)="finishWorkout()"
            ariaLabel="Finish workout"
          />
        }
      </p-panel>

    </div>
  `,
})
export class ExerciseTodayComponent {
  private exerciseService = inject(ExerciseService);

  recommendations = toSignal(this.exerciseService.getLiftRecommendations());
  exercises = toSignal(this.exerciseService.getExerciseLibrary());

  activeWorkout = signal<WorkoutDto | null>(null);
  workoutName = signal('');
  workoutDuration = signal<number | null>(null);
  startingWorkout = signal(false);

  selectedExerciseId = signal<number | null>(null);
  setWeight = signal<number | null>(null);
  setReps = signal<number | null>(null);
  setRpe = signal<number | null>(null);
  isWarmup = signal(false);
  setNumber = signal(1);
  addingSet = signal(false);

  private exerciseMap = computed(() => {
    const list = this.exercises() ?? [];
    return new Map(list.map(e => [e.id, e.name]));
  });

  recommendationsByMuscleGroup = computed<MuscleGroupGroup[]>(() => {
    const recs = this.recommendations() ?? [];
    const exerciseList = this.exercises() ?? [];
    const exMap = new Map(exerciseList.map(e => [e.id, e]));
    const map = new Map<string, LiftRecommendationDto[]>();
    for (const rec of recs) {
      const exercise = exMap.get(rec.exerciseId);
      const mg = exercise?.muscleGroup ?? 'Other';
      const existing = map.get(mg) ?? [];
      existing.push(rec);
      map.set(mg, existing);
    }
    return Array.from(map.entries()).map(([muscleGroup, recommendations]) => ({ muscleGroup, recommendations }));
  });

  canAddSet = computed(() =>
    this.selectedExerciseId() !== null &&
    this.setWeight() !== null &&
    this.setReps() !== null
  );

  exerciseName(exerciseId: number): string {
    return this.exerciseMap().get(exerciseId) ?? 'Unknown';
  }

  progressionTypeLabel(value: number): string {
    return PROGRESSION_TYPE_LABELS[value] ?? 'Unknown';
  }

  private formatDate(d: Date): string {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  startWorkout(): void {
    const name = this.workoutName().trim();
    if (!name) return;
    this.startingWorkout.set(true);
    this.exerciseService.logWorkout({
      date: this.formatDate(new Date()),
      name,
      durationMinutes: this.workoutDuration() ?? undefined,
    }).subscribe({
      next: workout => {
        this.activeWorkout.set(workout);
        this.workoutName.set('');
        this.workoutDuration.set(null);
        this.startingWorkout.set(false);
      },
      error: () => this.startingWorkout.set(false),
    });
  }

  addSet(): void {
    const workout = this.activeWorkout();
    const exerciseId = this.selectedExerciseId();
    const weightKg = this.setWeight();
    const reps = this.setReps();
    if (!workout || exerciseId === null || weightKg === null || reps === null) return;
    this.addingSet.set(true);
    this.exerciseService.addWorkoutSet(workout.id, {
      exerciseId,
      setNumber: this.setNumber(),
      weightKg,
      reps,
      rpe: this.setRpe() ?? undefined,
      isWarmup: this.isWarmup(),
    }).subscribe({
      next: set => {
        this.activeWorkout.update(w => w ? { ...w, sets: [...w.sets, set] } : w);
        this.setNumber.update(n => n + 1);
        this.setWeight.set(null);
        this.setReps.set(null);
        this.setRpe.set(null);
        this.isWarmup.set(false);
        this.addingSet.set(false);
      },
      error: () => this.addingSet.set(false),
    });
  }

  finishWorkout(): void {
    this.activeWorkout.set(null);
    this.setNumber.set(1);
    this.selectedExerciseId.set(null);
  }
}
