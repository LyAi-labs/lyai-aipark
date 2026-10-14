import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Studio } from '../services/studio';
import { GeminiStudio } from '../services/gemini-studio';

@Component({
  selector: 'app-pipeline-modal',
  imports: [CommonModule, FormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div class="relative w-full max-w-3xl rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl overflow-hidden my-6">
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-zinc-800 bg-zinc-950/80 px-6 py-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400 border border-emerald-500/20">
                PHASE 12 · AUTONOMOUS LOOP
              </span>
              <span class="text-xs text-zinc-500">Pipeline de Producción 1-Click con Guardarraíles COPPA</span>
            </div>
            <h2 class="mt-1 text-base font-bold text-zinc-100 flex items-center gap-2">
              <mat-icon class="text-amber-400 !text-xl !w-5 !h-5">rocket_launch</mat-icon>
              <span>Autopilot: De Idea a YouTube en un Clic</span>
            </h2>
          </div>

          <button
            type="button"
            (click)="close.emit()"
            class="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
          >
            <mat-icon class="!text-lg !w-5 !h-5">close</mat-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="p-6 space-y-6">
          <!-- Step A: Form if not yet running or completed -->
          @if (!studio.activePipeline() || studio.activePipeline()?.status === 'IDLE') {
            <div class="space-y-4">
              <div class="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs text-amber-200 leading-relaxed">
                El orquestador enlazará secuencialmente: <strong>Guion (Gemini 3.8 Flash)</strong> ──► <strong>Voces (Google Cloud TTS)</strong> ──► <strong>Storyboard 16:9</strong> ──► <strong>Renderizado FFmpeg</strong> ──► <strong>Auditoría QC (Drift & COPPA)</strong> ──► <strong>Publicación Privada en YouTube</strong>.
              </div>

              <!-- Idea Input -->
              <div class="space-y-1.5">
                <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                  1. Premisa o Idea del Episodio:
                </label>
                <textarea
                  [ngModel]="idea()"
                  (ngModelChange)="idea.set($event)"
                  rows="3"
                  placeholder="Ej: Milo el zorro y su amiga la ardilla construyen un refugio para proteger a los pajaritos de una tormenta otoñal..."
                  class="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
                ></textarea>
              </div>

              <!-- Genre & Age -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                    2. Género Narrativo Infantil:
                  </label>
                  <select
                    [ngModel]="selectedGenre()"
                    (ngModelChange)="selectedGenre.set($event)"
                    class="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                  >
                    @for (g of geminiStudio.kidsGenres; track g.id) {
                      <option [value]="g.id">{{ g.label }} ({{ g.recommendedAge }} años)</option>
                    }
                  </select>
                </div>

                <div class="space-y-1.5">
                  <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                    3. Rango de Edad:
                  </label>
                  <select
                    [ngModel]="targetAge()"
                    (ngModelChange)="targetAge.set($event)"
                    class="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                  >
                    <option value="2-3">2-3 años (Preescolar inicial)</option>
                    <option value="4-6">4-6 años (Preescolar aventurero)</option>
                    <option value="6-8">6-8 años (Pequeños exploradores)</option>
                  </select>
                </div>
              </div>

              <!-- Moral Lesson & Scenes -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="space-y-1.5">
                  <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                    4. Valor Moral / Pedagógico:
                  </label>
                  <input
                    type="text"
                    [ngModel]="moralLesson()"
                    (ngModelChange)="moralLesson.set($event)"
                    placeholder="Empatía, generosidad y cooperación"
                    class="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div class="space-y-1.5">
                  <label class="block text-xs font-mono uppercase text-zinc-400 font-semibold">
                    5. Número de Escenas:
                  </label>
                  <select
                    [ngModel]="sceneCount()"
                    (ngModelChange)="sceneCount.set($event)"
                    class="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-200 focus:border-amber-500 focus:outline-none"
                  >
                    <option [value]="2">2 Escenas (~25-30s demostración ágil)</option>
                    <option [value]="3">3 Escenas (~45s episodio estándar)</option>
                    <option [value]="4">4 Escenas (~60s episodio completo)</option>
                  </select>
                </div>
              </div>

              <!-- Safety Checkbox -->
              <div class="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <mat-icon class="text-emerald-400 !text-lg !w-5 !h-5">verified_user</mat-icon>
                  <div>
                    <span class="text-xs font-semibold text-zinc-200 block">Guardarraíles COPPA & Emisión Privada</span>
                    <span class="text-[11px] text-zinc-500">Publicación segura con selfDeclaredMadeForKids=true y visibilidad PRIVATE por defecto.</span>
                  </div>
                </div>

                <label class="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" [checked]="autoPublish()" (change)="autoPublish.set(!autoPublish())" class="sr-only peer" />
                  <div class="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>

              <!-- Launch Action -->
              <div class="pt-2">
                <button
                  type="button"
                  (click)="launchPipeline()"
                  [disabled]="!idea().trim()"
                  class="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 py-3 text-xs font-bold text-zinc-950 hover:from-amber-400 hover:to-amber-300 transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <mat-icon class="!text-lg !w-5 !h-5">bolt</mat-icon>
                  <span>Iniciar Loop Autónomo 1-Click</span>
                </button>
              </div>
            </div>
          } @else {
            <!-- Step B: Live Execution Progress Monitor -->
            @if (studio.activePipeline(); as pipe) {
              <div class="space-y-6">
                <!-- Progress Header -->
                <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
                  <div class="flex items-center justify-between">
                    <div>
                      <span class="text-xs font-bold text-zinc-100 block">{{ pipe.message }}</span>
                      <span class="text-[10px] font-mono text-zinc-500">ID: {{ pipe.pipelineId }} · Paso {{ pipe.currentStepIndex }}/7</span>
                    </div>

                    <div class="flex items-center gap-2">
                      <span class="font-mono text-xs font-bold text-amber-400">{{ pipe.progressPct }}%</span>
                      @if (pipe.status === 'RUNNING') {
                        <span class="h-3 w-3 animate-spin rounded-full border-2 border-amber-400 border-t-transparent"></span>
                      }
                    </div>
                  </div>

                  <!-- Progress Bar -->
                  <div class="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      class="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300 rounded-full"
                      [style.width.%]="pipe.progressPct"
                    ></div>
                  </div>
                </div>

                <!-- 7 Pipeline Atomic Steps Stepper -->
                <div class="space-y-2">
                  <h3 class="text-xs font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                    Etapas del Pipeline E2E:
                  </h3>

                  <div class="grid grid-cols-1 gap-2">
                    @for (st of pipe.steps; track st.stepIndex) {
                      <div
                        class="rounded-xl border p-3 flex items-center justify-between gap-3 text-xs transition-colors"
                        [class.border-emerald-500/40]="st.status === 'COMPLETED'"
                        [class.bg-emerald-500/5]="st.status === 'COMPLETED'"
                        [class.border-amber-500/40]="st.status === 'RUNNING'"
                        [class.bg-amber-500/5]="st.status === 'RUNNING'"
                        [class.border-red-500/40]="st.status === 'FAILED'"
                        [class.bg-red-500/5]="st.status === 'FAILED'"
                        [class.border-zinc-800]="st.status === 'PENDING'"
                        [class.bg-zinc-950/60]="st.status === 'PENDING'"
                      >
                        <div class="flex items-center gap-3">
                          @if (st.status === 'COMPLETED') {
                            <div class="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                              <mat-icon class="!text-sm !w-4 !h-4">check</mat-icon>
                            </div>
                          } @else if (st.status === 'RUNNING') {
                            <div class="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
                              <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-400 border-t-transparent"></span>
                            </div>
                          } @else if (st.status === 'FAILED') {
                            <div class="flex h-6 w-6 items-center justify-center rounded-full bg-red-500/20 text-red-400">
                              <mat-icon class="!text-sm !w-4 !h-4">error</mat-icon>
                            </div>
                          } @else {
                            <div class="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-zinc-500 font-mono text-[10px]">
                              {{ st.stepIndex }}
                            </div>
                          }

                          <div>
                            <span class="font-semibold text-zinc-200 block">{{ st.label }}</span>
                            @if (st.error) {
                              <span class="text-[11px] text-red-400 block">{{ st.error }}</span>
                            } @else if (st.durationMs) {
                              <span class="text-[10px] font-mono text-zinc-500">Duración: {{ (st.durationMs / 1000) | number:'1.1-1' }}s</span>
                            }
                          </div>
                        </div>

                        <div>
                          @if (st.status === 'COMPLETED') {
                            <span class="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] text-emerald-300">OK</span>
                          } @else if (st.status === 'RUNNING') {
                            <span class="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] text-amber-300">EN CURSO</span>
                          } @else {
                            <span class="rounded bg-zinc-800 px-2 py-0.5 font-mono text-[10px] text-zinc-500">PENDIENTE</span>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </div>

                <!-- Telemetry & Cost Summary -->
                <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <span class="text-[10px] font-mono text-zinc-500 uppercase block">Tokens IA</span>
                    <span class="font-mono font-bold text-zinc-200">{{ pipe.metrics.totalTokens || 0 }}</span>
                  </div>
                  <div>
                    <span class="text-[10px] font-mono text-zinc-500 uppercase block">Coste Acumulado</span>
                    <span class="font-mono font-bold text-emerald-400">{{ (pipe.metrics.totalCostEur || 0) | number:'1.4-4' }} €</span>
                  </div>
                  <div>
                    <span class="text-[10px] font-mono text-zinc-500 uppercase block">Tiempo Total</span>
                    <span class="font-mono font-bold text-zinc-200">{{ ((pipe.metrics.totalDurationMs || 0) / 1000) | number:'1.1-1' }}s</span>
                  </div>
                </div>

                <!-- Finished Artifacts Preview -->
                @if (pipe.status === 'COMPLETED') {
                  <div class="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-4">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2">
                        <mat-icon class="text-emerald-400 !text-xl !w-5 !h-5">check_circle</mat-icon>
                        <h3 class="text-sm font-bold text-zinc-100">¡Episodio Producido y Listo para Emisión!</h3>
                      </div>
                      <span class="rounded bg-emerald-500 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-950">100% LISTO</span>
                    </div>

                    <!-- Video Preview -->
                    @if (pipe.artifacts.video?.videoPublicUrl; as videoUrl) {
                      <div class="rounded-xl overflow-hidden border border-zinc-800 bg-black aspect-video max-h-56 mx-auto">
                        <video [src]="videoUrl" controls class="w-full h-full object-contain"></video>
                      </div>
                    }

                    <!-- Publication links -->
                    <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
                      @if (pipe.artifacts.publication?.videoUrl; as ytUrl) {
                        <a
                          [href]="ytUrl"
                          target="_blank"
                          class="flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-500 transition-colors shadow-sm"
                        >
                          <mat-icon class="!text-sm !w-4 !h-4">smart_display</mat-icon>
                          <span>Ver en YouTube (Privado)</span>
                        </a>
                      }

                      <button
                        type="button"
                        (click)="resetAndClose()"
                        class="rounded-lg bg-zinc-100 px-4 py-1.5 text-xs font-bold text-zinc-950 hover:bg-zinc-200 transition-colors"
                      >
                        Finalizar y Volver al Estudio
                      </button>
                    </div>
                  </div>
                }

                <!-- QC Blocked Notice -->
                @if (pipe.status === 'BLOCKED_QC') {
                  <div class="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 space-y-2 text-xs text-red-300">
                    <div class="flex items-center gap-2 font-bold text-red-200">
                      <mat-icon class="!text-base !w-4 !h-4">shield</mat-icon>
                      <span>Guardarraíl Activado: Publicación Bloqueada por Control de Calidad</span>
                    </div>
                    <p>{{ pipe.error }}</p>
                  </div>
                }
              </div>
            }
          }
        </div>

        <!-- Footer -->
        <div class="border-t border-zinc-800 bg-zinc-950/70 px-6 py-3.5 flex items-center justify-between">
          @if (studio.activePipeline()?.status === 'RUNNING') {
            <button
              type="button"
              (click)="cancelOngoingPipeline()"
              class="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 transition-colors"
            >
              Cancelar Ejecución
            </button>
          } @else {
            <span class="text-[11px] text-zinc-500 font-mono">LyAi KidsToon Autonomous Studio · Phase 12</span>
          }

          <button
            type="button"
            (click)="close.emit()"
            class="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  `,
})
export class PipelineModal {
  studio = inject(Studio);
  geminiStudio = inject(GeminiStudio);

  @Output() close = new EventEmitter<void>();

  idea = signal<string>('Milo el zorro y sus amigos construyen un refugio para ardillas antes de la lluvia en el bosque');
  selectedGenre = signal<string>('forest-adventure');
  targetAge = signal<'2-3' | '3-5' | '4-6' | '6-8' | '8-10'>('4-6');
  moralLesson = signal<string>('Empatía, compañerismo y cuidado de los animales');
  sceneCount = signal<number>(2);
  autoPublish = signal<boolean>(true);

  async launchPipeline(): Promise<void> {
    await this.studio.startPipeline({
      idea: this.idea(),
      genre: this.selectedGenre(),
      targetAge: this.targetAge(),
      moralLesson: this.moralLesson(),
      sceneCount: Number(this.sceneCount()),
      autoPublishYouTube: this.autoPublish(),
      privacyStatus: 'private',
    });
  }

  async cancelOngoingPipeline(): Promise<void> {
    const p = this.studio.activePipeline();
    if (p?.pipelineId) {
      await this.studio.cancelPipeline(p.pipelineId);
    }
  }

  resetAndClose(): void {
    this.studio.activePipeline.set(null);
    this.close.emit();
  }
}
