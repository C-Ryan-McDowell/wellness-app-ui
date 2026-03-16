export interface FastingPeriodDto {
  id: number;
  startTime: string;
  endTime?: string;
  notes?: string;
  durationHours?: number;
  durationMinutes?: number;
}

export type ActiveFastDto = FastingPeriodDto;

export interface FastingStreaksDto {
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;
}
