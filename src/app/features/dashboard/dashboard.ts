import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, interval, of } from 'rxjs';
import { catchError, switchMap, startWith } from 'rxjs/operators';
import { HttpErrorResponse } from '@angular/common/http';
import { CardModule } from 'primeng/card';
import { ProgressBarModule } from 'primeng/progressbar';
import { BadgeModule } from 'primeng/badge';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TagModule } from 'primeng/tag';
import { NutritionService } from '../../core/services/nutrition.service';
import { FastingService } from '../../core/services/fasting.service';
import { WeightService } from '../../core/services/weight.service';
import { ExerciseService } from '../../core/services/exercise.service';
import { MeditationService } from '../../core/services/meditation.service';
import { FastingPeriodDto } from '../../core/models/fasting.models';

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    CardModule,
    ProgressBarModule,
    BadgeModule,
    ButtonModule,
    ProgressSpinnerModule,
    TagModule,
  ],
  styleUrl: './dashboard.scss',
  template: `
    <div class="dashboard-header p-3 mb-3">
      <h1 class="text-2xl font-semibold m-0">Good morning!</h1>
      <p class="text-color-secondary mt-1 mb-0">{{ todayLabel }}</p>
    </div>

    <div class="grid">
      <!-- Nutrition Card -->
      <div class="col-12 md:col-6 dashboard-card-wrapper"
           role="link"
           tabindex="0"
           aria-label="Nutrition – view details"
           (click)="navigateTo('/nutrition')"
           (keydown.enter)="navigateTo('/nutrition')"
           (keydown.space)="navigateTo('/nutrition'); $event.preventDefault()">
        <p-card title="Nutrition">
          @if (!nutritionSummary()) {
            <div class="flex justify-content-center p-3">
              <p-progressSpinner aria-label="Loading nutrition data" />
            </div>
          } @else if (!nutritionSummary()!.goal) {
            <p class="text-color-secondary">No nutrition goal set.</p>
            <a [routerLink]="'/nutrition'" class="card-footer-link" aria-hidden="true" tabindex="-1" (click)="$event.stopPropagation()">Set a goal →</a>
          } @else {
            <div class="flex flex-column gap-3">
              <div>
                <div class="flex justify-content-between mb-1">
                  <span>Calories</span>
                  <span class="text-sm text-color-secondary">
                    {{ nutritionSummary()!.totals.calories | number:'1.0-0' }} / {{ nutritionSummary()!.goal!.caloriesTarget }} kcal
                  </span>
                </div>
                <p-progressBar [value]="caloriePercent()" [showValue]="false" ariaLabel="Calories progress" />
              </div>
              <div class="macro-row">
                <span class="w-4rem text-sm">Protein</span>
                <p-progressBar [value]="proteinPercent()" [showValue]="false" styleClass="flex-1" ariaLabel="Protein progress" />
                <span class="ml-2 text-sm text-color-secondary">{{ nutritionSummary()!.totals.proteinGrams | number:'1.0-0' }}g</span>
              </div>
              <div class="macro-row">
                <span class="w-4rem text-sm">Carbs</span>
                <p-progressBar [value]="carbsPercent()" [showValue]="false" styleClass="flex-1" ariaLabel="Carbs progress" />
                <span class="ml-2 text-sm text-color-secondary">{{ nutritionSummary()!.totals.carbsGrams | number:'1.0-0' }}g</span>
              </div>
              <div class="macro-row">
                <span class="w-4rem text-sm">Fat</span>
                <p-progressBar [value]="fatPercent()" [showValue]="false" styleClass="flex-1" ariaLabel="Fat progress" />
                <span class="ml-2 text-sm text-color-secondary">{{ nutritionSummary()!.totals.fatGrams | number:'1.0-0' }}g</span>
              </div>
            </div>
            <div class="mt-3">
              <a [routerLink]="'/nutrition'" class="card-footer-link" aria-hidden="true" tabindex="-1" (click)="$event.stopPropagation()">View details →</a>
            </div>
          }
        </p-card>
      </div>

      <!-- Fasting Card -->
      <div class="col-12 md:col-6 dashboard-card-wrapper"
           role="link"
           tabindex="0"
           aria-label="Fasting – view history"
           (click)="navigateTo('/fasting')"
           (keydown.enter)="navigateTo('/fasting')"
           (keydown.space)="navigateTo('/fasting'); $event.preventDefault()">
        <p-card title="Fasting">
          @if (activeFast() === undefined) {
            <div class="flex justify-content-center p-3">
              <p-progressSpinner aria-label="Loading fasting data" />
            </div>
          } @else if (activeFast()) {
            <div class="flex flex-column gap-3">
              <div class="text-center">
                <p class="text-4xl font-bold m-0" aria-live="polite" aria-label="Fasting elapsed time">{{ elapsedDisplay() }}</p>
                <p class="text-color-secondary mt-1 mb-0">Fasting in progress</p>
              </div>
              <p-button
                label="End Fast"
                severity="danger"
                [loading]="fastActionLoading()"
                [disabled]="fastActionLoading()"
                (onClick)="endFast()"
                (click)="$event.stopPropagation()"
                styleClass="w-full"
              />
            </div>
          } @else {
            <div class="flex flex-column gap-3">
              @if (fastingStreaks()?.currentStreak) {
                <div class="flex align-items-center gap-2">
                  <span>Current streak:</span>
                  <p-badge [value]="fastingStreaks()!.currentStreak" severity="success" aria-label="Current fasting streak" />
                </div>
              }
              @if (lastCompletedDurationDisplay()) {
                <div class="flex align-items-center gap-2">
                  <span class="text-color-secondary text-sm">Last fast:</span>
                  <span class="font-semibold" aria-label="Last completed fast duration">{{ lastCompletedDurationDisplay() }}</span>
                </div>
              }
              <p-button
                label="Start Fast"
                [loading]="fastActionLoading()"
                [disabled]="fastActionLoading()"
                (onClick)="startFast()"
                (click)="$event.stopPropagation()"
                styleClass="w-full"
              />
            </div>
          }
          <div class="mt-3">
            <a [routerLink]="'/fasting'" class="card-footer-link" aria-hidden="true" tabindex="-1" (click)="$event.stopPropagation()">View history →</a>
          </div>
        </p-card>
      </div>

      <!-- Weight Card -->
      <div class="col-12 md:col-6 dashboard-card-wrapper"
           role="link"
           tabindex="0"
           aria-label="Weight – view history"
           (click)="navigateTo('/weight')"
           (keydown.enter)="navigateTo('/weight')"
           (keydown.space)="navigateTo('/weight'); $event.preventDefault()">
        <p-card title="Weight">
          @if (!todayWeight()) {
            <div class="flex justify-content-center p-3">
              <p-progressSpinner aria-label="Loading weight data" />
            </div>
          } @else if (todayWeight()!.length === 0) {
            <p class="text-color-secondary">Not logged today.</p>
          } @else {
            <div class="flex flex-column gap-2">
              <div class="flex align-items-center gap-2">
                <span class="text-3xl font-bold">{{ todayWeight()![0].weightLbs | number:'1.1-2' }} lbs</span>
                <span [class]="trendClass()" aria-label="Weight trend">{{ trendArrow() }}</span>
              </div>
              @if (bmi()) {
                <div class="flex align-items-center gap-2">
                  <span>BMI: {{ bmi()!.bmi | number:'1.1-1' }}</span>
                  <p-tag [value]="bmiCategory()" />
                </div>
              } @else {
                <p class="text-color-secondary text-sm m-0">BMI unavailable.</p>
              }
            </div>
          }
          <div class="mt-3">
            <a [routerLink]="'/weight'" class="card-footer-link" aria-hidden="true" tabindex="-1" (click)="$event.stopPropagation()">View history →</a>
          </div>
        </p-card>
      </div>

      <!-- Exercise Card -->
      <div class="col-12 md:col-6 dashboard-card-wrapper"
           role="link"
           tabindex="0"
           aria-label="Exercise – view workouts"
           (click)="navigateTo('/exercise')"
           (keydown.enter)="navigateTo('/exercise')"
           (keydown.space)="navigateTo('/exercise'); $event.preventDefault()">
        <p-card title="Exercise">
          @if (!todayWorkout()) {
            <div class="flex justify-content-center p-3">
              <p-progressSpinner aria-label="Loading exercise data" />
            </div>
          } @else if (todayWorkout()!.length > 0) {
            <div class="flex align-items-center gap-2 mb-3">
              <span class="text-green-500 font-bold" aria-hidden="true">✓</span>
              <span class="font-semibold">{{ todayWorkout()![0].name }}</span>
            </div>
          } @else {
            <p class="text-color-secondary">No workout today.</p>
          }
          @if (liftRecs() && liftRecs()!.length > 0) {
            <div class="mt-2">
              <p class="text-sm font-semibold mb-2">Recommendations</p>
              @for (rec of liftRecs()!.slice(0, 3); track rec.exerciseId) {
                <div class="flex justify-content-between text-sm mb-1">
                  <span>{{ rec.exerciseName }}</span>
                  @if (rec.suggestedWeightKg) {
                    <span class="text-color-secondary">{{ rec.suggestedWeightKg | number:'1.1-1' }} kg</span>
                  }
                </div>
              }
            </div>
          }
          <div class="mt-3">
            <a [routerLink]="'/exercise'" class="card-footer-link" aria-hidden="true" tabindex="-1" (click)="$event.stopPropagation()">View workouts →</a>
          </div>
        </p-card>
      </div>

      <!-- Meditation Card -->
      <div class="col-12 lg:col-6 dashboard-card-wrapper"
           role="link"
           tabindex="0"
           aria-label="Meditation – view sessions"
           (click)="navigateTo('/meditation')"
           (keydown.enter)="navigateTo('/meditation')"
           (keydown.space)="navigateTo('/meditation'); $event.preventDefault()">
        <p-card title="Meditation">
          @if (!todayMeditation()) {
            <div class="flex justify-content-center p-3">
              <p-progressSpinner aria-label="Loading meditation data" />
            </div>
          } @else if (todayMeditation()!.length > 0) {
            <div class="flex flex-column gap-2">
              <div class="flex align-items-center gap-2">
                <span class="font-semibold">{{ todayMeditation()![0].durationMinutes }} min</span>
                <p-tag [value]="sessionTypeLabel(todayMeditation()![0].sessionType)" />
              </div>
              @if (meditationStreaks()?.currentStreak) {
                <div class="flex align-items-center gap-2">
                  <span>Streak:</span>
                  <p-badge [value]="meditationStreaks()!.currentStreak" severity="success" aria-label="Meditation streak" />
                </div>
              }
            </div>
          } @else {
            <div class="flex flex-column gap-2">
              <p class="text-color-secondary m-0">Log today's session.</p>
              @if (meditationStreaks()?.currentStreak) {
                <div class="flex align-items-center gap-2">
                  <span>Streak:</span>
                  <p-badge [value]="meditationStreaks()!.currentStreak" severity="success" aria-label="Meditation streak" />
                </div>
              }
            </div>
          }
          <div class="mt-3">
            <a [routerLink]="'/meditation'" class="card-footer-link" aria-hidden="true" tabindex="-1" (click)="$event.stopPropagation()">View sessions →</a>
          </div>
        </p-card>
      </div>
    </div>
  `,
})
export class DashboardComponent {
  private router = inject(Router);
  private nutritionService = inject(NutritionService);
  private fastingService = inject(FastingService);
  private weightService = inject(WeightService);
  private exerciseService = inject(ExerciseService);
  private meditationService = inject(MeditationService);
  private destroyRef = inject(DestroyRef);

