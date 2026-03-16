export interface CreateCustomFoodRequest {
  name: string;
  brand?: string;
  servingSizeGrams: number;
  servingDescription: string;
  caloriesPerServing: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams?: number;
  sugarGrams?: number;
}

export interface LogMealItemRequest {
  foodId: number;
  servingQuantity: number;
}

export interface LogMealRequest {
  date: string;
  mealType: number;
  notes?: string;
  items: LogMealItemRequest[];
}

export interface SetNutritionGoalRequest {
  caloriesTarget: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export interface FoodDto {
  id: number;
  name: string;
  brand?: string;
  servingSizeGrams: number;
  servingDescription: string;
  caloriesPerServing: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams?: number;
  sugarGrams?: number;
  isCustom: boolean;
  usdaFdcId?: number;
}

export interface UsdaFoodResultDto {
  fdcId: number;
  description: string;
  brandOwner?: string;
  servingSize: number;
  servingSizeUnit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealItemDto {
  id: number;
  foodId: number;
  foodName: string;
  servingQuantity: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export interface MealDto {
  id: number;
  date: string;
  mealType: number;
  notes?: string;
  items: MealItemDto[];
}

export interface MacroTotalsDto {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export interface NutritionGoalDto {
  caloriesTarget: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  effectiveDate: string;
}

export interface DailyNutritionSummaryDto {
  date: string;
  goal: NutritionGoalDto | null;
  meals: MealDto[];
  totals: MacroTotalsDto;
  remainingMacros: MacroTotalsDto;
}
