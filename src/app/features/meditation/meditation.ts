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
import { ChipModule } from 'primeng/chip';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { SliderModule } from 'primeng/slider';
import { TextareaModule } from 'primeng/textarea';
import { TableModule } from 'primeng/table';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TabsModule } from 'primeng/tabs';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { MeditationService } from '../../core/services/meditation.service';
import {
  MeditationSessionDto,
  MeditationStreaksDto,
  MoodTrendsDto,
} from '../../core/models/meditation.models';

@Component({
  selector: 'app-meditation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    PanelModule,
    ButtonModule,
    ChipModule,
    DatePickerModule,
    InputNumberModule,
    SelectModule,
    SliderModule,
    TextareaModule,
    TableModule,
    ProgressSpinnerModule,
    TabsModule,
    BaseChartDirective,
  ],
  template: `
    <div class="meditation-page p-3">

      <p-tabs value="0">
        <p-tablist>
          <p-tab value="0">Log Session</p-tab>
          <p-tab value="1">Streaks &amp; Stats</p-tab>
          <p-tab value="2">Mood Trends</p-tab>
        </p-tablist>
        <p-tabpanels>

        <!-- Tab 1: Log Session -->
        <p-tabpanel value="0">
          <div class="flex flex-column gap-3 pt-2">

            <div class="flex flex-wrap gap-3">
              <div class="flex flex-column gap-1">
                <label for="sessionDate" class="font-semibold">Date</label>
                <p-datepicker
                  inputId="sessionDate"
                  [ngModel]="selectedDate()"
                  (ngModelChange)="selectedDate.set($event)"
                  [showIcon]="true"
                  ariaLabel="Select session date"
                />
              </div>
              <div class="flex flex-column gap-1">
                <label for="sessionStartTime" class="font-semibold">Start Time</label>
                <p-datepicker
                  inputId="sessionStartTime"
                  [ngModel]="startTime()"
                  (ngModelChange)="startTime.set($event)"
                  [timeOnly]="true"
                  [showIcon]="true"
                  ariaLabel="Select session start time"
                />
              </div>
            </div>

            <div class="flex flex-wrap gap-3">
              <div class="flex flex-column gap-1">
                <label for="durationInput" class="font-semibold">Duration (minutes)</label>
                <p-inputNumber
                  inputId="durationInput"
                  [ngModel]="durationMinutes()"
                  (ngModelChange)="durationMinutes.set($event)"
                  [min]="1"
                  placeholder="e.g. 20"
                  ariaLabel="Session duration in minutes"
                />
              </div>
              <div class="flex flex-column gap-1">
                <label for="sessionTypeSelect" class="font-semibold">Session Type</label>
                <p-select
                  inputId="sessionTypeSelect"
                  [ngModel]="sessionType()"
                  (ngModelChange)="sessionType.set($event)"
                  [options]="sessionTypeOptions"
                  optionLabel="label"
                  optionValue="value"
                  ariaLabel="Select session type"
                />
              </div>
            </div>

            <!-- Pre-session sliders -->
            <div class="flex flex-column gap-2">
              <span class="font-semibold">Pre-Session</span>
              <div class="flex flex-column gap-1">
                <label id="preAnxietyLabel" class="text-sm">Anxiety: <span class="font-bold">{{ preAnxiety() }}</span></label>
                <p-slider
                  [ngModel]="preAnxiety()"
                  (ngModelChange)="preAnxiety.set($event)"
                  [min]="1"
                  [max]="10"
                  aria-labelledby="preAnxietyLabel"
                />
              </div>
              <div class="flex flex-column gap-1">
                <label id="preMoodLabel" class="text-sm">Mood: <span class="font-bold">{{ preMood() }}</span></label>
                <p-slider
                  [ngModel]="preMood()"
                  (ngModelChange)="preMood.set($event)"
                  [min]="1"
                  [max]="10"
                  aria-labelledby="preMoodLabel"
                />
              </div>
            </div>

            <!-- Post-session sliders -->
            <div class="flex flex-column gap-2">
              <span class="font-semibold">Post-Session</span>
              <div class="flex flex-column gap-1">
                <label id="postAnxietyLabel" class="text-sm">Anxiety: <span class="font-bold">{{ postAnxiety() }}</span></label>
                <p-slider
                  [ngModel]="postAnxiety()"
                  (ngModelChange)="postAnxiety.set($event)"
                  [min]="1"
                  [max]="10"
                  aria-labelledby="postAnxietyLabel"
                />
              </div>
              <div class="flex flex-column gap-1">
                <label id="postMoodLabel" class="text-sm">Mood: <span class="font-bold">{{ postMood() }}</span></label>
                <p-slider
                  [ngModel]="postMood()"
                  (ngModelChange)="postMood.set($event)"
                  [min]="1"
                  [max]="10"
                  aria-labelledby="postMoodLabel"
                />
              </div>
            </div>

            <!-- Quality slider -->
            <div class="flex flex-column gap-1">
              <label id="qualityLabel" class="font-semibold">Quality: <span class="font-bold">{{ qualityRating() }}</span></label>
              <p-slider
                [ngModel]="qualityRating()"
                (ngModelChange)="qualityRating.set($event)"
                [min]="1"
                [max]="10"
                aria-labelledby="qualityLabel"
              />
            </div>

            <!-- Notes -->
            <div class="flex flex-column gap-1">
              <label for="sessionNotes" class="font-semibold">Notes (optional)</label>
              <textarea
                pTextarea
                id="sessionNotes"
                [ngModel]="notes()"
                (ngModelChange)="notes.set($event)"
                rows="3"
                placeholder="Any notes about this session..."
                aria-label="Optional notes for meditation session"
              ></textarea>
            </div>

            <p-button
              label="Log Session"
              icon="pi pi-plus"
              [loading]="logLoading()"
              [disabled]="!durationMinutes() || !selectedDate() || !startTime() || logLoading()"
              (onClick)="logSession()"
              ariaLabel="Log meditation session"
            />

          </div>
        </p-tabpanel>

        <!-- Tab 2: Streaks & Stats -->
        <p-tabpanel value="1">
          @if (streaks() === undefined) {
            <div class="flex justify-content-center p-4">
              <p-progressSpinner aria-label="Loading streaks data" />
            </div>
          } @else if (streaks()) {
            <div class="flex flex-wrap gap-4 pt-2">
              <div class="flex flex-column align-items-center gap-1 p-3 border-1 surface-border border-round">
                <span class="text-5xl font-bold text-primary">{{ streaks()!.currentStreak }}</span>
                <span class="text-sm text-color-secondary">Current Streak (days)</span>
              </div>
              <div class="flex flex-column align-items-center gap-1 p-3 border-1 surface-border border-round">
                <span class="text-5xl font-bold">{{ streaks()!.longestStreak }}</span>
                <span class="text-sm text-color-secondary">Longest Streak (days)</span>
              </div>
              <div class="flex flex-column align-items-center gap-1 p-3 border-1 surface-border border-round">
                <span class="text-5xl font-bold">{{ streaks()!.totalSessions }}</span>
                <span class="text-sm text-color-secondary">Total Sessions</span>
              </div>
              <div class="flex flex-column align-items-center gap-1 p-3 border-1 surface-border border-round">
                <span class="text-5xl font-bold">{{ streaks()!.totalLifetimeMinutes }}</span>
                <span class="text-sm text-color-secondary">Total Minutes</span>
              </div>
            </div>
          } @else {
            <p class="text-color-secondary pt-2">No streak data available yet.</p>
          }
        </p-tabpanel>

        <!-- Tab 3: Mood Trends -->
        <p-tabpanel value="2">
          <div class="flex flex-column gap-3 pt-2">

            <div class="flex flex-wrap gap-3 align-items-end">
              <div class="flex flex-column gap-1">
                <label for="trendRange" class="font-semibold">Date Range</label>
                <p-datepicker
                  inputId="trendRange"
                  selectionMode="range"
                  [ngModel]="trendRange()"
                  (ngModelChange)="trendRange.set($event)"
                  [showIcon]="true"
                  placeholder="Select date range"
                  ariaLabel="Select date range for mood trends"
                />
              </div>
              <p-button
                label="Load"
                icon="pi pi-search"
                [loading]="trendsLoading()"
                [disabled]="trendsLoading()"
                (onClick)="loadTrends()"
                ariaLabel="Load mood trends"
              />
            </div>

            @if (trendsLoading()) {
              <div class="flex justify-content-center p-4">
                <p-progressSpinner aria-label="Loading mood trends" />
              </div>
            } @else if (moodTrends()) {
              <!-- Aggregate stats -->
              <div class="flex flex-wrap gap-3">
                <div class="flex align-items-center gap-2">
                  <span class="text-sm">Avg Mood Delta:</span>
                  <p-chip [label]="(moodTrends()!.averageMoodDelta >= 0 ? '+' : '') + moodTrends()!.averageMoodDelta.toFixed(2)" styleClass="font-semibold" />
                </div>
                <div class="flex align-items-center gap-2">
                  <span class="text-sm">Avg Anxiety Delta:</span>
                  <p-chip [label]="(moodTrends()!.averageAnxietyDelta >= 0 ? '+' : '') + moodTrends()!.averageAnxietyDelta.toFixed(2)" styleClass="font-semibold" />
                  <span class="text-xs text-color-secondary">(negative = improvement)</span>
                </div>
                <div class="flex align-items-center gap-2">
                  <span class="text-sm">Avg Quality:</span>
                  <p-chip [label]="moodTrends()!.averageQualityRating.toFixed(1) + ' / 10'" styleClass="font-semibold" />
                </div>
              </div>

              <!-- Mood Delta Chart -->
              <div>
                <p class="font-semibold mb-2">Mood Delta Over Time</p>
                <div style="height: 200px;">
                  <canvas
                    baseChart
                    type="line"
                    [data]="moodDeltaChartData()"
                    [options]="moodDeltaChartOptions"
                    aria-label="Mood delta over time line chart"
                  ></canvas>
                </div>
              </div>

              <!-- Anxiety Delta Chart -->
              <div>
                <p class="font-semibold mb-2">Anxiety Delta Over Time <span class="text-xs font-normal text-color-secondary">(negative = improvement)</span></p>
                <div style="height: 200px;">
                  <canvas
                    baseChart
                    type="line"
                    [data]="anxietyDeltaChartData()"
                    [options]="anxietyDeltaChartOptions"
                    aria-label="Anxiety delta over time line chart"
                  ></canvas>
                </div>
              </div>

              <!-- Breakdown table -->
              <p-table
                [value]="moodTrends()!.bySessionType"
                responsiveLayout="scroll"
                aria-label="Mood trends by session type table"
              >
                <ng-template pTemplate="header">
                  <tr>
                    <th scope="col">Session Type</th>
                    <th scope="col">Avg Mood Delta</th>
                    <th scope="col">Avg Anxiety Delta</th>
                    <th scope="col">Avg Quality</th>
                    <th scope="col">Count</th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-row>
                  <tr>
                    <td>{{ sessionTypeLabel(row.sessionType) }}</td>
                    <td>{{ row.averageMoodDelta.toFixed(2) }}</td>
                    <td>{{ row.averageAnxietyDelta.toFixed(2) }}</td>
                    <td>{{ row.averageQualityRating.toFixed(1) }}</td>
                    <td>{{ row.sessionCount }}</td>
                  </tr>
                </ng-template>
                <ng-template pTemplate="emptymessage">
                  <tr>
                    <td colspan="5" class="text-center text-color-secondary p-4">
                      No trend data available for the selected range.
                    </td>
                  </tr>
                </ng-template>
              </p-table>
            }

          </div>
        </p-tabpanel>

        </p-tabpanels>
      </p-tabs>

      <!-- Session History -->
      <p-panel header="Session History" styleClass="mt-3">
        <div class="flex flex-wrap gap-3 align-items-end mb-3">
          <div class="flex flex-column gap-1">
            <label for="historyRange" class="font-semibold">Date Range</label>
            <p-datepicker
              inputId="historyRange"
              selectionMode="range"
              [ngModel]="historyRange()"
              (ngModelChange)="historyRange.set($event)"
              [showIcon]="true"
              placeholder="Select date range"
              ariaLabel="Select date range for session history"
            />
          </div>
          <p-button
            label="Load"
            icon="pi pi-search"
            [loading]="historyLoading()"
            [disabled]="historyLoading()"
            (onClick)="loadHistory()"
            ariaLabel="Load session history"
          />
        </div>

        @if (historyLoading()) {
          <div class="flex justify-content-center p-4">
            <p-progressSpinner aria-label="Loading session history" />
          </div>
        } @else {
          <p-table
            [value]="history()"
            [paginator]="history().length > 10"
            [rows]="10"
            responsiveLayout="scroll"
            aria-label="Meditation session history table"
          >
            <ng-template pTemplate="header">
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Duration (min)</th>
                <th scope="col">Type</th>
                <th scope="col">Pre Mood</th>
                <th scope="col">Post Mood</th>
                <th scope="col">Pre Anxiety</th>
                <th scope="col">Post Anxiety</th>
                <th scope="col">Quality</th>
                <th scope="col">Notes</th>
                <th scope="col">Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-session>
              <tr>
                <td>{{ session.date | date:'mediumDate' }}</td>
                <td>{{ session.durationMinutes }}</td>
                <td>{{ sessionTypeLabel(session.sessionType) }}</td>
                <td>{{ session.preMoodRating }}</td>
                <td>{{ session.postMoodRating }}</td>
                <td>{{ session.preAnxietyRating }}</td>
                <td>{{ session.postAnxietyRating }}</td>
                <td>{{ session.qualityRating }}</td>
                <td>{{ session.notes ?? '' }}</td>
                <td>
                  <p-button
                    icon="pi pi-trash"
                    severity="danger"
                    [text]="true"
                    [rounded]="true"
                    size="small"
                    [loading]="deleteLoading() === session.id"
                    [disabled]="deleteLoading() !== null"
                    (onClick)="deleteSession(session.id)"
                    [ariaLabel]="'Delete session from ' + (session.date | date:'mediumDate')"
                  />
                </td>
              </tr>
            </ng-template>
            <ng-template pTemplate="emptymessage">
              <tr>
                <td colspan="10" class="text-center text-color-secondary p-4">
                  No sessions found for the selected range.
                </td>
              </tr>
            </ng-template>
          </p-table>
        }
      </p-panel>

    </div>
  `,
})
export class MeditationComponent {
  private meditationService = inject(MeditationService);

