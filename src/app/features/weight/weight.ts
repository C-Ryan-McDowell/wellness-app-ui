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
import { BadgeModule } from 'primeng/badge';
import { TagModule } from 'primeng/tag';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectButtonModule } from 'primeng/selectbutton';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { WeightService } from '../../core/services/weight.service';
import { BmiDto, WeightLogDto, WeightTrendsDto } from '../../core/models/weight.models';

@Component({
  selector: 'app-weight',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    PanelModule,
    ButtonModule,
    BadgeModule,
    TagModule,
    InputNumberModule,
    DatePickerModule,
    SelectButtonModule,
    InputTextModule,
    TableModule,
    ProgressSpinnerModule,
    BaseChartDirective,
  ],
  template: `
    <div class="weight-page p-3">

      <!-- Log Weight Panel -->
      <p-panel header="Log Weight" styleClass="mb-3">
        <div class="flex flex-column gap-3">
          <div class="flex flex-wrap gap-3 align-items-end">
            <div class="flex flex-column gap-1">
              <label for="weightInput" class="font-semibold">Weight (kg)</label>
              <p-inputNumber
                inputId="weightInput"
                [ngModel]="weightInput()"
                (ngModelChange)="weightInput.set($event)"
                [min]="0"
                [maxFractionDigits]="1"
                placeholder="e.g. 75.5"
                ariaLabel="Enter weight in kilograms"
              />
            </div>
            <div class="flex flex-column gap-1">
              <label for="logDate" class="font-semibold">Date</label>
              <p-datepicker
                inputId="logDate"
                [ngModel]="selectedDate()"
                (ngModelChange)="selectedDate.set($event)"
                [showIcon]="true"
                ariaLabel="Select date for weight log"
              />
            </div>
          </div>
          <div class="flex flex-column gap-1">
            <span class="font-semibold" id="timeOfDayLabel">Time of Day</span>
            <p-selectButton
              [options]="timeOfDayOptions"
              [ngModel]="timeOfDay()"
              (ngModelChange)="timeOfDay.set($event)"
              optionLabel="label"
              optionValue="value"
              aria-labelledby="timeOfDayLabel"
            />
          </div>
          <div class="flex flex-column gap-1">
            <label for="notesInput" class="font-semibold">Notes (optional)</label>
            <input
              pInputText
              id="notesInput"
              [ngModel]="notes()"
              (ngModelChange)="notes.set($event)"
              placeholder="Any notes..."
              aria-label="Optional notes for weight log"
            />
          </div>
          <p-button
            label="Log Weight"
            icon="pi pi-plus"
            [loading]="logLoading()"
            [disabled]="weightInput() === null || logLoading()"
            (onClick)="logWeight()"
            ariaLabel="Log weight entry"
          />
        </div>
      </p-panel>

      <!-- BMI Card -->
      <p-panel header="BMI" styleClass="mb-3">
        @if (bmi() === undefined) {
          <div class="flex justify-content-center p-3">
            <p-progressSpinner aria-label="Loading BMI data" />
          </div>
        } @else if (bmi()) {
          <div class="flex align-items-center gap-3">
            <span class="text-5xl font-bold">{{ bmi()!.bmi | number:'1.1-1' }}</span>
            <p-tag
              [severity]="bmiSeverity()"
              [value]="bmi()!.category"
            />
          </div>
          <p class="text-color-secondary mt-2 mb-0">
            Based on {{ bmi()!.weightKg }} kg / {{ bmi()!.heightCm }} cm
          </p>
        } @else {
          <p class="text-color-secondary m-0">No weight logged yet.</p>
        }
      </p-panel>

      <!-- Trends Panel -->
      <p-panel header="Trends" styleClass="mb-3">
        <div class="flex flex-wrap gap-3 align-items-end mb-3">
          <div class="flex flex-column gap-1">
            <label for="trendRange" class="font-semibold">Date Range</label>
            <p-datepicker
              inputId="trendRange"
              selectionMode="range"
              [ngModel]="trendRange()"
              (ngModelChange)="trendRange.set($event)"
              [showIcon]="true"
              placeholder="Select date range"
              ariaLabel="Select date range for weight trends"
            />
          </div>
          <p-button
            label="Load"
            icon="pi pi-search"
            [loading]="trendsLoading()"
            [disabled]="trendsLoading()"
            (onClick)="loadTrends(); loadHistory()"
            ariaLabel="Load weight trends"
          />
        </div>
        @if (trendsLoading()) {
          <div class="flex justify-content-center p-4">
            <p-progressSpinner aria-label="Loading weight trends" />
          </div>
        } @else if (trends()) {
          <div style="height: 250px;" class="mb-3">
            <canvas
              baseChart
              type="line"
              [data]="lineChartData()"
              [options]="lineChartOptions"
              aria-label="Weight trend line chart"
            ></canvas>
          </div>
          <div class="flex flex-wrap gap-4">
            @if (weekOverWeekDisplay()) {
              <div class="flex flex-column gap-1">
                <span class="text-sm text-color-secondary">Week-over-week</span>
                <span class="font-semibold">{{ weekOverWeekDisplay() }}</span>
              </div>
            }
            @if (rateOfChangeDisplay()) {
              <div class="flex flex-column gap-1">
                <span class="text-sm text-color-secondary">Rate of change</span>
                <span class="font-semibold">{{ rateOfChangeDisplay() }} / week</span>
              </div>
            }
          </div>
        }
      </p-panel>

      <!-- History Table Panel -->
      <p-panel header="History">
        @if (historyLoading()) {
          <div class="flex justify-content-center p-4">
            <p-progressSpinner aria-label="Loading weight history" />
          </div>
        } @else {
          <p-table
            [value]="history()"
            [paginator]="history().length > 10"
            [rows]="10"
            responsiveLayout="scroll"
            aria-label="Weight history table"
          >
            <ng-template pTemplate="header">
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Weight (kg)</th>
                <th scope="col">Time of Day</th>
                <th scope="col">Primary</th>
                <th scope="col">Notes</th>
                <th scope="col">Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-entry>
              <tr>
                <td>{{ entry.date | date:'mediumDate' }}</td>
                <td>{{ entry.weightLbs / 2.20462 | number:'1.1-1' }} kg</td>
                <td>{{ timeOfDayLabel(entry.timeOfDay) }}</td>
                <td>
                  @if (entry.isPrimary) {
                    <span class="pi pi-check text-green-500" aria-label="Primary entry"></span>
                  }
                </td>
                <td>{{ entry.notes ?? '' }}</td>
                <td>
                  <p-button
                    icon="pi pi-trash"
                    severity="danger"
                    [text]="true"
                    [rounded]="true"
                    size="small"
                    [loading]="deleteLoading() === entry.id"
                    [disabled]="deleteLoading() !== null"
                    (onClick)="deleteEntry(entry.id)"
                    [ariaLabel]="'Delete weight entry from ' + (entry.date | date:'mediumDate')"
                  />
                </td>
              </tr>
            </ng-template>
            <ng-template pTemplate="emptymessage">
              <tr>
                <td colspan="6" class="text-center text-color-secondary p-4">
                  No weight entries found for the selected range.
                </td>
              </tr>
            </ng-template>
          </p-table>
        }
      </p-panel>

    </div>
  `,
})
export class WeightComponent {
  private weightService = inject(WeightService);

