import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterModule, RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TabMenuModule } from 'primeng/tabmenu';
import { MenuItem } from 'primeng/api';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs/operators';

@Component({
  selector: 'app-nutrition',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, RouterOutlet, TabMenuModule],
  template: `
    <div class="nutrition-shell p-3">
      <p-tabMenu
        [model]="tabs"
        [activeItem]="activeTab()"
        ariaLabel="Nutrition navigation"
      />
      <router-outlet />
    </div>
  `,
})
export class NutritionComponent {
  private router = inject(Router);

  readonly tabs: MenuItem[] = [
    { label: 'Today', icon: 'pi pi-calendar-plus', routerLink: '/nutrition' },
    { label: 'Food Library', icon: 'pi pi-book', routerLink: '/nutrition/foods' },
    { label: 'Goals', icon: 'pi pi-flag', routerLink: '/nutrition/goals' },
    { label: 'History', icon: 'pi pi-history', routerLink: '/nutrition/history' },
  ];

  private currentUrl = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      map(e => (e as NavigationEnd).urlAfterRedirects),
      startWith(this.router.url)
    )
  );

  activeTab = computed(() => {
    const url = this.currentUrl() ?? '';
    if (url.includes('/nutrition/foods')) return this.tabs[1];
    if (url.includes('/nutrition/goals')) return this.tabs[2];
    if (url.includes('/nutrition/history')) return this.tabs[3];
    return this.tabs[0];
  });
}
