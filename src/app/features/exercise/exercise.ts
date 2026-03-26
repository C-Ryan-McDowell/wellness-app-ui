import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterModule, RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TabsModule } from 'primeng/tabs';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs/operators';

@Component({
  selector: 'app-exercise',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, RouterOutlet, TabsModule],
  template: `
    <div class="exercise-shell p-3">
      <p-tabs [value]="activeTab()" (valueChange)="navigate($event)">
        <p-tablist>
          <p-tab value="today"><i class="pi pi-calendar-plus mr-1"></i>Today</p-tab>
          <p-tab value="library"><i class="pi pi-book mr-1"></i>Library</p-tab>
          <p-tab value="history"><i class="pi pi-history mr-1"></i>History</p-tab>
        </p-tablist>
      </p-tabs>
      <router-outlet />
    </div>
  `,
})
export class ExerciseComponent {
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
    if (url.includes('/exercise/library')) return 'library';
    if (url.includes('/exercise/history') || url.includes('/exercise/progression')) return 'history';
    return 'today';
  });

  navigate(tab: string | number | undefined): void {
    const key = String(tab ?? 'today');
    const routes: Record<string, string> = {
      today: '/exercise',
      library: '/exercise/library',
      history: '/exercise/history',
    };
    this.router.navigate([routes[key] ?? '/exercise']);
  }
}
