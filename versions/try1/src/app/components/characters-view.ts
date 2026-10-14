import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Studio } from '../services/studio';
import { GeminiStudio } from '../services/gemini-studio';
import { Character } from '../models/studio.models';

@Component({
  selector: 'app-characters-view',
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-6 space-y-6 max-w-7xl mx-auto">
      @if (studio.activeProject(); as proj) {
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <div class="flex items-center gap-2">
              <span class="rounded bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-300">
                CHARACTER BIBLE & 3D CONTINUITY
              </span>
              <span class="text-xs text-zinc-500">Gemini 3.8 Flash Character Design Engine</span>
            </div>
            <h1 class="text-xl font-bold tracking-tight text-zinc-100 mt-1">
              Personajes de la Producción
            </h1>
            <p class="text-xs text-zinc-400 mt-0.5">
              Biblia de personajes infantiles con consistencia visual 3D, perfiles de voz y prompts para cada escena.
            </p>
          </div>

          <div class="flex items-center gap-2.5">
            <!-- Toggle AI Designer Panel -->
            <button
              type="button"
              (click)="isDesignerOpen.set(!isDesignerOpen())"
              class="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors"
            >
              <mat-icon class="!text-sm !w-4 !h-4">auto_awesome</mat-icon>
              <span>{{ isDesignerOpen() ? 'Ocultar Creador IA' : 'Diseñar con Gemini IA' }}</span>
            </button>

            <!-- Go to Storyboard -->
            <button
              type="button"
              (click)="goToStoryboard()"
              class="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors shadow-sm"
            >
              <span>Continuar a Storyboard</span>
              <mat-icon class="!text-sm !w-4 !h-4">arrow_forward</mat-icon>
            </button>
          </div>
        </div>

        <!-- Feedback notices -->
        @if (successNotice()) {
          <div class="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-300 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <mat-icon class="!text-base !w-4 !h-4 text-emerald-400">check_circle</mat-icon>
              <span>{{ successNotice() }}</span>
            </div>
            <button type="button" (click)="successNotice.set(null)" class="text-zinc-400 hover:text-white">
              <mat-icon class="!text-sm !w-4 !h-4">close</mat-icon>
            </button>
          </div>
        }

        <!-- AI Character Design Engine Panel (Gemini Studio Service) -->
        @if (isDesignerOpen()) {
          <div class="rounded-2xl border border-amber-500/30 bg-zinc-900/90 p-6 space-y-6 shadow-xl">
            <div class="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <div class="flex items-center gap-2">
                  <span class="rounded bg-amber-500 text-zinc-950 px-2 py-0.5 font-mono text-[10px] font-bold">
                    AI CHARACTER STUDIO
                  </span>
                  <span class="text-xs text-amber-200 font-semibold">Generador de Perfiles Infantiles con Gemini</span>
                </div>
                <h2 class="text-base font-bold text-zinc-100 mt-1">
                  Crear Ficha Maestra con Nombre, Rasgos de Personalidad & Estilo Visual
                </h2>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="isDesignerOpen.set(false)"
                  class="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                >
                  <mat-icon class="!text-base !w-4 !h-4">close</mat-icon>
                </button>
              </div>
            </div>

            <!-- Parameters -->
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <!-- 1. Archetype -->
              <div class="space-y-2">
                <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                  1. Arquetipo Infantil
                </label>
                <div class="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  @for (arch of geminiStudio.characterArchetypes; track arch.id) {
                    <button
                      type="button"
                      (click)="selectedArchetype.set(arch.label)"
                      class="w-full text-left rounded-lg border p-2 text-xs transition-colors flex items-center gap-2"
                      [class.border-amber-500]="selectedArchetype() === arch.label"
                      [class.bg-amber-500/10]="selectedArchetype() === arch.label"
                      [class.text-amber-300]="selectedArchetype() === arch.label"
                      [class.border-zinc-800]="selectedArchetype() !== arch.label"
                      [class.bg-zinc-950]="selectedArchetype() !== arch.label"
                      [class.text-zinc-300]="selectedArchetype() !== arch.label"
                    >
                      <mat-icon class="!text-sm !w-4 !h-4 text-amber-400">{{ arch.icon }}</mat-icon>
                      <span class="truncate">{{ arch.label }}</span>
                    </button>
                  }
                </div>
              </div>

              <!-- 2. Species & Name -->
              <div class="space-y-4">
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                    2. Especie o Tipo de Animal / Criatura
                  </label>
                  <select
                    [value]="selectedSpecies()"
                    (change)="onSpeciesChange($event)"
                    class="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                  >
                    @for (spec of geminiStudio.commonSpecies; track spec) {
                      <option [value]="spec">{{ spec }}</option>
                    }
                  </select>
                </div>

                <div class="space-y-1.5">
                  <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                    Nombre Sugerido (Opcional)
                  </label>
                  <input
                    type="text"
                    [value]="customName()"
                    (input)="onCustomNameChange($event)"
                    placeholder="Dejar vacío para que Gemini invente uno memorable"
                    class="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <!-- 3. Visual Style 3D -->
              <div class="space-y-2">
                <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                  3. Estilo Visual 3D
                </label>
                <div class="space-y-1.5">
                  @for (style of geminiStudio.visualStyles; track style.id) {
                    <button
                      type="button"
                      (click)="selectedVisualStyle.set(style.label)"
                      class="w-full text-left rounded-lg border p-2 text-xs transition-colors"
                      [class.border-amber-500]="selectedVisualStyle() === style.label"
                      [class.bg-amber-500/10]="selectedVisualStyle() === style.label"
                      [class.text-amber-300]="selectedVisualStyle() === style.label"
                      [class.border-zinc-800]="selectedVisualStyle() !== style.label"
                      [class.bg-zinc-950]="selectedVisualStyle() !== style.label"
                      [class.text-zinc-300]="selectedVisualStyle() !== style.label"
                    >
                      <div class="font-semibold truncate">{{ style.label }}</div>
                      <div class="text-[10px] text-zinc-500 mt-0.5 line-clamp-1">{{ style.desc }}</div>
                    </button>
                  }
                </div>
              </div>
            </div>

            <!-- Personality Traits Chips -->
            <div class="space-y-2 border-t border-zinc-800 pt-4">
              <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                4. Rasgos de Personalidad Infantiles (Seleccionar varios)
              </label>
              <div class="flex flex-wrap gap-2">
                @for (trait of geminiStudio.personalityTraitOptions; track trait) {
                  <button
                    type="button"
                    (click)="toggleTrait(trait)"
                    class="rounded-lg border px-2.5 py-1 text-xs transition-colors"
                    [class.border-amber-500]="selectedTraits().includes(trait)"
                    [class.bg-amber-500/20]="selectedTraits().includes(trait)"
                    [class.text-amber-300]="selectedTraits().includes(trait)"
                    [class.border-zinc-800]="!selectedTraits().includes(trait)"
                    [class.bg-zinc-950]="!selectedTraits().includes(trait)"
                    [class.text-zinc-400]="!selectedTraits().includes(trait)"
                  >
                    {{ trait }}
                  </button>
                }
              </div>
            </div>

            <!-- Action Trigger -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-zinc-800 pt-4">
              <div class="flex items-center gap-4 text-xs text-zinc-400">
                <span>Coste de creación con Gemini 3.8 Flash: <strong class="text-zinc-200">~0,005 €</strong></span>
                <span class="text-zinc-600">•</span>
                <span>Genera automáticamente modelo SVG, paleta y prompts maestros</span>
              </div>

              <button
                type="button"
                (click)="generateCharacterWithGemini()"
                [disabled]="geminiStudio.isGeneratingCharacter()"
                class="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors shadow-md disabled:opacity-50"
              >
                @if (geminiStudio.isGeneratingCharacter()) {
                  <span class="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950 border-t-transparent"></span>
                  <span>Diseñando con Gemini...</span>
                } @else {
                  <mat-icon class="!text-sm !w-4 !h-4">auto_awesome</mat-icon>
                  <span>Generar Ficha Maestra con Gemini</span>
                }
              </button>
            </div>
          </div>
        }

        <!-- Characters Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          @for (char of proj.characters; track char.id) {
            <div class="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
              <!-- Character Header -->
              <div class="flex items-start gap-4">
                <!-- 3D Avatar Portrait -->
                <div class="h-28 w-28 shrink-0 rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950 shadow-inner">
                  @if (char.referenceImages && char.referenceImages.length > 0) {
                    <img [src]="char.referenceImages[0]" class="w-full h-full object-cover" [alt]="char.name" />
                  } @else if (char.avatarSvg) {
                    <div [innerHTML]="char.avatarSvg" class="w-full h-full object-cover"></div>
                  }
                </div>

                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2">
                      <h2 class="text-lg font-bold text-zinc-100">{{ char.name }}</h2>
                      <span class="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-mono text-zinc-400">{{ char.species }}</span>
                    </div>

                    <!-- Regenerate with Gemini Button -->
                    <button
                      type="button"
                      (click)="regenerateCharacterWithGemini(char)"
                      [disabled]="geminiStudio.isGeneratingCharacter()"
                      class="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800 transition-colors disabled:opacity-50"
                      title="Regenerar prompts y consistencia con Gemini AI"
                    >
                      <mat-icon class="!text-xs !w-3.5 !h-3.5 text-amber-400">autorenew</mat-icon>
                      <span>Regenerar con IA</span>
                    </button>
                  </div>

                  @if (char.tagline) {
                    <p class="text-xs text-amber-300/90 font-medium mt-0.5">"{{ char.tagline }}"</p>
                  }
                  <p class="text-xs text-zinc-400 mt-1 italic">{{ char.personality }}</p>

                  <!-- Color Palette Swatches -->
                  <div class="mt-2.5 flex items-center gap-1.5">
                    <span class="text-[10px] font-mono uppercase text-zinc-500 mr-1">Paleta 3D:</span>
                    @for (hex of char.colorPalette; track hex) {
                      <div
                        class="h-4 w-4 rounded-full border border-black/40 shadow-sm"
                        [style.background-color]="hex"
                        [title]="hex"
                      ></div>
                    }
                  </div>
                </div>
              </div>

              <!-- Physical traits & clothing -->
              <div class="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3 text-xs space-y-2">
                <div>
                  <span class="text-[10px] font-mono uppercase text-zinc-500">Rasgos Visuales & Anatomía 3D:</span>
                  <p class="text-zinc-300 mt-0.5">{{ char.visualFeatures }}</p>
                </div>
                <div class="border-t border-zinc-800/80 pt-2">
                  <span class="text-[10px] font-mono uppercase text-zinc-500">Vestimenta & Accesorios Icónicos:</span>
                  <p class="text-zinc-300 mt-0.5">{{ char.clothing }}</p>
                </div>
              </div>

              <!-- Voice & Audio Profile -->
              <div class="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3 flex items-center justify-between text-xs">
                <div>
                  <span class="text-[10px] font-mono uppercase text-zinc-500 block">Perfil Vocal</span>
                  <span class="text-zinc-200 font-medium">{{ char.voiceProfile.voiceType }}</span>
                </div>
                <div class="flex items-center gap-3 font-mono text-[11px] text-zinc-400">
                  <span>Pitch: <strong class="text-zinc-200">{{ char.voiceProfile.pitch }}</strong></span>
                  <span>Velocidad: <strong class="text-zinc-200">{{ char.voiceProfile.speed }}</strong></span>
                </div>
              </div>

              <!-- Visual Consistency Master Prompt for Animators -->
              <div class="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs space-y-1">
                <span class="text-[10px] font-mono uppercase text-amber-300 font-semibold block">
                  Prompt Maestro de Continuidad Visual 3D:
                </span>
                <p class="font-mono text-[11px] text-zinc-300 leading-relaxed select-all">
                  {{ char.visualConsistencyPrompt }}
                </p>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class CharactersView {
  studio = inject(Studio);
  geminiStudio = inject(GeminiStudio);

  isDesignerOpen = signal<boolean>(false);
  successNotice = signal<string | null>(null);

  // Character Studio Form State
  selectedArchetype = signal<string>('Protagonista Curioso & Valiente');
  selectedSpecies = signal<string>('Zorro rojo');
  customName = signal<string>('');
  selectedVisualStyle = signal<string>('3D Cartoon Estilo Pixar / Illumination');
  selectedTraits = signal<string[]>(['Curioso e indagador', 'Empático y protector', 'Optimista inquebrantable']);

  onSpeciesChange(e: Event): void {
    this.selectedSpecies.set((e.target as HTMLSelectElement).value);
  }

  onCustomNameChange(e: Event): void {
    this.customName.set((e.target as HTMLInputElement).value);
  }

  toggleTrait(trait: string): void {
    const current = this.selectedTraits();
    if (current.includes(trait)) {
      this.selectedTraits.set(current.filter(t => t !== trait));
    } else {
      this.selectedTraits.set([...current, trait]);
    }
  }

  async generateCharacterWithGemini(): Promise<void> {
    const created = await this.geminiStudio.generateKidsCharacterProfile({
      archetype: this.selectedArchetype(),
      species: this.selectedSpecies(),
      name: this.customName() || undefined,
      personalityTraits: this.selectedTraits(),
      visualStyle: this.selectedVisualStyle()
    });

    if (created) {
      this.successNotice.set(`¡Ficha de personaje "${created.name}" creada exitosamente con Gemini 3.8 Flash!`);
      this.isDesignerOpen.set(false);
      this.customName.set('');
    }
  }

  async regenerateCharacterWithGemini(char: Character): Promise<void> {
    const created = await this.geminiStudio.generateKidsCharacterProfile({
      name: char.name,
      species: char.species,
      archetype: 'Personaje de la Serie',
      personalityTraits: [char.personality],
      visualStyle: '3D Cartoon Estilo Pixar / Illumination'
    });

    if (created) {
      this.successNotice.set(`¡Ficha de "${char.name}" actualizada con Gemini 3.8 Flash!`);
    }
  }

  goToStoryboard(): void {
    this.studio.advancePipelineStage('storyboard');
    this.studio.activeSection.set('storyboard');
  }
}
