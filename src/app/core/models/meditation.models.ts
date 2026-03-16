export interface LogMeditationSessionRequest {
  date: string;
  startTime: string;
  durationMinutes: number;
  sessionType?: number;
  preAnxietyRating: number;
  postAnxietyRating: number;
  preMoodRating: number;
  postMoodRating: number;
  qualityRating: number;
  notes?: string;
}

export interface MeditationSessionDto {
  id: number;
  date: string;
  startTime: string;
  durationMinutes: number;
  sessionType: number;
  preAnxietyRating: number;
  postAnxietyRating: number;
  preMoodRating: number;
  postMoodRating: number;
  qualityRating: number;
  notes?: string;
}

export interface MeditationStreaksDto {
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
  totalLifetimeMinutes: number;
}

export interface SessionTypeMoodBreakdownDto {
  sessionType: number;
  averageMoodDelta: number;
  averageAnxietyDelta: number;
  averageQualityRating: number;
  sessionCount: number;
}

export interface DailyMoodTrendDto {
  date: string;
  averageMoodDelta: number;
  averageAnxietyDelta: number;
  sessionCount: number;
}

export interface MoodTrendsDto {
  averageMoodDelta: number;
  averageAnxietyDelta: number;
  averageQualityRating: number;
  bySessionType: SessionTypeMoodBreakdownDto[];
  dailyTrends: DailyMoodTrendDto[];
}
