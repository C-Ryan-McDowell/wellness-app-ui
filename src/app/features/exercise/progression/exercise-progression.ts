import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { toSignal } from '@angular/core/rxjs-interop';
import { ExerciseService } from '../../../core/services/exercise.service';

@Component({
  selector: 'app-exercise-progression',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    ButtonModule,
    ProgressSpinnerModule,
    BaseChartDirective,
  ],
  template: `
    <div class="exercise-progression p-3">
      <div class="mb-3">
        <p-button
          label="Back to History"
          icon="pi pi-arrow-left"
          severity="secondary"
          [text]="true"
          routerLink="/exercise/history"
          ariaLabel="Back to workout history"
        />
      </div>

      <h2 class="text-xl font-semibold mt-0 mb-3">{{ exerciseName() }}</h2>

      @if (dataPoints() === undefined) {
        <div class="flex justify-content-center p-4">
          <p-progressSpinner aria-label="Loading progression data" />
        </div>
      } @else if ((dataPoints()?.length ?? 0) === 0) {
        <p class="text-color-secondary">No progression data available for this exercise.</p>
      } @else {
        <div style="height: 300px;">
          <canvas
            baseChart
            type="line"
            [data]="lineChartData()"
            [options]="lineChartOptions"
            aria-label="Exercise progression line chart"
          ></canvas>
        </div>
      }
    </div>
  `,
})
export class ExerciseProgressionComponent {
  private route = inject(ActivatedRoute);
  private exerciseService = inject(ExerciseService);

  private readonly exerciseId = Number(this.route.snapshot.paramMap.get('id'));

  dataPoints = toSignal(this.exerciseService.getProgressionTrends(this.exerciseId));
  exercises = toSignal(this.exerciseService.getExerciseLibrary());

  exerciseName = computed(() => {
    const list = this.exercises() ?? [];
    const exercise = list.find(e => e.id === this.exerciseId);
    return exercise?.name ?? '';
  });

  lineChartData = computed<ChartData<'line'>>(() => {
    const points = [...(this.dataPoints() ?? [])].sort((a, b) => a.date.localeCompare(b.date));
    const labels = points.map(p => p.date);
    return {
      labels,
      datasets: [
        {
          label: 'Weight (kg)',
          data: points.map(p => p.weightKg),
          borderColor: '#6366f1',
          backgroundColor: '#6366f133',
          pointRadius: 4,
          borderWidth: 1.5,
          tension: 0.3,
        },
        {
          label: 'Est. 1RM (kg)',
          data: points.map(p => p.estimatedOneRepMaxKg ?? null),
          borderColor: '#f59e0b',
          backgroundColor: 'transparent',
          pointRadius: 3,
          borderWidth: 2,
          tension: 0.3,
          spanGaps: true,
        },
      ],
    };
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
}