  private readonly today = new Date();
  private readonly sevenDaysAgo = new Date(
    this.today.getFullYear(),
    this.today.getMonth(),
    this.today.getDate() - 7
  );
  private readonly thirtyDaysAgo = new Date(
    this.today.getFullYear(),
    this.today.getMonth(),
    this.today.getDate() - 30
  );

  readonly todayLabel = this.today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  // Nutrition
  nutritionSummary = toSignal(this.nutritionService.getDailySummary());

  // Fasting
  private fastRefresh$ = new Subject<void>();
  activeFast = signal<FastingPeriodDto | null | undefined>(undefined);
  fastingStreaks = toSignal(
    this.fastRefresh$.pipe(
      startWith(undefined),
      switchMap(() => this.fastingService.getStreaks())
    )
  );
  private fastingHistory = toSignal(
    this.fastRefresh$.pipe(
      startWith(undefined),
      switchMap(() => this.fastingService.getFastingHistory(this.thirtyDaysAgo, this.today))
    )
  );
  elapsedSeconds = signal(0);
  fastActionLoading = signal(false);

  // Weight
  todayWeight = toSignal(this.weightService.getWeightHistory(this.today, this.today, true));
  bmi = toSignal(
    this.weightService.getBmi().pipe(
      catchError((_err: HttpErrorResponse) => of(null))
    )
  );
  weightTrends = toSignal(this.weightService.getWeightTrends(this.sevenDaysAgo, this.today));