  private readonly today = new Date();
  private readonly thirtyDaysAgo = new Date(
    this.today.getFullYear(),
    this.today.getMonth(),
    this.today.getDate() - 30
  );

  // Log Session signals
  selectedDate = signal<Date | null>(new Date());
  startTime = signal<Date | null>(new Date());
  durationMinutes = signal<number | null>(null);
  sessionType = signal<number>(0);
  preAnxiety = signal<number>(5);
  postAnxiety = signal<number>(5);
  preMood = signal<number>(5);
  postMood = signal<number>(5);
  qualityRating = signal<number>(5);
  notes = signal<string>('');
  logLoading = signal<boolean>(false);

  // Streaks signals
  streaks = signal<MeditationStreaksDto | null | undefined>(undefined);
  streaksLoading = signal<boolean>(false);

  // Mood Trends signals
  trendRange = signal<Date[]>([this.thirtyDaysAgo, this.today]);
  moodTrends = signal<MoodTrendsDto | null>(null);
  trendsLoading = signal<boolean>(false);

  // History signals
  historyRange = signal<Date[]>([this.thirtyDaysAgo, this.today]);
  history = signal<MeditationSessionDto[]>([]);
  historyLoading = signal<boolean>(false);
  deleteLoading = signal<number | null>(null);