  private readonly today = new Date();
  private readonly ninetyDaysAgo = new Date(
    this.today.getFullYear(),
    this.today.getMonth(),
    this.today.getDate() - 90
  );

  weightInput = signal<number | null>(null);
  selectedDate = signal<Date>(new Date());
  timeOfDay = signal<number>(0);
  notes = signal<string>('');
  logLoading = signal<boolean>(false);

  bmi = signal<BmiDto | null | undefined>(undefined);

  trendRange = signal<Date[]>([this.ninetyDaysAgo, this.today]);
  trendsLoading = signal<boolean>(false);
  trends = signal<WeightTrendsDto | null>(null);

  history = signal<WeightLogDto[]>([]);
  historyLoading = signal<boolean>(false);
  deleteLoading = signal<number | null>(null);

  readonly timeOfDayOptions = [
    { label: 'Morning', value: 0 },
    { label: 'Afternoon', value: 1 },
    { label: 'Evening', value: 2 },
  ];

  bmiSeverity = computed<'success' | 'warn' | 'danger' | 'info' | 'secondary' | 'contrast'>(() => {
    const category = this.bmi()?.category?.toLowerCase() ?? '';
    if (category === 'normal') return 'success';
    if (category === 'overweight') return 'warn';
    return 'danger';
  });