  // Exercise
  todayWorkout = toSignal(this.exerciseService.getWorkoutHistory(this.today, this.today));
  liftRecs = toSignal(this.exerciseService.getLiftRecommendations());

  // Meditation
  todayMeditation = toSignal(this.meditationService.getMeditationHistory(this.today, this.today));
  meditationStreaks = toSignal(this.meditationService.getStreaks());

  // Computed
  elapsedDisplay = computed(() => {
    const secs = this.elapsedSeconds();
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    return `${h}h ${m}m`;
  });

  lastCompletedDurationDisplay = computed(() => {
    const history = this.fastingHistory();
    if (!history || history.length === 0) return null;
    const last = history
      .filter(f => f.endTime)
      .sort((a, b) => new Date(b.endTime!).getTime() - new Date(a.endTime!).getTime())[0];
    if (!last) return null;
    const h = last.durationHours ?? 0;
    const m = last.durationMinutes ?? 0;
    return `${h}h ${m}m`;
  });

  caloriePercent = computed(() => {
    const s = this.nutritionSummary();
    if (!s?.goal) return 0;
    return Math.min(100, (s.totals.calories / s.goal.caloriesTarget) * 100);
  });

  proteinPercent = computed(() => {
    const s = this.nutritionSummary();
    if (!s?.goal) return 0;
    return Math.min(100, (s.totals.proteinGrams / s.goal.proteinGrams) * 100);
  });

