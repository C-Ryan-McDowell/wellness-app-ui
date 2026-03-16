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
import { HttpErrorResponse } from '@angular/common/http';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ExerciseService } from '../../../core/services/exercise.service';
import { ExerciseDto } from '../../../core/models/exercise.models';

const EXERCISE_CATEGORY_LABELS: Record<number, string> = {
  0: 'Compound',
  1: 'Isolation',
};

const PROGRESSION_TYPE_LABELS: Record<number, string> = {
  0: 'Linear',
  1: '%1RM',
  2: 'RPE',
};

const EXERCISE_CATEGORY_OPTIONS = [
  { label: 'Compound', value: 0 },
  { label: 'Isolation', value: 1 },
];

const PROGRESSION_TYPE_OPTIONS = [
  { label: 'Linear', value: 0 },
  { label: '%1RM', value: 1 },
  { label: 'RPE', value: 2 },
];

@Component({
  selector: 'app-exercise-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    SelectModule,
    MessageModule,
    ProgressSpinnerModule,
  ],
  template: `
    <div class="exercise-library p-3">
      <div class="flex justify-content-between align-items-center mb-3">
        <h2 class="m-0 text-xl font-semibold">Exercise Library</h2>
        <p-button
          label="+ Add Exercise"
          icon="pi pi-plus"
          (onClick)="showAddDialog.set(true)"
          ariaLabel="Add exercise"
        />
      </div>

      @if (deleteErrorMessage()) {
        <p-message
          severity="warn"
          [text]="deleteErrorMessage()!"
          styleClass="mb-3 w-full"
        />
      }

      @if (!exercises()) {
        <div class="flex justify-content-center p-4">
          <p-progressSpinner aria-label="Loading exercise library" />
        </div>
      } @else {
        <p-table
          [value]="exercises()!"
          [paginator]="(exercises()?.length ?? 0) > 15"
          [rows]="15"
          responsiveLayout="scroll"
          ariaLabel="Exercise library table"
        >
          <ng-template pTemplate="header">
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Muscle Group</th>
              <th scope="col">Category</th>
              <th scope="col">Progression Type</th>
              <th scope="col"><span class="sr-only">Actions</span></th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-exercise>
            <tr>
              <td>{{ exercise.name }}</td>
              <td>{{ exercise.muscleGroup }}</td>
              <td>{{ categoryLabel(exercise.category) }}</td>
              <td>{{ progressionLabel(exercise.progressionType) }}</td>
              <td>
                <p-button
                  icon="pi pi-trash"
                  severity="danger"
                  [text]="true"
                  [rounded]="true"
                  size="small"
                  (onClick)="deleteExercise(exercise)"
                  [ariaLabel]="'Delete ' + exercise.name"
                />
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5" class="text-center text-color-secondary p-4">No exercises found.</td>
            </tr>
          </ng-template>
        </p-table>
      }

      <!-- Add Exercise Dialog -->
      <p-dialog
        header="Add Exercise"
        [(visible)]="addDialogVisible"
        [modal]="true"
        [style]="{ width: '480px' }"
        [draggable]="false"
        ariaLabel="Add exercise dialog"
      >
        <form [formGroup]="addExerciseForm" (ngSubmit)="submitAddExercise()" class="flex flex-column gap-3 pt-2">
          <div class="flex flex-column gap-1">
            <label for="exerciseName" class="font-semibold">Name <span aria-hidden="true">*</span></label>
            <input pInputText id="exerciseName" formControlName="name" placeholder="e.g. Bench Press" required />
          </div>
          <div class="flex flex-column gap-1">
            <label for="muscleGroup" class="font-semibold">Muscle Group <span aria-hidden="true">*</span></label>
            <input pInputText id="muscleGroup" formControlName="muscleGroup" placeholder="e.g. Chest" required />
          </div>
          <div class="flex flex-column gap-1">
            <label for="category" class="font-semibold">Category <span aria-hidden="true">*</span></label>
            <p-select
              inputId="category"
              formControlName="category"
              [options]="categoryOptions"
              optionLabel="label"
              optionValue="value"
              placeholder="Select category"
              ariaLabel="Exercise category"
            />
          </div>
          <div class="flex flex-column gap-1">
            <label for="progressionType" class="font-semibold">Progression Type <span aria-hidden="true">*</span></label>
            <p-select
              inputId="progressionType"
              formControlName="progressionType"
              [options]="progressionTypeOptions"
              optionLabel="label"
              optionValue="value"
              placeholder="Select progression type"
              ariaLabel="Progression type"
            />
          </div>
          <div class="flex flex-column gap-1">
            <label for="exerciseNotes" class="font-semibold">Notes</label>
            <input pInputText id="exerciseNotes" formControlName="notes" placeholder="Optional notes" />
          </div>
          <div class="flex gap-2 justify-content-end">
            <p-button type="button" label="Cancel" severity="secondary" (onClick)="showAddDialog.set(false)" ariaLabel="Cancel" />
            <p-button
              type="submit"
              label="Save"
              [loading]="savingExercise()"
              [disabled]="addExerciseForm.invalid || savingExercise()"
              ariaLabel="Save exercise"
            />
          </div>
        </form>
      </p-dialog>
    </div>
  `,
})
export class ExerciseLibraryComponent {
  private exerciseService = inject(ExerciseService);
  private fb = inject(FormBuilder);

  private refresh$ = new Subject<void>();

  exercises = toSignal(
    this.refresh$.pipe(
      startWith(undefined),
      switchMap(() => this.exerciseService.getExerciseLibrary())
    )
  );

  showAddDialog = signal(false);
  addDialogVisible = this.showAddDialog;
  savingExercise = signal(false);
  deleteErrorMessage = signal<string | null>(null);

  readonly categoryOptions = EXERCISE_CATEGORY_OPTIONS;
  readonly progressionTypeOptions = PROGRESSION_TYPE_OPTIONS;

  addExerciseForm = this.fb.group({
    name: ['', Validators.required],
    muscleGroup: ['', Validators.required],
    category: [0 as number, Validators.required],
    progressionType: [0 as number, Validators.required],
    notes: [''],
  });

  categoryLabel(value: number): string {
    return EXERCISE_CATEGORY_LABELS[value] ?? 'Unknown';
  }

  progressionLabel(value: number): string {
    return PROGRESSION_TYPE_LABELS[value] ?? 'Unknown';
  }

  deleteExercise(exercise: ExerciseDto): void {
    this.deleteErrorMessage.set(null);
    this.exerciseService.deleteExercise(exercise.id).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 409) {
          this.deleteErrorMessage.set(`"${exercise.name}" is used in workout logs and cannot be deleted.`);
        }
        return of(undefined);
      })
    ).subscribe({
      next: result => {
        if (result !== undefined) {
          this.refresh$.next();
        }
      },
    });
  }

  submitAddExercise(): void {
    if (this.addExerciseForm.invalid) return;
    this.savingExercise.set(true);
    const v = this.addExerciseForm.getRawValue();
    this.exerciseService.createExercise({
      name: v.name!,
      muscleGroup: v.muscleGroup!,
      category: v.category!,
      progressionType: v.progressionType!,
      notes: v.notes || undefined,
    }).subscribe({
      next: () => {
        this.savingExercise.set(false);
        this.showAddDialog.set(false);
        this.addExerciseForm.reset({
          name: '', muscleGroup: '', category: 0, progressionType: 0, notes: '',
        });
        this.refresh$.next();
      },
      error: () => this.savingExercise.set(false),
    });
  }
}
