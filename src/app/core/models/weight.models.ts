export interface LogWeightRequest {
  weightKg: number;
  timeOfDay?: number;
  notes?: string;
  date?: string;
}

export interface WeightLogDto {
  id: number;
  date: string;
  weightKg: number;
  timeOfDay: number;
  isPrimary: boolean;
  notes?: string;
}

export interface DailyMovingAverageDto {
  date: string;
  movingAverageKg: number;
}

export interface WeightTrendsDto {
  movingAverages: DailyMovingAverageDto[];
  weekOverWeekDeltaKg?: number;
  rateOfChangeKgPerWeek?: number;
}

export interface BmiDto {
  weightKg: number;
  heightCm: number;
  bmi: number;
  category: string;
}