  carbsPercent = computed(() => {
    const s = this.nutritionSummary();
    if (!s?.goal) return 0;
    return Math.min(100, (s.totals.carbsGrams / s.goal.carbsGrams) * 100);
  });

  fatPercent = computed(() => {
    const s = this.nutritionSummary();
    if (!s?.goal) return 0;
    return Math.min(100, (s.totals.fatGrams / s.goal.fatGrams) * 100);
  });

  trendArrow = computed(() => {
    const delta = this.weightTrends()?.weekOverWeekDeltaLbs;
    if (delta == null) return '→';
    if (delta > 0.1) return '↑';
    if (delta < -0.1) return '↓';
    return '→';
  });

  trendClass = computed(() => {
    const delta = this.weightTrends()?.weekOverWeekDeltaLbs;
    if (delta == null) return 'trend-flat';
    if (delta > 0.1) return 'trend-up';
    if (delta < -0.1) return 'trend-down';
    return 'trend-flat';
  });

  bmiCategory = computed(() => this.bmi()?.category ?? 'Unknown');

  constructor() {
    this.fastingService
      .getActiveFast()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(fast => this.activeFast.set(fast));

    interval(1000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const fast = this.activeFast();
        if (fast) {
          const startMs = new Date(fast.startTime).getTime();
          this.elapsedSeconds.set(Math.floor((Date.now() - startMs) / 1000));
        }
      });
  }

  startFast(): void {
    this.fastActionLoading.set(true);
    this.fastingService.startFast().subscribe({
      next: fast => {
        this.activeFast.set(fast);
        this.fastRefresh$.next();
        this.fastActionLoading.set(false);
      },
      error: () => this.fastActionLoading.set(false),
    });
  }

  endFast(): void {
    this.fastActionLoading.set(true);
    this.fastingService.endFast().subscribe({
      next: () => {
        this.elapsedSeconds.set(0);
        this.fastRefresh$.next();
        this.fastingService
          .getActiveFast()
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe(fast => {
            this.activeFast.set(fast);
            this.fastActionLoading.set(false);
          });
      },
      error: () => this.fastActionLoading.set(false),
    });
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  sessionTypeLabel(type: number): string {
    switch (type) {
      case 0: return 'Guided';
      case 1: return 'Unguided';
      case 2: return 'Breathwork';
      case 3: return 'Body Scan';
      case 4: return 'Loving Kindness';
      default: return 'Other';
    }
  }
}
