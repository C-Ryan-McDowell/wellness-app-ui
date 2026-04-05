import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Subject, interval } from 'rxjs';
import { switchMap, startWith, finalize } from 'rxjs/operators';
import { PanelModule } from 'primeng/panel';
import { ButtonModule } from 'primeng/button';
import { BadgeModule } from 'primeng/badge';
import { ChipModule } from 'primeng/chip';
import { DatePickerModule } from 'primeng/datepicker';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartData, ChartOptions, registerables } from 'chart.js';
import { FastingService } from '../../core/services/fasting.service';
import { FastingPeriodDto } from '../../core/models/fasting.models';

Chart.register(...registerables);

@Component({
  selector: 'app-fasting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    PanelModule,
    ButtonModule,
    BadgeModule,
    ChipModule,
    DatePickerModule,
    ProgressSpinnerModule,
    BaseChartDirective,
  ],
  template: `
    <div class="fasting-page p-3">

      <!-- Active Fast Panel -->
      <p-panel header="Active Fast" styleClass="mb-3">
        @if (activeFast() === undefined) {
          <div class="flex justify-content-center p-3">
            <p-progressSpinner aria-label="Loading fasting data" />
          </div>
        } @else if (activeFast()) {
          <div class="flex flex-column align-items-center gap-3">
            <p class="text-6xl font-bold m-0" aria-live="polite" aria-label="Fasting elapsed time">
              {{ elapsedDisplay() }}
            </p>
            <p class="text-color-secondary m-0">
              Started: {{ activeFast()!.startTime | date:'medium' }}
            </p>
            <p-button
              label="End Fast"
              severity="danger"
              [loading]="fastActionLoading()"
              [disabled]="fastActionLoading()"
              (onClick)="endFast()"
              styleClass="w-full"
              ariaLabel="End current fast"
            />
          </div>
        } @else {
          <div class="flex flex-column gap-3">
            @if (timeSinceLastFast()) {
              <p class="text-color-secondary m-0">Last fast ended {{ timeSinceLastFast() }}</p>
            }
            <p-button
              label="Start Fast"
              [loading]="fastActionLoading()"
              [disabled]="fastActionLoading()"
              (onClick)="startFast()"
              styleClass="w-full"
              ariaLabel="Start a new fast"
            />
          </div>
        }
      </p-panel>

      <!-- Streaks Panel -->
      <p-panel header="Streaks" styleClass="mb-3">
        @if (streaks()) {
          <div class="flex flex-wrap gap-3">
            <div class="flex align-items-center gap-2">
              <span>Current streak:</span>
              <p-chip [label]="streaks()!.currentStreak + ' days'" styleClass="font-semibold" />
            </div>
            <div class="flex align-items-center gap-2">
              <span>Longest:</span>
              <p-chip [label]="streaks()!.longestStreak + ' days'" styleClass="font-semibold" />
            </div>
            <div class="flex align-items-center gap-2">
              <span>Total completed:</span>
              <p-chip [label]="streaks()!.totalCompleted + ''" styleClass="font-semibold" />
            </div>
          </div>
        } @else {
          <div class="flex justify-content-center p-3">
            <p-progressSpinner aria-label="Loading streaks" />
          </div>
        }
      </p-panel>

      <!-- History Section -->
      <p-panel header="History">
        <div class="flex flex-wrap gap-3 align-items-end mb-4">
          <div class="flex flex-column gap-1">
            <label for="fastingDateRange" class="font-semibold">Date Range</label>
            <p-datepicker
              inputId="fastingDateRange"
              selectionMode="range"
              [ngModel]="dateRange()"
              (ngModelChange)="dateRange.set($event)"
              [showIcon]="true"
              placeholder="Select date range"
              ariaLabel="Select date range for fasting history"
            />
          </div>
          <p-button
            label="Load"
            icon="pi pi-search"
            (onClick)="loadHistory()"
            [disabled]="!dateRange() || historyLoading()"
            [loading]="historyLoading()"
            ariaLabel="Load fasting history"
          />
        </div>

        @if (historyLoading()) {
          <div class="flex justify-content-center p-4">
            <p-progressSpinner aria-label="Loading fasting history" />
          </div>
        } @else {
          @if (history().length > 0) {
            <div style="height: 200px;" class="mb-4">
              <canvas
                baseChart
                [data]="barChartData()"
                type="bar"
                [options]="barChartOptions"
                aria-label="Fasting duration bar chart"
              ></canvas>
            </div>

            <div class="flex flex-column gap-2">
              @for (period of history(); track period.id) {
                <div class="flex justify-content-between align-items-center p-2 border-1 surface-border border-round">
                  <div class="flex flex-column gap-1">
                    <span class="font-medium">
                      {{ period.startTime | date:'short' }}
                      →
                      {{ period.endTime ? (period.endTime | date:'short') : 'In progress' }}
                    </span>
                    @if (period.durationMinutes != null) {
                      <span class="text-sm text-color-secondary">
                        {{ (period.durationMinutes - (period.durationMinutes % 60)) / 60 }}h {{ period.durationMinutes % 60 }}m
                      </span>
                    }
                  </div>
                  <p-button
                    icon="pi pi-trash"
                    severity="danger"
                    [text]="true"
                    [rounded]="true"
                    size="small"
                    [loading]="deleteLoading() === period.id"
                    [disabled]="deleteLoading() !== null"
                    (onClick)="deletePeriod(period.id)"
                    [ariaLabel]="'Delete fasting period'"
                  />
                </div>
              }
            </div>
          } @else if (historySearched()) {
            <p class="text-color-secondary text-center p-4">No fasting periods found for the selected date range.</p>
          }
        }
      </p-panel>

    </div>
  `,
})
export class FastingComponent {
  private fastingService = inject(FastingService);
  private destroyRef = inject(DestroyRef);

