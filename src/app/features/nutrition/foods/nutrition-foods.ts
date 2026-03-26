import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { switchMap, startWith, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TabsModule } from 'primeng/tabs';
import { NutritionService } from '../../../core/services/nutrition.service';
import { FoodDto, UsdaFoodResultDto } from '../../../core/models/nutrition.models';

@Component({
  selector: 'app-nutrition-foods',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    InputNumberModule,
    MessageModule,
    ProgressSpinnerModule,
    TabsModule,
  ],
  template: `
    <div class="nutrition-foods p-3">
      <div class="flex justify-content-between align-items-center mb-3">
        <h2 class="m-0 text-xl font-semibold">Food Library</h2>
        <p-button
          label="+ Add Custom Food"
          icon="pi pi-plus"
          (onClick)="showAddFoodDialog.set(true)"
          ariaLabel="Add custom food"
        />
      </div>

      @if (deleteErrorMessage()) {
        <p-message
          severity="warn"
          [text]="deleteErrorMessage()!"
          styleClass="mb-3 w-full"
        />
      }

      <p-tabs [value]="activeTabValue()" (valueChange)="onTabValueChange($event)">
        <p-tablist>
          <p-tab value="library">Library</p-tab>
          <p-tab value="usda">Search USDA</p-tab>
        </p-tablist>
        <p-tabpanels>
          <p-tabpanel value="library">
            <div class="mb-2 mt-2">
              <input
                pInputText
                placeholder="Filter by name or brand..."
                [value]="filterText()"
                (input)="filterText.set($any($event.target).value)"
                class="w-full"
                aria-label="Filter foods"
              />
            </div>
            @if (!foods()) {
              <div class="flex justify-content-center p-4">
                <p-progressSpinner aria-label="Loading food library" />
              </div>
            } @else {
              <p-table
                [value]="filteredFoods()"
                [paginator]="filteredFoods().length > 15"
                [rows]="15"
                responsiveLayout="scroll"
                ariaLabel="Food library table"
              >
                <ng-template pTemplate="header">
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Brand</th>
                    <th scope="col">Cal</th>
                    <th scope="col">Protein</th>
                    <th scope="col">Carbs</th>
                    <th scope="col">Fat</th>
                    <th scope="col">Source</th>
                    <th scope="col"><span class="sr-only">Actions</span></th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-food>
                  <tr>
                    <td>{{ food.name }}</td>
                    <td>{{ food.brand ?? '—' }}</td>
                    <td>{{ food.caloriesPerServing }}</td>
                    <td>{{ food.proteinGrams }}g</td>
                    <td>{{ food.carbsGrams }}g</td>
                    <td>{{ food.fatGrams }}g</td>
                    <td>{{ food.isCustom ? 'Custom' : 'USDA' }}</td>
                    <td>
                      <p-button
                        icon="pi pi-trash"
                        severity="danger"
                        [text]="true"
                        [rounded]="true"
                        size="small"
                        (onClick)="deleteFood(food)"
                        [ariaLabel]="'Delete ' + food.name"
                      />
                    </td>
                  </tr>
                </ng-template>
                <ng-template pTemplate="emptymessage">
                  <tr>
                    <td colspan="8" class="text-center text-color-secondary p-4">No foods found.</td>
                  </tr>
                </ng-template>
              </p-table>
            }
          </p-tabpanel>

          <p-tabpanel value="usda">
            <div class="flex gap-2 mt-2 mb-3">
              <input
                pInputText
                placeholder="Search USDA database..."
                [value]="usdaQuery()"
                (input)="usdaQuery.set($any($event.target).value)"
                (keydown.enter)="searchUsda()"
                class="flex-1"
                aria-label="USDA search query"
              />
              <p-button
                label="Search"
                icon="pi pi-search"
                (onClick)="searchUsda()"
                [loading]="usdaLoading()"
                ariaLabel="Search USDA"
              />
            </div>
            @if (usdaResults().length > 0) {
              <p-table
                [value]="usdaResults()"
                responsiveLayout="scroll"
                ariaLabel="USDA search results"
              >
                <ng-template pTemplate="header">
                  <tr>
                    <th scope="col">Description</th>
                    <th scope="col">Brand</th>
                    <th scope="col">Cal</th>
                    <th scope="col">P</th>
                    <th scope="col">C</th>
                    <th scope="col">F</th>
                    <th scope="col"><span class="sr-only">Import</span></th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-food>
                  <tr>
                    <td>{{ food.description }}</td>
                    <td>{{ food.brandOwner ?? '—' }}</td>
                    <td>{{ food.calories }}</td>
                    <td>{{ food.protein }}g</td>
                    <td>{{ food.carbs }}g</td>
                    <td>{{ food.fat }}g</td>
                    <td>
                      <p-button
                        label="Import"
                        size="small"
                        (onClick)="importFood(food.fdcId)"
                        [ariaLabel]="'Import ' + food.description"
                      />
                    </td>
                  </tr>
                </ng-template>
              </p-table>
            } @else if (usdaSearched()) {
              <p class="text-color-secondary text-center p-4">No results found.</p>
            }
          </p-tabpanel>
        </p-tabpanels>
      </p-tabs>

      <!-- Add Custom Food Dialog -->
      <p-dialog
        header="Add Custom Food"
        [(visible)]="addFoodVisible"
        [modal]="true"
        [style]="{ width: '500px' }"
        [draggable]="false"
        ariaLabel="Add custom food"
      >
        <form [formGroup]="addFoodForm" (ngSubmit)="submitAddFood()" class="flex flex-column gap-3 pt-2">
          <div class="flex flex-column gap-1">
            <label for="foodName" class="font-semibold">Name <span aria-hidden="true">*</span></label>
            <input pInputText id="foodName" formControlName="name" placeholder="e.g. Greek Yogurt" required />
          </div>
          <div class="flex flex-column gap-1">
            <label for="foodBrand" class="font-semibold">Brand</label>
            <input pInputText id="foodBrand" formControlName="brand" placeholder="e.g. Chobani" />
          </div>
          <div class="grid">
            <div class="col-6 flex flex-column gap-1">
              <label for="servingSize" class="font-semibold">Serving Size (g) <span aria-hidden="true">*</span></label>
              <p-inputNumber inputId="servingSize" formControlName="servingSizeGrams" [min]="0" ariaLabel="Serving size in grams" />
            </div>
            <div class="col-6 flex flex-column gap-1">
              <label for="servingDesc" class="font-semibold">Serving Description <span aria-hidden="true">*</span></label>
              <input pInputText id="servingDesc" formControlName="servingDescription" placeholder="e.g. 1 cup" required />
            </div>
          </div>
          <div class="grid">
            <div class="col-6 flex flex-column gap-1">
              <label for="calories" class="font-semibold">Calories <span aria-hidden="true">*</span></label>
              <p-inputNumber inputId="calories" formControlName="caloriesPerServing" [min]="0" ariaLabel="Calories per serving" />
            </div>
            <div class="col-6 flex flex-column gap-1">
              <label for="protein" class="font-semibold">Protein (g) <span aria-hidden="true">*</span></label>
              <p-inputNumber inputId="protein" formControlName="proteinGrams" [min]="0" ariaLabel="Protein grams" />
            </div>
          </div>
          <div class="grid">
            <div class="col-6 flex flex-column gap-1">
              <label for="carbs" class="font-semibold">Carbs (g) <span aria-hidden="true">*</span></label>
              <p-inputNumber inputId="carbs" formControlName="carbsGrams" [min]="0" ariaLabel="Carbs grams" />
            </div>
            <div class="col-6 flex flex-column gap-1">
              <label for="fat" class="font-semibold">Fat (g) <span aria-hidden="true">*</span></label>
              <p-inputNumber inputId="fat" formControlName="fatGrams" [min]="0" ariaLabel="Fat grams" />
            </div>
          </div>
          <div class="grid">
            <div class="col-6 flex flex-column gap-1">
              <label for="fiber" class="font-semibold">Fiber (g)</label>
              <p-inputNumber inputId="fiber" formControlName="fiberGrams" [min]="0" ariaLabel="Fiber grams" />
            </div>
            <div class="col-6 flex flex-column gap-1">
              <label for="sugar" class="font-semibold">Sugar (g)</label>
              <p-inputNumber inputId="sugar" formControlName="sugarGrams" [min]="0" ariaLabel="Sugar grams" />
            </div>
          </div>
          <div class="flex gap-2 justify-content-end">
            <p-button type="button" label="Cancel" severity="secondary" (onClick)="showAddFoodDialog.set(false)" ariaLabel="Cancel" />
            <p-button
              type="submit"
              label="Save"
              [loading]="savingFood()"
              [disabled]="addFoodForm.invalid || savingFood()"
              ariaLabel="Save food"
            />
          </div>
        </form>
      </p-dialog>
    </div>
  `,
})
export class NutritionFoodsComponent {
  private nutritionService = inject(NutritionService);
  private fb = inject(FormBuilder);

