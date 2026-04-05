export interface LogWeightRequest {
  weightLbs: number;
  timeOfDay?: number;
  notes?: string;
  date?: string;
}

export interface WeightLogDto {
  id: number;
  date: string;
  weightLbs: number;
  timeOfDay: number;
  isPrimary: boolean;
  notes?: string;
}

export interface DailyMovingAverageDto {
  date: string;
  movingAverageLbs: number;
}

export interface WeightTrendsDto {
  movingAverages: DailyMovingAverageDto[];
  weekOverWeekDeltaLbs?: number;
  rateOfChangeLbsPerWeek?: number;
}

export interface BmiDto {
  weightKg: number;
  heightCm: number;
  bmi: number;
  category: string;
}
