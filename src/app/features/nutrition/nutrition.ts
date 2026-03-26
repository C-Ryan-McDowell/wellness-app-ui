import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterModule, RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TabsModule } from 'primeng/tabs';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs/operators';

@Component({
  selector: 'app-nutrition',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, RouterOutlet, TabsModule],
  template: `
    <div class="nutrition-shell p-3">
      <p-tabs [value]="activeTab()" (valueChange)="navigate($event)">
        <p-tablist>
          <p-tab value="today"><i class="pi pi-calendar-plus mr-1"></i>Today</p-tab>
          <p-tab value="foods"><i class="pi pi-book mr-1"></i>Food Library</p-tab>
          <p-tab value="goals"><i class="pi pi-flag mr-1"></i>Goals</p-tab>
          <p-tab value="history"><i class="pi pi-history mr-1"></i>History</p-tab>
        </p-tablist>
      </p-tabs>
      <router-outlet />
    </div>
  `,
})
export class NutritionComponent {
  private router = inject(Router);

  private currentUrl = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      map(e => (e as NavigationEnd).urlAfterRedirects),
      startWith(this.router.url)
    )
  );

  activeTab = computed(() => {
    const url = this.currentUrl() ?? '';
    if (url.includes('/nutrition/foods')) return 'foods';
    if (url.includes('/nutrition/goals')) return 'goals';
    if (url.includes('/nutrition/history')) return 'history';
    return 'today';
  });

  navigate(tab: string | number | undefined): void {
    const key = String(tab ?? 'today');
    const routes: Record<string, string> = {
      today: '/nutrition',
      foods: '/nutrition/foods',
      goals: '/nutrition/goals',
      history: '/nutrition/history',
    };
    this.router.navigate([routes[key] ?? '/nutrition']);
  }
}