  lineChartData = computed<ChartData<'line'>>(() => {
    const entries = [...this.history()].sort((a, b) => a.date.localeCompare(b.date));
    const movingAvgs = this.trends()?.movingAverages ?? [];
    const sortedAvgs = [...movingAvgs].sort((a, b) => a.date.localeCompare(b.date));

    const rawLabels = entries.map(e => e.date);
    const avgLabels = sortedAvgs.map(a => a.date);
    const allLabels = Array.from(new Set([...rawLabels, ...avgLabels])).sort();

    const rawMap = new Map(entries.map(e => [e.date, e.weightLbs / 2.20462]));
    const avgMap = new Map(sortedAvgs.map(a => [a.date, a.movingAverageLbs / 2.20462]));

    return {
      labels: allLabels,
      datasets: [
        {
          label: 'Weight (kg)',
          data: allLabels.map(d => rawMap.get(d) ?? null),
          borderColor: '#6366f1',
          backgroundColor: '#6366f133',
          pointRadius: 4,
          borderWidth: 1.5,
          tension: 0.3,
          spanGaps: false,
        },
        {
          label: '7-day avg',
          data: allLabels.map(d => avgMap.get(d) ?? null),
          borderColor: '#f59e0b',
          backgroundColor: 'transparent',
          pointRadius: 0,
          borderWidth: 2.5,
          tension: 0.4,
          spanGaps: true,
        },
      ],
    };
  });

  weekOverWeekDisplay = computed(() => {
    const delta = this.trends()?.weekOverWeekDeltaLbs;
    if (delta == null) return null;
    const deltaKg = delta / 2.20462;
    const sign = deltaKg >= 0 ? '+' : '';
    return `${sign}${deltaKg.toFixed(1)} kg`;
  });

  rateOfChangeDisplay = computed(() => {
    const rate = this.trends()?.rateOfChangeLbsPerWeek;
    if (rate == null) return null;
    const rateKg = rate / 2.20462;
    const sign = rateKg >= 0 ? '+' : '';
    return `${sign}${rateKg.toFixed(2)} kg`;
  });

  readonly lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true, position: 'top' },
    },
    scales: {
      x: { title: { display: true, text: 'Date' } },
      y: { title: { display: true, text: 'kg' } },
    },
  };

  constructor() {
    this.loadBmi();
    this.loadHistory();
    this.loadTrends();
  }

  private formatDate(d: Date): string {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  logWeight(): void {
    const weightKg = this.weightInput();
    if (weightKg === null) return;
    this.logLoading.set(true);
    const weightLbs = weightKg * 2.20462; // Convert kg to lbs
    this.weightService.logWeight({
      weightLbs,
      timeOfDay: this.timeOfDay(),
      notes: this.notes() || undefined,
      date: this.formatDate(this.selectedDate()),
    }).subscribe({
      next: () => {
        this.weightInput.set(null);
        this.selectedDate.set(new Date());
        this.timeOfDay.set(0);
        this.notes.set('');
        this.logLoading.set(false);
        this.loadBmi();
        this.loadHistory();
        this.loadTrends();
      },
      error: () => this.logLoading.set(false),
    });
  }

  loadBmi(): void {
    this.weightService.getBmi().subscribe({
      next: bmi => this.bmi.set(bmi),
      error: () => this.bmi.set(null),
    });
  }

  loadHistory(): void {
    const range = this.trendRange();
    if (!range || range.length < 2 || !range[0] || !range[1]) return;
    this.historyLoading.set(true);
    this.weightService.getWeightHistory(range[0], range[1], false).subscribe({
      next: entries => {
        this.history.set(entries);
        this.historyLoading.set(false);
      },
      error: () => this.historyLoading.set(false),
    });
  }

  loadTrends(): void {
    const range = this.trendRange();
    if (!range || range.length < 2 || !range[0] || !range[1]) return;
    this.trendsLoading.set(true);
    this.weightService.getWeightTrends(range[0], range[1]).subscribe({
      next: trends => {
        this.trends.set(trends);
        this.trendsLoading.set(false);
      },
      error: () => this.trendsLoading.set(false),
    });
  }

  deleteEntry(id: number): void {
    this.deleteLoading.set(id);
    this.weightService.deleteWeightLog(id).subscribe({
      next: () => {
        this.history.update(entries => entries.filter(e => e.id !== id));
        this.deleteLoading.set(null);
        this.loadBmi();
        this.loadTrends();
      },
      error: () => this.deleteLoading.set(null),
    });
  }

  timeOfDayLabel(value: number): string {
    switch (value) {
      case 0: return 'Morning';
      case 1: return 'Afternoon';
      case 2: return 'Evening';
      default: return '';
    }
  }
}
