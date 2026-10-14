import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Studio } from '../services/studio';
import { GeminiStudio } from '../services/gemini-studio';
import {
  KidsGenreType,
  KidsMoralValue,
  KidsTargetAge,
  NarrativeStructureType
} from '../models/studio.models';

@Component({
  selector: 'app-story-view',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-6 space-y-6 max-w-7xl mx-auto">
      @if (studio.activeProject(); as proj) {
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <div class="flex items-center gap-2">
              <span class="rounded bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-300">
                STORY ARCHITECTURE & NARRATIVE ENGINE
              </span>
              <span class="text-xs text-zinc-500">Gemini 3.8 Flash Generative Service</span>
            </div>
            <h1 class="text-xl font-bold tracking-tight text-zinc-100 mt-1">
              {{ proj.title }}
            </h1>
            <p class="text-xs text-zinc-400 mt-0.5">
              Guion audiovisual infantil estructurado para animación 3D y canal de YouTube Kids.
            </p>
          </div>

          <div class="flex items-center gap-2">
            <!-- Save / Next Stage -->
            <button
              type="button"
              (click)="saveStoryChanges()"
              class="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors shadow-sm"
            >
              <span>Guardar & Continuar a Personajes</span>
              <mat-icon class="!text-sm !w-4 !h-4">arrow_forward</mat-icon>
            </button>
          </div>
        </div>

        <!-- Navigation Tabs -->
        <div class="flex items-center gap-2 border-b border-zinc-800 pb-2">
          <button
            type="button"
            (click)="activeTab.set('genre-studio')"
            class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
            [class.bg-amber-500]="activeTab() === 'genre-studio'"
            [class.text-zinc-950]="activeTab() === 'genre-studio'"
            [class.font-bold]="activeTab() === 'genre-studio'"
            [class.text-zinc-400]="activeTab() !== 'genre-studio'"
            [class.bg-zinc-800]="activeTab() !== 'genre-studio'"
          >
            <mat-icon class="!text-sm !w-4 !h-4">auto_awesome</mat-icon>
            <span>Motor de Género Infantil (Gemini AI)</span>
          </button>
          <button
            type="button"
            (click)="activeTab.set('overview')"
            class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
            [class.bg-zinc-800]="activeTab() === 'overview'"
            [class.text-zinc-100]="activeTab() === 'overview'"
            [class.text-zinc-400]="activeTab() !== 'overview'"
          >
            Arco & Premisa Pedagógica
          </button>
          <button
            type="button"
            (click)="activeTab.set('scenes')"
            class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
            [class.bg-zinc-800]="activeTab() === 'scenes'"
            [class.text-zinc-100]="activeTab() === 'scenes'"
            [class.text-zinc-400]="activeTab() !== 'scenes'"
          >
            Estructura de Escenas ({{ proj.scenes.length }})
          </button>
          <button
            type="button"
            (click)="activeTab.set('json')"
            class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
            [class.bg-zinc-800]="activeTab() === 'json'"
            [class.text-zinc-100]="activeTab() === 'json'"
            [class.text-zinc-400]="activeTab() !== 'json'"
          >
            Esquema JSON Canónico
          </button>
        </div>

        <!-- Notification Banner -->
        @if (successBanner()) {
          <div class="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-300 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <mat-icon class="!text-base !w-4 !h-4 text-emerald-400">check_circle</mat-icon>
              <span>{{ successBanner() }}</span>
            </div>
            <button type="button" (click)="successBanner.set(null)" class="text-zinc-400 hover:text-white">
              <mat-icon class="!text-sm !w-4 !h-4">close</mat-icon>
            </button>
          </div>
        }

        @if (geminiStudio.lastError(); as err) {
          <div class="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-300 flex items-center gap-2">
            <mat-icon class="!text-base !w-4 !h-4 text-red-400">error</mat-icon>
            <span>{{ err }}</span>
          </div>
        }

        <!-- TAB 0: Kids Genre Studio Engine (Gemini AI Service) -->
        @if (activeTab() === 'genre-studio') {
          <div class="space-y-6">
            <!-- Intro Card -->
            <div class="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-zinc-900 to-zinc-900/60 p-5">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="rounded bg-amber-500 text-zinc-950 px-2 py-0.5 font-mono text-[10px] font-bold">
                      GEMINI 3.8 FLASH
                    </span>
                    <span class="text-xs text-amber-200 font-semibold">Generador Audiovisual por Género</span>
                  </div>
                  <h2 class="text-lg font-bold text-zinc-100 mt-1">
                    Diseño de Guion Narrativo Estructurado
                  </h2>
                  <p class="text-xs text-zinc-400 mt-0.5 max-w-2xl">
                    Configura los parámetros pedagógicos y de género infantil. El servicio de Gemini orquestará las escenas,
                    cámaras, diálogos, efectos sonoros y música instrumental con consistencia de producción.
                  </p>
                </div>

                <button
                  type="button"
                  (click)="generateStoryWithGemini()"
                  [disabled]="geminiStudio.isGeneratingStory()"
                  class="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 shrink-0"
                >
                  @if (geminiStudio.isGeneratingStory()) {
                    <span class="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950 border-t-transparent"></span>
                    <span>Generando Guion...</span>
                  } @else {
                    <mat-icon class="!text-base !w-4 !h-4">auto_awesome</mat-icon>
                    <span>Generar Guion con Gemini (~0,015 €)</span>
                  }
                </button>
              </div>
            </div>

            <!-- Parameters Grid -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <!-- Left Column: Genre and Target Age Selection -->
              <div class="lg:col-span-2 space-y-5">
                <!-- 1. Kids Genre Selection -->
                <div class="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                  <div class="flex items-center justify-between">
                    <label class="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
                      <mat-icon class="!text-sm !w-4 !h-4 text-amber-400">category</mat-icon>
                      <span>1. Seleccionar Género Infantil</span>
                    </label>
                    <span class="text-[11px] text-zinc-500 font-mono">8 géneros especializados</span>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    @for (genre of geminiStudio.kidsGenres; track genre.id) {
                      <button
                        type="button"
                        (click)="selectGenre(genre.id)"
                        class="flex items-start gap-3 rounded-xl border p-3 text-left transition-all"
                        [class.border-amber-500]="selectedGenre() === genre.id"
                        [class.bg-amber-500/10]="selectedGenre() === genre.id"
                        [class.border-zinc-800]="selectedGenre() !== genre.id"
                        [class.bg-zinc-950]="selectedGenre() !== genre.id"
                        [class.hover:border-zinc-700]="selectedGenre() !== genre.id"
                      >
                        <div
                          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm"
                          [class.bg-amber-500/20]="selectedGenre() === genre.id"
                          [class.border-amber-500/40]="selectedGenre() === genre.id"
                          [class.text-amber-300]="selectedGenre() === genre.id"
                          [class.bg-zinc-900]="selectedGenre() !== genre.id"
                          [class.border-zinc-800]="selectedGenre() !== genre.id"
                          [class.text-zinc-400]="selectedGenre() !== genre.id"
                        >
                          <mat-icon class="!text-base !w-4 !h-4">{{ genre.icon }}</mat-icon>
                        </div>
                        <div class="flex-1 min-w-0">
                          <div class="flex items-center justify-between">
                            <span class="text-xs font-bold text-zinc-200">{{ genre.label }}</span>
                            <span class="rounded bg-zinc-800 px-1.5 py-0.2 font-mono text-[9px] text-zinc-400">{{ genre.recommendedAge }} años</span>
                          </div>
                          <p class="text-[11px] text-zinc-400 mt-1 leading-snug line-clamp-2">{{ genre.description }}</p>
                        </div>
                      </button>
                    }
                  </div>
                </div>

                <!-- 2. Target Age & Narrative Structure -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <!-- Age Range -->
                  <div class="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                    <label class="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
                      <mat-icon class="!text-sm !w-4 !h-4 text-amber-400">face</mat-icon>
                      <span>2. Rango de Edad</span>
                    </label>

                    <div class="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        (click)="selectedAge.set('2-3')"
                        class="rounded-xl border p-2.5 text-xs text-left transition-colors"
                        [class.border-amber-500]="selectedAge() === '2-3'"
                        [class.bg-amber-500/10]="selectedAge() === '2-3'"
                        [class.text-amber-300]="selectedAge() === '2-3'"
                        [class.border-zinc-800]="selectedAge() !== '2-3'"
                        [class.bg-zinc-950]="selectedAge() !== '2-3'"
                        [class.text-zinc-300]="selectedAge() !== '2-3'"
                      >
                        <div class="font-bold">2–3 años</div>
                        <div class="text-[10px] text-zinc-500 mt-0.5">Primeros Pasos</div>
                      </button>

                      <button
                        type="button"
                        (click)="selectedAge.set('4-6')"
                        class="rounded-xl border p-2.5 text-xs text-left transition-colors"
                        [class.border-amber-500]="selectedAge() === '4-6'"
                        [class.bg-amber-500/10]="selectedAge() === '4-6'"
                        [class.text-amber-300]="selectedAge() === '4-6'"
                        [class.border-zinc-800]="selectedAge() !== '4-6'"
                        [class.bg-zinc-950]="selectedAge() !== '4-6'"
                        [class.text-zinc-300]="selectedAge() !== '4-6'"
                      >
                        <div class="font-bold">4–6 años</div>
                        <div class="text-[10px] text-zinc-500 mt-0.5">Preescolar</div>
                      </button>

                      <button
                        type="button"
                        (click)="selectedAge.set('7-9')"
                        class="rounded-xl border p-2.5 text-xs text-left transition-colors"
                        [class.border-amber-500]="selectedAge() === '7-9'"
                        [class.bg-amber-500/10]="selectedAge() === '7-9'"
                        [class.text-amber-300]="selectedAge() === '7-9'"
                        [class.border-zinc-800]="selectedAge() !== '7-9'"
                        [class.bg-zinc-950]="selectedAge() !== '7-9'"
                        [class.text-zinc-300]="selectedAge() !== '7-9'"
                      >
                        <div class="font-bold">7–9 años</div>
                        <div class="text-[10px] text-zinc-500 mt-0.5">Primaria Temprana</div>
                      </button>

                      <button
                        type="button"
                        (click)="selectedAge.set('10-12')"
                        class="rounded-xl border p-2.5 text-xs text-left transition-colors"
                        [class.border-amber-500]="selectedAge() === '10-12'"
                        [class.bg-amber-500/10]="selectedAge() === '10-12'"
                        [class.text-amber-300]="selectedAge() === '10-12'"
                        [class.border-zinc-800]="selectedAge() !== '10-12'"
                        [class.bg-zinc-950]="selectedAge() !== '10-12'"
                        [class.text-zinc-300]="selectedAge() !== '10-12'"
                      >
                        <div class="font-bold">10–12 años</div>
                        <div class="text-[10px] text-zinc-500 mt-0.5">Preadolescentes</div>
                      </button>
                    </div>
                  </div>

                  <!-- Narrative Structure -->
                  <div class="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                    <label class="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
                      <mat-icon class="!text-sm !w-4 !h-4 text-amber-400">schema</mat-icon>
                      <span>3. Estructura Narrativa</span>
                    </label>

                    <div class="space-y-1.5">
                      @for (struct of geminiStudio.narrativeStructures; track struct.id) {
                        <button
                          type="button"
                          (click)="selectedStructure.set(struct.id)"
                          class="w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors"
                          [class.border-amber-500]="selectedStructure() === struct.id"
                          [class.bg-amber-500/10]="selectedStructure() === struct.id"
                          [class.text-amber-300]="selectedStructure() === struct.id"
                          [class.border-zinc-800]="selectedStructure() !== struct.id"
                          [class.bg-zinc-950]="selectedStructure() !== struct.id"
                          [class.text-zinc-300]="selectedStructure() !== struct.id"
                        >
                          <div class="font-semibold">{{ struct.label }}</div>
                          <div class="text-[10px] text-zinc-500 mt-0.5 line-clamp-1">{{ struct.desc }}</div>
                        </button>
                      }
                    </div>
                  </div>
                </div>

                <!-- 3. Core Moral Value / Teaching -->
                <div class="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                  <label class="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold flex items-center gap-1.5">
                    <mat-icon class="!text-sm !w-4 !h-4 text-amber-400">psychology</mat-icon>
                    <span>4. Valor Pedagógico / Enseñanza Moral</span>
                  </label>

                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    @for (moral of geminiStudio.moralValues; track moral.id) {
                      <button
                        type="button"
                        (click)="selectedMoral.set(moral.id)"
                        class="rounded-xl border p-3 text-left transition-colors"
                        [class.border-amber-500]="selectedMoral() === moral.id"
                        [class.bg-amber-500/10]="selectedMoral() === moral.id"
                        [class.border-zinc-800]="selectedMoral() !== moral.id"
                        [class.bg-zinc-950]="selectedMoral() !== moral.id"
                      >
                        <div class="font-bold text-xs text-zinc-200">{{ moral.label }}</div>
                        <p class="text-[10px] text-zinc-400 mt-1 leading-relaxed">{{ moral.desc }}</p>
                      </button>
                    }
                  </div>
                </div>
              </div>

              <!-- Right Column: Episode Premise & Settings -->
              <div class="space-y-5">
                <!-- Premise & Custom Idea -->
                <div class="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                  <label class="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold block">
                    Idea Específica / Premisa del Episodio
                  </label>
                  <p class="text-[11px] text-zinc-500">
                    Opcional: Describe un objeto clave, misterio o situación que quieras ver en la historia.
                  </p>
                  <textarea
                    [value]="customPremise()"
                    (input)="onCustomPremiseChange($event)"
                    rows="4"
                    placeholder="Ejemplo: Milo encuentra una llave dorada dentro de una bellota gigante y busca a quién pertenece junto a su amiga Tula..."
                    class="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-200 placeholder-zinc-600 focus:border-amber-500 focus:outline-none"
                  ></textarea>
                </div>

                <!-- Pace, Style and Scenes Count -->
                <div class="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4 text-xs">
                  <div>
                    <label class="font-semibold text-zinc-300 block mb-1.5">Número de Escenas del Storyboard</label>
                    <div class="flex items-center gap-2">
                      @for (n of [3, 4, 5, 6]; track n) {
                        <button
                          type="button"
                          (click)="selectedScenesCount.set(n)"
                          class="flex-1 py-1.5 rounded-lg border text-center font-mono font-semibold transition-colors"
                          [class.border-amber-500]="selectedScenesCount() === n"
                          [class.bg-amber-500/20]="selectedScenesCount() === n"
                          [class.text-amber-300]="selectedScenesCount() === n"
                          [class.border-zinc-800]="selectedScenesCount() !== n"
                          [class.bg-zinc-950]="selectedScenesCount() !== n"
                          [class.text-zinc-400]="selectedScenesCount() !== n"
                        >
                          {{ n }}
                        </button>
                      }
                    </div>
                  </div>

                  <div>
                    <label class="font-semibold text-zinc-300 block mb-1.5">Tono & Ritmo Audiovisual</label>
                    <select
                      [value]="selectedTone()"
                      (change)="onToneChange($event)"
                      class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                    >
                      <option value="Divertido, curioso y cálido">Divertido, curioso y cálido (Recomendado)</option>
                      <option value="Fascinante, dinámico y pedagógico">Fascinante, dinámico y pedagógico</option>
                      <option value="Tranquilizador, tierno y pausado">Tranquilizador, tierno y pausado (Para dormir)</option>
                      <option value="Festivo, rítmico y muy interactivo">Festivo, rítmico y muy interactivo</option>
                      <option value="Intrigante y lleno de pequeñas sorpresas">Intrigante y lleno de sorpresas</option>
                    </select>
                  </div>

                  <div>
                    <label class="font-semibold text-zinc-300 block mb-1.5">Estilo Visual 3D del Universo</label>
                    <select
                      [value]="selectedVisualStyle()"
                      (change)="onVisualStyleChange($event)"
                      class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                    >
                      <option value="3D Cartoon estilizado tipo Pixar/Illumination, colores vibrantes">3D Cartoon Pixar / Ilumination (Vibrante)</option>
                      <option value="Claymation / Plastilina 3D suave táctil artesanal">Claymation / Plastilina 3D Suave</option>
                      <option value="Chibi / Kawaii 3D estilizado proporciones 1:2">Chibi / Kawaii 3D Estilizado</option>
                      <option value="Cuento ilustrado 3D textura acuarela y volumen suave">Cuento Ilustrado 3D (Acuarela)</option>
                    </select>
                  </div>
                </div>

                <!-- Launch Button Card -->
                <div class="rounded-2xl border border-amber-500/30 bg-zinc-900/90 p-5 space-y-3">
                  <div class="flex items-center justify-between text-xs">
                    <span class="text-zinc-400">Modelo Seleccionado:</span>
                    <span class="font-mono text-amber-300 font-bold">Gemini 3.8 Flash</span>
                  </div>
                  <div class="flex items-center justify-between text-xs border-t border-zinc-800/80 pt-2">
                    <span class="text-zinc-400">Coste Estimado:</span>
                    <span class="font-mono text-zinc-200 font-bold">~0,015 €</span>
                  </div>

                  <button
                    type="button"
                    (click)="generateStoryWithGemini()"
                    [disabled]="geminiStudio.isGeneratingStory()"
                    class="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors shadow-md disabled:opacity-50"
                  >
                    @if (geminiStudio.isGeneratingStory()) {
                      <span class="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950 border-t-transparent"></span>
                      <span>Generando con Gemini AI...</span>
                    } @else {
                      <mat-icon class="!text-base !w-4 !h-4">auto_awesome</mat-icon>
                      <span>Generar Guion Estructurado</span>
                    }
                  </button>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- TAB 1: Overview & Pedagogical Core -->
        @if (activeTab() === 'overview') {
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2 space-y-4">
              <!-- Logline -->
              <div class="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                <label class="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1">
                  Logline / Sinopsis Breve
                </label>
                <textarea
                  [value]="proj.logline"
                  (input)="onLoglineChange($event)"
                  rows="3"
                  class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                ></textarea>
              </div>

              <!-- Moral & Educational Objective -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <label class="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1">
                    Objetivo Educativo
                  </label>
                  <input
                    type="text"
                    [value]="proj.educationalObjective"
                    (input)="onObjectiveChange($event)"
                    class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div class="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <label class="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1">
                    Enseñanza Moral / Conclusión
                  </label>
                  <input
                    type="text"
                    [value]="proj.moral"
                    (input)="onMoralChange($event)"
                    class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <!-- Ending & Resolution -->
              <div class="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                <label class="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1">
                  Resolución / Desenlace Positivo
                </label>
                <textarea
                  [value]="proj.ending"
                  (input)="onEndingChange($event)"
                  rows="2"
                  class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                ></textarea>
              </div>
            </div>

            <!-- Right Column: Story Metadata Box -->
            <div class="space-y-4">
              <div class="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
                <h3 class="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Especificaciones Técnicas
                </h3>
                <div class="flex items-center justify-between text-xs border-b border-zinc-800 pb-2">
                  <span class="text-zinc-500">Edad objetivo:</span>
                  <span class="font-mono text-zinc-200 font-semibold">{{ proj.targetAge }} años</span>
                </div>
                <div class="flex items-center justify-between text-xs border-b border-zinc-800 pb-2">
                  <span class="text-zinc-500">Idioma:</span>
                  <span class="font-mono text-zinc-200">{{ proj.language }}</span>
                </div>
                <div class="flex items-center justify-between text-xs border-b border-zinc-800 pb-2">
                  <span class="text-zinc-500">Escenas totales:</span>
                  <span class="font-mono text-zinc-200 font-semibold">{{ proj.scenes.length }}</span>
                </div>
                <div class="flex items-center justify-between text-xs border-b border-zinc-800 pb-2">
                  <span class="text-zinc-500">Duración estimada:</span>
                  <span class="font-mono text-zinc-200 font-semibold">{{ totalDurationSeconds }} seg</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="text-zinc-500">Tokens consumidos:</span>
                  <span class="font-mono text-amber-300 font-semibold">{{ proj.costMetrics.totalTokensUsed }}</span>
                </div>
              </div>

              <!-- Safety Guarantee Box -->
              <div class="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-2">
                <div class="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                  <mat-icon class="!text-base !w-4 !h-4">verified_user</mat-icon>
                  <span>Garantía Infantil KidsToon</span>
                </div>
                <p class="text-[11px] text-zinc-400 leading-relaxed">
                  Narrativa optimizada para YouTube Kids con verificación pedagógica automática y estricta conformidad COPPA.
                </p>
              </div>
            </div>
          </div>
        }

        <!-- TAB 2: Scenes Structure -->
        @if (activeTab() === 'scenes') {
          <div class="space-y-4">
            @for (scene of proj.scenes; track scene.id; let idx = $index) {
              <div class="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
                <div class="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <div class="flex items-center gap-2.5">
                    <span class="rounded bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                      {{ scene.scene_id }}
                    </span>
                    <h3 class="text-sm font-bold text-zinc-100">{{ scene.location }}</h3>
                    <span class="text-xs text-zinc-500 font-mono">({{ scene.time }})</span>
                  </div>

                  <div class="flex items-center gap-3">
                    <div class="flex items-center gap-1.5 text-xs text-zinc-400 font-mono">
                      <mat-icon class="!text-sm !w-4 !h-4 text-zinc-500">timer</mat-icon>
                      <input
                        type="number"
                        [value]="scene.duration"
                        (change)="updateSceneDuration(scene.id, $event)"
                        class="w-14 rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-center text-xs text-zinc-200"
                      />
                      <span>seg</span>
                    </div>
                  </div>
                </div>

                <!-- Scene Content Grid -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <!-- Action & Visual Description -->
                  <div class="space-y-2">
                    <label class="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                      Acción / Movimiento Visual
                    </label>
                    <textarea
                      [value]="scene.action"
                      (input)="updateSceneAction(scene.id, $event)"
                      rows="3"
                      class="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-zinc-200 focus:border-amber-500 focus:outline-none"
                    ></textarea>

                    <label class="block font-mono text-[10px] uppercase tracking-wider text-zinc-400 pt-1">
                      Cámara & Encuadre
                    </label>
                    <input
                      type="text"
                      [value]="scene.camera"
                      (input)="updateSceneCamera(scene.id, $event)"
                      class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-200 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <!-- Audio: Dialogue & Sound -->
                  <div class="space-y-2">
                    <label class="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                      Diálogo de Personajes
                    </label>
                    <textarea
                      [value]="scene.dialogue"
                      (input)="updateSceneDialogue(scene.id, $event)"
                      rows="3"
                      class="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-zinc-200 focus:border-amber-500 focus:outline-none"
                    ></textarea>

                    <label class="block font-mono text-[10px] uppercase tracking-wider text-zinc-400 pt-1">
                      Voz en Off / Narración
                    </label>
                    <input
                      type="text"
                      [value]="scene.narration"
                      (input)="updateSceneNarration(scene.id, $event)"
                      class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-200 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <!-- Technical Audio & Visual Prompt Footer -->
                <div class="border-t border-zinc-800/80 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-zinc-400">
                  <div class="flex items-center gap-2">
                    <mat-icon class="!text-sm !w-4 !h-4 text-amber-400">music_note</mat-icon>
                    <span class="italic text-zinc-300">{{ scene.music }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <mat-icon class="!text-sm !w-4 !h-4 text-blue-400">graphic_eq</mat-icon>
                    <span class="text-zinc-400">{{ scene.sound_effects }}</span>
                  </div>
                </div>
              </div>
            }
          </div>
        }

        <!-- TAB 3: Canonical JSON Scheme -->
        @if (activeTab() === 'json') {
          <div class="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-3">
            <div class="flex items-center justify-between border-b border-zinc-800 pb-3">
              <span class="font-mono text-xs text-zinc-400">Esquema Canónico Exportable</span>
              <button
                type="button"
                (click)="copyJson()"
                class="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs text-zinc-300 hover:bg-zinc-800 flex items-center gap-1.5"
              >
                <mat-icon class="!text-xs !w-3.5 !h-3.5">content_copy</mat-icon>
                <span>Copiar JSON</span>
              </button>
            </div>
            <pre class="overflow-x-auto text-[11px] font-mono text-amber-200/90 leading-relaxed max-h-[600px]">{{ projectJson }}</pre>
          </div>
        }
      }
    </div>
  `
})
export class StoryView {
  studio = inject(Studio);
  geminiStudio = inject(GeminiStudio);

  activeTab = signal<'genre-studio' | 'overview' | 'scenes' | 'json'>('genre-studio');
  successBanner = signal<string | null>(null);

  // Genre Studio Reactive Controls
  selectedGenre = signal<KidsGenreType>('forest-adventure');
  selectedAge = signal<KidsTargetAge>('4-6');
  selectedStructure = signal<NarrativeStructureType>('classic-3-acts');
  selectedMoral = signal<KidsMoralValue>('empathy-sharing');
  selectedTone = signal<string>('Divertido, curioso y cálido');
  selectedScenesCount = signal<number>(4);
  customPremise = signal<string>('');
  selectedVisualStyle = signal<string>('3D Cartoon estilizado tipo Pixar/Illumination, colores vibrantes');

  selectGenre(genreId: KidsGenreType): void {
    this.selectedGenre.set(genreId);
    const found = this.geminiStudio.kidsGenres.find(g => g.id === genreId);
    if (found) {
      this.selectedAge.set(found.recommendedAge);
      this.selectedTone.set(found.defaultTone);
    }
  }

  onCustomPremiseChange(e: Event): void {
    this.customPremise.set((e.target as HTMLTextAreaElement).value);
  }

  onToneChange(e: Event): void {
    this.selectedTone.set((e.target as HTMLSelectElement).value);
  }

  onVisualStyleChange(e: Event): void {
    this.selectedVisualStyle.set((e.target as HTMLSelectElement).value);
  }

  async generateStoryWithGemini(): Promise<void> {
    const success = await this.geminiStudio.generateKidsStructuredStory({
      genre: this.selectedGenre(),
      targetAge: this.selectedAge(),
      narrativeStructure: this.selectedStructure(),
      moralValue: this.selectedMoral(),
      tone: this.selectedTone(),
      numberOfScenes: this.selectedScenesCount(),
      language: 'Spanish',
      episodeIdea: this.customPremise() || undefined,
      visualStyle: this.selectedVisualStyle()
    });

    if (success) {
      this.successBanner.set(
        `¡Guion generado exitosamente con Gemini 3.8 Flash! Título: "${this.geminiStudio.lastGeneratedStoryTitle()}"`
      );
      this.activeTab.set('scenes');
    }
  }

  onLoglineChange(e: Event): void {
    const val = (e.target as HTMLTextAreaElement).value;
    const p = this.studio.activeProject();
    if (p) this.studio.updateProject({ ...p, logline: val });
  }

  onObjectiveChange(e: Event): void {
    const val = (e.target as HTMLInputElement).value;
    const p = this.studio.activeProject();
    if (p) this.studio.updateProject({ ...p, educationalObjective: val });
  }

  onMoralChange(e: Event): void {
    const val = (e.target as HTMLInputElement).value;
    const p = this.studio.activeProject();
    if (p) this.studio.updateProject({ ...p, moral: val });
  }

  onEndingChange(e: Event): void {
    const val = (e.target as HTMLTextAreaElement).value;
    const p = this.studio.activeProject();
    if (p) this.studio.updateProject({ ...p, ending: val });
  }

  updateSceneDuration(sceneId: string, e: Event): void {
    const val = Number((e.target as HTMLInputElement).value) || 10;
    const p = this.studio.activeProject();
    if (p) {
      const scenes = p.scenes.map(s => s.id === sceneId ? { ...s, duration: val } : s);
      this.studio.updateProject({ ...p, scenes });
    }
  }

  updateSceneAction(sceneId: string, e: Event): void {
    const val = (e.target as HTMLTextAreaElement).value;
    const p = this.studio.activeProject();
    if (p) {
      const scenes = p.scenes.map(s => s.id === sceneId ? { ...s, action: val } : s);
      this.studio.updateProject({ ...p, scenes });
    }
  }

  updateSceneCamera(sceneId: string, e: Event): void {
    const val = (e.target as HTMLInputElement).value;
    const p = this.studio.activeProject();
    if (p) {
      const scenes = p.scenes.map(s => s.id === sceneId ? { ...s, camera: val } : s);
      this.studio.updateProject({ ...p, scenes });
    }
  }

  updateSceneDialogue(sceneId: string, e: Event): void {
    const val = (e.target as HTMLTextAreaElement).value;
    const p = this.studio.activeProject();
    if (p) {
      const scenes = p.scenes.map(s => s.id === sceneId ? { ...s, dialogue: val } : s);
      this.studio.updateProject({ ...p, scenes });
    }
  }

  updateSceneNarration(sceneId: string, e: Event): void {
    const val = (e.target as HTMLInputElement).value;
    const p = this.studio.activeProject();
    if (p) {
      const scenes = p.scenes.map(s => s.id === sceneId ? { ...s, narration: val } : s);
      this.studio.updateProject({ ...p, scenes });
    }
  }

  saveStoryChanges(): void {
    const p = this.studio.activeProject();
    if (p) {
      this.studio.updateProject(p);
      this.studio.advancePipelineStage('characters');
      this.studio.activeSection.set('characters');
    }
  }

  get totalDurationSeconds(): number {
    const p = this.studio.activeProject();
    if (!p) return 0;
    return p.scenes.reduce((acc, s) => acc + s.duration, 0);
  }

  get projectJson(): string {
    const p = this.studio.activeProject();
    if (!p) return '{}';
    return JSON.stringify(
      {
        title: p.title,
        logline: p.logline,
        targetAge: p.targetAge,
        educationalObjective: p.educationalObjective,
        moral: p.moral,
        ending: p.ending,
        scenes: p.scenes
      },
      null,
      2
    );
  }

  copyJson(): void {
    navigator.clipboard.writeText(this.projectJson);
  }
}