  private refresh$ = new Subject<void>();

  foods = toSignal(
    this.refresh$.pipe(
      startWith(undefined),
      switchMap(() => this.nutritionService.getFoodLibrary())
    )
  );

  filterText = signal('');
  activeTabValue = signal<string>('library');
  usdaQuery = signal('');
  usdaResults = signal<UsdaFoodResultDto[]>([]);
  usdaLoading = signal(false);
  usdaSearched = signal(false);
  showAddFoodDialog = signal(false);
  addFoodVisible = this.showAddFoodDialog;
  savingFood = signal(false);
  deleteErrorMessage = signal<string | null>(null);

  filteredFoods = computed(() => {
    const q = this.filterText().toLowerCase();
    const all = this.foods() ?? [];
    if (!q) return all;
    return all.filter((f: FoodDto) =>
      f.name.toLowerCase().includes(q) || (f.brand ?? '').toLowerCase().includes(q)
    );
  });

  addFoodForm = this.fb.group({
    name: ['', Validators.required],
    brand: [''],
    servingSizeGrams: [100, [Validators.required, Validators.min(0)]],
    servingDescription: ['', Validators.required],
    caloriesPerServing: [0, [Validators.required, Validators.min(0)]],
    proteinGrams: [0, [Validators.required, Validators.min(0)]],
    carbsGrams: [0, [Validators.required, Validators.min(0)]],
    fatGrams: [0, [Validators.required, Validators.min(0)]],
    fiberGrams: [null as number | null],
    sugarGrams: [null as number | null],
  });

