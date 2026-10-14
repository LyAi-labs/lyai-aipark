import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Studio } from '../services/studio';

@Component({
  selector: 'app-export-modal',
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div class="relative w-full max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl overflow-hidden my-6">
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-zinc-800 bg-zinc-950/70 px-6 py-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="rounded bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                EXPORT CENTER
              </span>
              <span class="text-xs text-zinc-500">Descarga de Código Fuente & Datos de Producción</span>
            </div>
            <h2 class="mt-1 text-base font-bold text-zinc-100">
              Exportar KidsToon Studio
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
        <div class="p-6 space-y-5">
          <!-- Option 1: Full Source Code Archive (.tar.gz) -->
          <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-start gap-3.5">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <mat-icon>inventory_2</mat-icon>
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-sm font-bold text-zinc-100">Código Fuente Completo (.tar.gz)</h3>
                  <span class="rounded bg-zinc-800 px-1.5 py-0.2 font-mono text-[10px] text-zinc-400">142 KB</span>
                </div>
                <p class="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  Todo el repositorio: Frontend Angular 21, Backend Express con Gemini AI, modelos, pipeline de vídeo y configuración completa.
                </p>
              </div>
            </div>

            <button
              type="button"
              (click)="studio.downloadSourceCodeArchive()"
              class="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors shadow-sm shrink-0"
            >
              <mat-icon class="!text-sm !w-4 !h-4">download</mat-icon>
              <span>Descargar .tar.gz</span>
            </button>
          </div>

          <!-- Option 2: Production Database / Episodes Backup (.json) -->
          <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-start gap-3.5">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <mat-icon>data_object</mat-icon>
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-sm font-bold text-zinc-100">Copia de Seguridad de Producción (.json)</h3>
                  <span class="rounded bg-zinc-800 px-1.5 py-0.2 font-mono text-[10px] text-zinc-400">JSON Canónico</span>
                </div>
                <p class="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  Guiones estructurados, fichas maestras de personajes, escenas de storyboard, metadatos YouTube Kids y configuraciones editoriales.
                </p>
              </div>
            </div>

            <button
              type="button"
              (click)="studio.exportAllDataAsJson()"
              class="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 transition-colors shrink-0"
            >
              <mat-icon class="!text-sm !w-4 !h-4 text-blue-400">download</mat-icon>
              <span>Exportar JSON</span>
            </button>
          </div>

          <!-- Option 3: Subtitles for Current Episode -->
          @if (studio.activeProject(); as proj) {
            <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <mat-icon class="!text-base !w-4 !h-4 text-emerald-400">subtitles</mat-icon>
                  <h3 class="text-xs font-bold text-zinc-200">
                    Subtítulos del Episodio Activo: <span class="text-zinc-400 font-normal">"{{ proj.title }}"</span>
                  </h3>
                </div>
                <span class="text-[10px] font-mono text-zinc-500">{{ proj.scenes.length }} escenas</span>
              </div>

              <div class="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  (click)="studio.exportCurrentEpisodeSubtitles('vtt')"
                  class="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  <mat-icon class="!text-xs !w-3.5 !h-3.5 text-amber-400">download</mat-icon>
                  <span>Descargar WebVTT (.vtt)</span>
                </button>
                <button
                  type="button"
                  (click)="studio.exportCurrentEpisodeSubtitles('srt')"
                  class="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  <mat-icon class="!text-xs !w-3.5 !h-3.5 text-amber-400">download</mat-icon>
                  <span>Descargar SubRip (.srt)</span>
                </button>
              </div>
            </div>
          }

          <!-- Local Setup Quick Guide -->
          <div class="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 space-y-2">
            <span class="text-[10px] font-mono uppercase text-zinc-400 font-semibold block">
              Cómo ejecutar el proyecto descargado en tu equipo local:
            </span>
            <div class="rounded-lg bg-zinc-900 p-2.5 font-mono text-[11px] text-zinc-300 space-y-1">
              <div class="text-zinc-500"># 1. Descomprimir el archivo descargado</div>
              <div class="text-amber-300">tar -xzvf kidstoon-studio-project.tar.gz</div>
              <div class="text-zinc-500 pt-1"># 2. Instalar dependencias</div>
              <div class="text-amber-300">npm install</div>
              <div class="text-zinc-500 pt-1"># 3. Iniciar el servidor de desarrollo</div>
              <div class="text-amber-300">npm run dev</div>
              <div class="text-zinc-500 pt-1"># O compilar e iniciar para producción</div>
              <div class="text-amber-300">npm run build && npm start</div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="border-t border-zinc-800 bg-zinc-950/60 px-6 py-3.5 flex justify-end">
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
  `
})
export class ExportModal {
  studio = inject(Studio);

  @Output() close = new EventEmitter<void>();
}