  readonly sessionTypeOptions = [
    { label: 'Guided', value: 0 },
    { label: 'Unguided', value: 1 },
    { label: 'Breathwork', value: 2 },
    { label: 'Body Scan', value: 3 },
    { label: 'Loving Kindness', value: 4 },
  ];

  moodDeltaChartData = computed<ChartData<'line'>>(() => {
    const trends = this.moodTrends();
    if (!trends) return { labels: [], datasets: [] };
    const daily = trends.dailyTrends;
    return {
      labels: daily.map(d => d.date),
      datasets: [
        {
          label: 'Avg Mood Delta',
          data: daily.map(d => d.averageMoodDelta),
          borderColor: '#6366f1',
          backgroundColor: '#6366f133',
          pointRadius: 4,
          borderWidth: 2,
          tension: 0.3,
        },
      ],
    };
  });

  anxietyDeltaChartData = computed<ChartData<'line'>>(() => {
    const trends = this.moodTrends();
    if (!trends) return { labels: [], datasets: [] };
    const daily = trends.dailyTrends;
    return {
      labels: daily.map(d => d.date),
      datasets: [
        {
          label: 'Avg Anxiety Delta',
          data: daily.map(d => d.averageAnxietyDelta),
          borderColor: '#f59e0b',
          backgroundColor: '#f59e0b33',
          pointRadius: 4,
          borderWidth: 2,
          tension: 0.3,
        },
      ],
    };
  });

