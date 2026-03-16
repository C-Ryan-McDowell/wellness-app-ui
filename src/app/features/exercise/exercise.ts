import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterModule, RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TabMenuModule } from 'primeng/tabmenu';
import { MenuItem } from 'primeng/api';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs/operators';

@Component({
  selector: 'app-exercise',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, RouterOutlet, TabMenuModule],
  template: `
    <div class="exercise-shell p-3">
      <p-tabMenu
        [model]="tabs"
        [activeItem]="activeTab()"
        ariaLabel="Exercise navigation"
      />
      <router-outlet />
    </div>
  `,
})
export class ExerciseComponent {
  private router = inject(Router);

  readonly tabs: MenuItem[] = [
    { label: 'Today', icon: 'pi pi-calendar-plus', routerLink: '/exercise' },
    { label: 'Library', icon: 'pi pi-book', routerLink: '/exercise/library' },
    { label: 'History', icon: 'pi pi-history', routerLink: '/exercise/history' },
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
    if (url.includes('/exercise/library')) return this.tabs[1];
    if (url.includes('/exercise/history') || url.includes('/exercise/progression')) return this.tabs[2];
    return this.tabs[0];
  });
}