  private refresh$ = new Subject<void>();

  private readonly today = new Date();
  private readonly thirtyDaysAgo = new Date(
    this.today.getFullYear(),
    this.today.getMonth(),
    this.today.getDate() - 30
  );

  activeFast = signal<FastingPeriodDto | null | undefined>(undefined);
  elapsedSeconds = signal(0);
  fastActionLoading = signal(false);
  deleteLoading = signal<number | null>(null);
  dateRange = signal<Date[] | null>([this.thirtyDaysAgo, this.today]);
  history = signal<FastingPeriodDto[]>([]);
  historyLoading = signal(false);
  historySearched = signal(false);

  streaks = toSignal(
    this.refresh$.pipe(
      startWith(undefined),
      switchMap(() => this.fastingService.getStreaks())
    )
  );

  latestCompletedFast = toSignal(
    this.refresh$.pipe(
      startWith(undefined),
      switchMap(() => this.fastingService.getLatestCompletedFast())
    )
  );

  elapsedDisplay = computed(() => {
    const secs = this.elapsedSeconds();
    const h = String(Math.floor(secs / 3600)).padStart(2, '0');
    const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  });

  timeSinceLastFast = computed(() => {
    const last = this.latestCompletedFast();
    if (!last) return null;
    const diffMs = Date.now() - parseUtc(last.endTime!).getTime();
    const totalMins = Math.floor(diffMs / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return hrs > 0 ? `${hrs}h ${mins}m ago` : `${mins}m ago`;
  });

  barChartData = computed<ChartData<'bar'>>(() => {
    const periods = this.history();
    if (!periods.length) return { labels: [], datasets: [] };
    const map = new Map<string, number>();
    for (const p of periods) {
      const date = p.startTime.slice(0, 10);
      map.set(date, (map.get(date) ?? 0) + (p.durationHours ?? 0));
    }
    const sorted = Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
    return {
      labels: sorted.map(([d]) => d),
      datasets: [{
        data: sorted.map(([, v]) => v),
        label: 'Hours fasted',
        backgroundColor: '#6366f1',
      }],
    };
  });

  readonly barChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: { title: { display: true, text: 'Date' } },
      y: { title: { display: true, text: 'Hours' } },
    },
  };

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
          const startMs = parseUtc(fast.startTime).getTime();
          this.elapsedSeconds.set(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
        }
      });

    this.loadHistory();
  }

  startFast(): void {
    this.fastActionLoading.set(true);
    this.fastingService.startFast().subscribe({
      next: fast => {
        this.activeFast.set(fast);
        this.refresh$.next();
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
        this.fastingService
          .getActiveFast()
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.fastActionLoading.set(false))
          )
          .subscribe({
            next: fast => this.activeFast.set(fast),
            error: () => {},
          });
        this.refresh$.next();
        this.loadHistory();
      },
      error: () => this.fastActionLoading.set(false),
    });
  }

  loadHistory(): void {
    const range = this.dateRange();
    if (!range || range.length < 2 || !range[0] || !range[1]) return;
    this.historyLoading.set(true);
    this.fastingService.getFastingHistory(range[0], range[1]).subscribe({
      next: periods => {
        this.history.set(periods);
        this.historyLoading.set(false);
        this.historySearched.set(true);
      },
      error: () => {
        this.historyLoading.set(false);
        this.historySearched.set(true);
      },
    });
  }

  deletePeriod(id: number): void {
    this.deleteLoading.set(id);
    this.fastingService.deleteFastingPeriod(id).subscribe({
      next: () => {
        this.history.update(periods => periods.filter(p => p.id !== id));
        this.refresh$.next();
        this.deleteLoading.set(null);
      },
      error: () => this.deleteLoading.set(null),
    });
  }
}

function parseUtc(timestamp: string): Date {
  return new Date(timestamp + 'Z');
}