  searchUsda(): void {
    const q = this.usdaQuery().trim();
    if (!q) return;
    this.usdaLoading.set(true);
    this.usdaSearched.set(false);
    this.nutritionService.searchUsda(q).subscribe({
      next: results => {
        this.usdaResults.set(results);
        this.usdaLoading.set(false);
        this.usdaSearched.set(true);
      },
      error: () => {
        this.usdaLoading.set(false);
        this.usdaSearched.set(true);
      },
    });
  }

  importFood(fdcId: number): void {
    this.nutritionService.importFood(fdcId).subscribe({
      next: () => {
        this.refresh$.next();
        this.activeTabValue.set('library');
      },
    });
  }

  onTabValueChange(value: string | number | undefined): void {
    this.activeTabValue.set(String(value ?? 'library'));
  }

  deleteFood(food: FoodDto): void {
    this.deleteErrorMessage.set(null);
    this.nutritionService.deleteFood(food.id).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 409) {
          this.deleteErrorMessage.set(`"${food.name}" is used in meal logs and cannot be deleted.`);
        }
        return of(undefined);
      })
    ).subscribe({
      next: result => {
        if (result !== undefined) {
          this.refresh$.next();
        }
      },
    });
  }

  submitAddFood(): void {
    if (this.addFoodForm.invalid) return;
    this.savingFood.set(true);
    const v = this.addFoodForm.getRawValue();
    this.nutritionService.createCustomFood({
      name: v.name!,
      brand: v.brand || undefined,
      servingSizeGrams: v.servingSizeGrams!,
      servingDescription: v.servingDescription!,
      caloriesPerServing: v.caloriesPerServing!,
      proteinGrams: v.proteinGrams!,
      carbsGrams: v.carbsGrams!,
      fatGrams: v.fatGrams!,
      fiberGrams: v.fiberGrams ?? undefined,
      sugarGrams: v.sugarGrams ?? undefined,
    }).subscribe({
      next: () => {
        this.savingFood.set(false);
        this.showAddFoodDialog.set(false);
        this.addFoodForm.reset({
          name: '', brand: '', servingSizeGrams: 100,
          servingDescription: '', caloriesPerServing: 0,
          proteinGrams: 0, carbsGrams: 0, fatGrams: 0,
          fiberGrams: null, sugarGrams: null,
        });
        this.refresh$.next();
      },
      error: () => this.savingFood.set(false),
    });
  }
}