  readonly moodDeltaChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true, position: 'top' },
    },
    scales: {
      x: { title: { display: true, text: 'Date' } },
      y: { title: { display: true, text: 'Mood Delta (Post − Pre)' } },
    },
  };

  readonly anxietyDeltaChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true, position: 'top' },
    },
    scales: {
      x: { title: { display: true, text: 'Date' } },
      y: { title: { display: true, text: 'Anxiety Delta (Post − Pre)' } },
    },
  };

  constructor() {
    this.loadStreaks();
    this.loadHistory();
    this.loadTrends();
  }

  private formatDate(d: Date): string {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  private formatTime(d: Date): string {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  logSession(): void {
    const duration = this.durationMinutes();
    if (duration === null) return;
    const selectedDate = this.selectedDate();
    if (!selectedDate) return;
    const startTime = this.startTime();
    if (!startTime) return;
    this.logLoading.set(true);
    this.meditationService.logSession({
      date: this.formatDate(selectedDate),
      startTime: this.formatTime(startTime),
      durationMinutes: duration,
      sessionType: this.sessionType(),
      preAnxietyRating: this.preAnxiety(),
      postAnxietyRating: this.postAnxiety(),
      preMoodRating: this.preMood(),
      postMoodRating: this.postMood(),
      qualityRating: this.qualityRating(),
      notes: this.notes() || undefined,
    }).subscribe({
      next: () => {
        this.durationMinutes.set(null);
        this.selectedDate.set(new Date());
        this.startTime.set(new Date());
        this.sessionType.set(0);
        this.preAnxiety.set(5);
        this.postAnxiety.set(5);
        this.preMood.set(5);
        this.postMood.set(5);
        this.qualityRating.set(5);
        this.notes.set('');
        this.logLoading.set(false);
        this.loadHistory();
        this.loadStreaks();
      },
      error: () => this.logLoading.set(false),
    });
  }

  loadStreaks(): void {
    this.streaksLoading.set(true);
    this.meditationService.getStreaks().subscribe({
      next: streaks => {
        this.streaks.set(streaks);
        this.streaksLoading.set(false);
      },
      error: () => {
        this.streaks.set(null);
        this.streaksLoading.set(false);
      },
    });
  }

  loadTrends(): void {
    const range = this.trendRange();
    if (!range || range.length < 2 || !range[0] || !range[1]) return;
    this.trendsLoading.set(true);
    this.meditationService.getMoodTrends(range[0], range[1]).subscribe({
      next: trends => {
        this.moodTrends.set(trends);
        this.trendsLoading.set(false);
      },
      error: () => this.trendsLoading.set(false),
    });
  }

  loadHistory(): void {
    const range = this.historyRange();
    if (!range || range.length < 2 || !range[0] || !range[1]) return;
    this.historyLoading.set(true);
    this.meditationService.getMeditationHistory(range[0], range[1]).subscribe({
      next: sessions => {
        this.history.set(sessions);
        this.historyLoading.set(false);
      },
      error: () => this.historyLoading.set(false),
    });
  }

  deleteSession(id: number): void {
    this.deleteLoading.set(id);
    this.meditationService.deleteSession(id).subscribe({
      next: () => {
        this.history.update(sessions => sessions.filter(s => s.id !== id));
        this.deleteLoading.set(null);
        this.loadStreaks();
      },
      error: () => this.deleteLoading.set(null),
    });
  }

  sessionTypeLabel(value: number): string {
    switch (value) {
      case 0: return 'Guided';
      case 1: return 'Unguided';
      case 2: return 'Breathwork';
      case 3: return 'Body Scan';
      case 4: return 'Loving Kindness';
      default: return '';
    }
  }
}
