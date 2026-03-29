import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { LoginComponent } from './features/login/login';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard').then(m => m.DashboardComponent),
    canActivate: [authGuard]
  },
  {
    path: 'nutrition',
    loadComponent: () => import('./features/nutrition/nutrition').then(m => m.NutritionComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/nutrition/today/nutrition-today').then(m => m.NutritionTodayComponent),
      },
      {
        path: 'foods',
        loadComponent: () => import('./features/nutrition/foods/nutrition-foods').then(m => m.NutritionFoodsComponent),
      },
      {
        path: 'goals',
        loadComponent: () => import('./features/nutrition/goals/nutrition-goals').then(m => m.NutritionGoalsComponent),
      },
      {
        path: 'history',
        loadComponent: () => import('./features/nutrition/history/nutrition-history').then(m => m.NutritionHistoryComponent),
      },
    ]
  },
  {
    path: 'fasting',
    loadComponent: () => import('./features/fasting/fasting').then(m => m.FastingComponent),
    canActivate: [authGuard]
  },
  {
    path: 'weight',
    loadComponent: () => import('./features/weight/weight').then(m => m.WeightComponent),
    canActivate: [authGuard]
  },
  {
    path: 'exercise',
    loadComponent: () => import('./features/exercise/exercise').then(m => m.ExerciseComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/exercise/today/exercise-today').then(m => m.ExerciseTodayComponent),
      },
      {
        path: 'library',
        loadComponent: () => import('./features/exercise/library/exercise-library').then(m => m.ExerciseLibraryComponent),
      },
      {
        path: 'history',
        loadComponent: () => import('./features/exercise/history/exercise-history').then(m => m.ExerciseHistoryComponent),
      },
      {
        path: 'progression/:id',
        loadComponent: () => import('./features/exercise/progression/exercise-progression').then(m => m.ExerciseProgressionComponent),
      },
    ]
  },
  {
    path: 'meditation',
    loadComponent: () => import('./features/meditation/meditation').then(m => m.MeditationComponent),
    canActivate: [authGuard]
  },
  // {
  //   path: 'admin',
  //   loadComponent: () => import('./features/admin/admin').then((m) => m.AdminComponent),
  //   canActivate: [authGuard, roleGuard(['Admin'])]
  // },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
];
