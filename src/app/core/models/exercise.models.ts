export interface CreateExerciseRequest {
  name: string;
  muscleGroup: string;
  category: number;
  progressionType: number;
  notes?: string;
}

export interface LogWorkoutRequest {
  date: string;
  name: string;
  durationMinutes?: number;
  notes?: string;
}

export interface AddWorkoutSetRequest {
  exerciseId: number;
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe?: number;
  rir?: number;
  isWarmup: boolean;
}

export interface UpdateOneRepMaxRequest {
  oneRepMaxKg: number;
}

export interface ExerciseDto {
  id: number;
  name: string;
  muscleGroup: string;
  category: number;
  progressionType: number;
  notes?: string;
}

export interface WorkoutSetDto {
  id: number;
  exerciseId: number;
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe?: number;
  rir?: number;
  isWarmup: boolean;
  estimatedOneRepMaxKg?: number;
}

export interface WorkoutDto {
  id: number;
  date: string;
  name: string;
  durationMinutes?: number;
  notes?: string;
  sets: WorkoutSetDto[];
}

export interface OneRepMaxDto {
  id: number;
  exerciseId: number;
  date: string;
  oneRepMaxKg: number;
  calculationMethod: number;
}

export interface ProgressionDataPointDto {
  date: string;
  weightKg: number;
  estimatedOneRepMaxKg?: number;
}

export interface LiftRecommendationDto {
  exerciseId: number;
  exerciseName: string;
  progressionType: number;
  suggestedWeightKg?: number;
  suggestedReps?: number;
  notes: string;
}
