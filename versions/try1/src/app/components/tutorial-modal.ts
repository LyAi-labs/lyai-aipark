import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Studio } from '../services/studio';

interface ButtonGuideItem {
  id: string;
  name: string;
  icon: string;
  category: 'topbar' | 'sidebar' | 'dashboard' | 'editor' | 'storyboard' | 'voice';
  badge: 'Acción' | 'Navegación' | 'IA Gemini' | 'Configuración' | 'Reproducción';
  badgeColor: string;
  description: string;
  whenToUse: string;
  actionTip?: string;
  targetSection?: string;
}

@Component({
  selector: 'app-tutorial-modal',
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div class="relative w-full max-w-4xl rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl overflow-hidden my-6 flex flex-col max-h-[90vh]">
        
        <!-- Modal Header -->
        <div class="flex items-center justify-between border-b border-zinc-800 bg-zinc-950/80 px-6 py-4 shrink-0">
          <div class="flex items-center gap-3">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <mat-icon>school</mat-icon>
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="rounded bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  TUTORIAL INTERACTIVO & GUÍA
                </span>
                <span class="text-xs text-zinc-500">Manual de funciones de KidsToon Studio</span>
              </div>
              <h2 class="mt-0.5 text-lg font-bold text-zinc-100">
                ¿Para qué sirve cada botón de la plataforma?
              </h2>
            </div>
          </div>
          
          <button
            type="button"
            (click)="close.emit()"
            class="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
            title="Cerrar Tutorial"
          >
            <mat-icon class="!text-lg !w-5 !h-5">close</mat-icon>
          </button>
        </div>

        <!-- Filter Tabs by App Area -->
        <div class="flex items-center gap-1.5 border-b border-zinc-800 bg-zinc-950/50 px-6 py-2.5 overflow-x-auto shrink-0 text-xs">
          @for (tab of tabs; track tab.id) {
            <button
              type="button"
              (click)="activeTab.set(tab.id)"
              class="rounded-lg px-3 py-1.5 font-medium transition-all flex items-center gap-1.5 whitespace-nowrap"
              [class.bg-amber-500]="activeTab() === tab.id"
              [class.text-zinc-950]="activeTab() === tab.id"
              [class.font-bold]="activeTab() === tab.id"
              [class.bg-zinc-800]="activeTab() !== tab.id"
              [class.text-zinc-300]="activeTab() !== tab.id"
              [class.hover:bg-zinc-700]="activeTab() !== tab.id"
            >
              <mat-icon class="!text-sm !w-4 !h-4">{{ tab.icon }}</mat-icon>
              <span>{{ tab.label }}</span>
            </button>
          }
        </div>

        <!-- Scrollable Button Directory -->
        <div class="p-6 overflow-y-auto space-y-4 flex-1">
          <div class="text-xs text-zinc-400 mb-2 flex items-center justify-between">
            <span>Mostrando controles de: <strong class="text-amber-300">{{ getActiveTabLabel() }}</strong></span>
            <span class="font-mono text-zinc-500">{{ filteredItems().length }} botones documentados</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @for (btn of filteredItems(); track btn.id) {
              <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-4 flex flex-col justify-between hover:border-zinc-700 transition-colors space-y-3">
                <!-- Button Header -->
                <div>
                  <div class="flex items-start justify-between gap-2 mb-1.5">
                    <div class="flex items-center gap-2.5">
                      <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-amber-300 border border-zinc-700 shrink-0">
                        <mat-icon class="!text-base !w-4 !h-4">{{ btn.icon }}</mat-icon>
                      </div>
                      <h3 class="text-sm font-bold text-zinc-100 leading-tight">{{ btn.name }}</h3>
                    </div>
                    <span 
                      class="rounded px-2 py-0.5 text-[10px] font-mono font-semibold shrink-0"
                      [ngClass]="btn.badgeColor"
                    >
                      {{ btn.badge }}
                    </span>
                  </div>

                  <!-- Description -->
                  <p class="text-xs text-zinc-300 leading-relaxed mt-2">
                    {{ btn.description }}
                  </p>
                </div>

                <!-- When to Use & Tip -->
                <div class="pt-2 border-t border-zinc-850 space-y-2 text-[11px]">
                  <div class="text-zinc-400">
                    <span class="text-zinc-500 font-mono font-semibold uppercase">¿Cuándo usarlo?:</span> 
                    <span class="text-zinc-300 ml-1">{{ btn.whenToUse }}</span>
                  </div>

                  @if (btn.actionTip) {
                    <div class="rounded-lg bg-zinc-900/80 p-2 text-amber-200/90 font-mono text-[10.5px] border border-amber-500/10 flex items-start gap-1.5">
                      <mat-icon class="!text-xs !w-3.5 !h-3.5 text-amber-400 shrink-0 mt-0.5">tips_and_updates</mat-icon>
                      <span>{{ btn.actionTip }}</span>
                    </div>
                  }

                  @if (btn.targetSection) {
                    <div class="pt-1 flex justify-end">
                      <button
                        type="button"
                        (click)="navigateTo(btn.targetSection)"
                        class="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 hover:underline"
                      >
                        <span>Ir a esta sección</span>
                        <mat-icon class="!text-xs !w-3 !h-3">arrow_forward</mat-icon>
                      </button>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-between border-t border-zinc-800 bg-zinc-950 px-6 py-3 shrink-0 text-xs">
          <span class="text-zinc-400">
            Consejo: Puedes alternar entre <strong>Modo 1-Click Autopilot</strong> y <strong>Modo Taller Manual</strong> en cualquier momento.
          </span>
          <button
            type="button"
            (click)="close.emit()"
            class="rounded-xl bg-zinc-100 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-zinc-200 transition-colors shadow-sm"
          >
            Entendido, volver a la app
          </button>
        </div>

      </div>
    </div>
  `
})
export class TutorialModal {
  @Output() close = new EventEmitter<void>();
  studio = inject(Studio);

  activeTab = signal<string>('all');

  tabs = [
    { id: 'all', label: 'Todos los Botones', icon: 'apps' },
    { id: 'topbar', label: 'Barra Superior', icon: 'view_headline' },
    { id: 'sidebar', label: 'Menú Lateral', icon: 'menu' },
    { id: 'dashboard', label: 'Dashboard & Pipeline', icon: 'dashboard' },
    { id: 'editor', label: 'Editor de Vídeo', icon: 'movie' },
    { id: 'storyboard', label: 'Storyboard & Voces', icon: 'auto_stories' }
  ];

  buttonsList: ButtonGuideItem[] = [
    // Topbar
    {
      id: 'tb_autopilot',
      name: '1-Click Autopilot (Cohete)',
      icon: 'rocket_launch',
      category: 'topbar',
      badge: 'IA Gemini',
      badgeColor: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20',
      description: 'Lanza el pipeline 100% autónomo. Le introduces una idea moral y el sistema escribe el guion, diseña los personajes, genera las ilustraciones 3D, sintetiza la voz con Gemini TTS, monta el vídeo con transiciones y genera los metadatos de YouTube.',
      whenToUse: 'Cuando quieras crear un capítulo nuevo completo sin tener que ir paso a paso manualmente.',
      actionTip: 'El modal te mostrará una barra de progreso en vivo de cada una de las 10 etapas en tiempo real.'
    },
    {
      id: 'tb_project_select',
      name: 'Selector de Proyecto Activo',
      icon: 'movie',
      category: 'topbar',
      badge: 'Navegación',
      badgeColor: 'bg-zinc-800 text-zinc-300 border border-zinc-700',
      description: 'Menú desplegable que te permite conmutar entre los diferentes episodios o libros de la serie (ej. Manual de Buenas Costumbres: En la Escuela). Al cambiar de proyecto, toda la app actualiza sus datos automáticamente.',
      whenToUse: 'Para revisar o editar otro capítulo guardado en la plataforma.',
      actionTip: 'Puedes crear nuevos episodios usando el botón "+ Nuevo Proyecto".'
    },
    {
      id: 'tb_demo_toggle',
      name: 'DEMO DATA / LIVE API',
      icon: 'sync_alt',
      category: 'topbar',
      badge: 'Configuración',
      badgeColor: 'bg-amber-500/10 text-amber-300 border border-amber-500/20',
      description: 'Alterna entre el modo simulación (para pruebas rápidas sin consumir cuota) y el modo real conectado directamente con los modelos de Gemini 3.8 y el renderizador FFmpeg en el servidor.',
      whenToUse: 'Déjalo en LIVE API para generar contenido real y exportable.',
      actionTip: 'El color verde indica que las llamadas a los modelos de Google están activas.'
    },
    {
      id: 'tb_cost_budget',
      name: 'Contador de Coste (€) & Presupuesto',
      icon: 'euro',
      category: 'topbar',
      badge: 'Configuración',
      badgeColor: 'bg-zinc-800 text-zinc-300 border border-zinc-700',
      description: 'Muestra los céntimos reales consumidos por las llamadas a las APIs de IA (tokens de texto, síntesis de voz y generación de imágenes) comparados contra el límite mensual autorizado.',
      whenToUse: 'Para llevar el control financiero estricto de la serie. Cada capítulo de ~1 minuto cuesta menos de 0,06 €.',
      actionTip: 'Si haces clic en él o en Telemetría, verás el desglose detallado de tokens.'
    },
    {
      id: 'tb_export',
      name: 'Exportar (Descargar ZIP / Código)',
      icon: 'download',
      category: 'topbar',
      badge: 'Acción',
      badgeColor: 'bg-amber-500/10 text-amber-300 border border-amber-500/20',
      description: 'Abre el Export Center para descargar el paquete de producción: vídeo final MP4, pistas de audio WAV independientes, subtítulos SRT/VTT, metadatos JSON y código fuente.',
      whenToUse: 'Cuando un episodio esté aprobado y quieras guardar una copia local o subirlo a otra plataforma.',
      actionTip: 'Descarga un archivo empaquetado listo para publicar o archivar.'
    },
    {
      id: 'tb_new_project',
      name: '+ Nuevo Proyecto',
      icon: 'add',
      category: 'topbar',
      badge: 'Acción',
      badgeColor: 'bg-zinc-100 text-zinc-950 font-bold',
      description: 'Abre el asistente guiado para crear un nuevo episodio. Puedes definir el título, la edad objetivo (4-6 años), el idioma y el objetivo pedagógico.',
      whenToUse: 'Cuando desees comenzar un nuevo cuento o capítulo desde cero de forma manual.',
      actionTip: 'Te sugerirá automáticamente ideas temáticas basadas en las aventuras de Milo.'
    },

    // Sidebar
    {
      id: 'sb_dashboard',
      name: 'Centro de Operaciones (Dashboard)',
      icon: 'dashboard',
      category: 'sidebar',
      badge: 'Navegación',
      badgeColor: 'bg-zinc-800 text-zinc-300 border border-zinc-700',
      description: 'La vista general donde ves el resumen del proyecto actual, los canales de YouTube conectados, las métricas globales y el semáforo con el estado de las 10 etapas del pipeline.',
      whenToUse: 'Es la pantalla de inicio y referencia general del estudio.',
      targetSection: 'dashboard'
    },
    {
      id: 'sb_story',
      name: '1. Historias & Guion',
      icon: 'auto_stories',
      category: 'sidebar',
      badge: 'IA Gemini',
      badgeColor: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20',
      description: 'Módulo donde Gemini 3.8 redacta la estructura de 4 actos, la moraleja pedagógica, los diálogos de cada escena y las descripciones de acción.',
      whenToUse: 'Para ajustar el texto de las escenas o regenerar la historia con un enfoque educativo diferente.',
      targetSection: 'story'
    },
    {
      id: 'sb_characters',
      name: '2. Personajes 3D',
      icon: 'face',
      category: 'sidebar',
      badge: 'Navegación',
      badgeColor: 'bg-zinc-800 text-zinc-300 border border-zinc-700',
      description: 'Banco de personajes del cuento (Milo, Tula, etc.). Define sus personalidades, paletas de colores hexadecimales, vestimenta y los prompts maestros para mantener la consistencia visual.',
      whenToUse: 'Para consultar o editar la apariencia visual de los protagonistas.',
      targetSection: 'characters'
    },
    {
      id: 'sb_storyboard',
      name: '3. Storyboard & Visuales',
      icon: 'view_carousel',
      category: 'sidebar',
      badge: 'IA Gemini',
      badgeColor: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20',
      description: 'Galería de viñetas 16:9 que representan cada plano o página del libro. Permite ver el encuadre de cámara, el tipo de movimiento y generar o regenerar imágenes individuales.',
      whenToUse: 'Para revisar las ilustraciones del cuento y asegurarte de que encajan con la narrativa.',
      targetSection: 'storyboard'
    },
    {
      id: 'sb_voice',
      name: '4. Producción de Voz',
      icon: 'record_voice_over',
      category: 'sidebar',
      badge: 'IA Gemini',
      badgeColor: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20',
      description: 'Estudio de doblaje impulsado por Gemini 3.8 Flash TTS. Permite sintetizar la locución en español natural con tono de cuento infantil, ajustar velocidad/timbre y medir el drift.',
      whenToUse: 'Para escuchar y regenerar el audio de los diálogos de las escenas.',
      targetSection: 'voice'
    },
    {
      id: 'sb_animation',
      name: '5. Animation & Video Editor',
      icon: 'movie_filter',
      category: 'sidebar',
      badge: 'Reproducción',
      badgeColor: 'bg-amber-500/10 text-amber-300 border border-amber-500/20',
      description: 'La sala de montaje donde ves el vídeo final ensamblado en MP4 a 1080p o puedes explorar la línea de tiempo multi-pista con los cortes de vídeo, voces, música y efectos sonoros.',
      whenToUse: 'Para reproducir el capítulo completo, descargar el vídeo o lanzar un nuevo renderizado con FFmpeg.',
      targetSection: 'animation'
    },
    {
      id: 'sb_qc',
      name: '6. Calidad & COPPA (QC)',
      icon: 'verified',
      category: 'sidebar',
      badge: 'IA Gemini',
      badgeColor: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20',
      description: 'Auditoría automática que evalúa de 0 a 100 la coherencia del guion, la continuidad de personajes, la seguridad para menores (cumplimiento COPPA) y la retención en YouTube.',
      whenToUse: 'Antes de publicar, para confirmar que el episodio es 100% apto para público infantil.',
      targetSection: 'qc'
    },
    {
      id: 'sb_youtube',
      name: '7. Publicación YouTube',
      icon: 'smart_display',
      category: 'sidebar',
      badge: 'Acción',
      badgeColor: 'bg-amber-500/10 text-amber-300 border border-amber-500/20',
      description: 'Panel de preparación para YouTube: genera títulos con gancho, descripción completa con marcas de tiempo (00:00, 00:13...), hashtags, etiquetas SEO y miniatura optimizada.',
      whenToUse: 'Para copiar los metadatos o lanzar la subida directa al canal en estado privado.',
      targetSection: 'youtube'
    },

    // Dashboard
    {
      id: 'db_play_animation',
      name: '▶ Reproducir Animación',
      icon: 'play_arrow',
      category: 'dashboard',
      badge: 'Reproducción',
      badgeColor: 'bg-zinc-100 text-zinc-950 font-bold',
      description: 'Botón principal en la tarjeta de resumen del Dashboard. Al pulsarlo, te lleva directamente al reproductor de vídeo del Animation Editor para ver el capítulo terminado a pantalla completa.',
      whenToUse: 'Es la forma más rápida de ver el resultado audiovisual de tu proyecto.',
      targetSection: 'animation'
    },
    {
      id: 'db_pipeline_boxes',
      name: 'Semáforo de las 10 Etapas',
      icon: 'linear_scale',
      category: 'dashboard',
      badge: 'Navegación',
      badgeColor: 'bg-zinc-800 text-zinc-300 border border-zinc-700',
      description: 'Las 10 tarjetas que van desde Guion hasta Publicación. Te indican con colores (verde = listo, ámbar = en proceso, gris = pendiente) el progreso exacto del episodio.',
      whenToUse: 'Para saber de un vistazo qué partes del capítulo ya están producidas y qué falta.',
      actionTip: 'Puedes pulsar en cualquiera de las etapas para saltar directamente a ella.'
    },

    // Video Editor
    {
      id: 'ed_view_toggle',
      name: 'Selector [ Multi-Pista | Vídeo Final MP4 ]',
      icon: 'view_timeline',
      category: 'editor',
      badge: 'Reproducción',
      badgeColor: 'bg-amber-500/10 text-amber-300 border border-amber-500/20',
      description: 'Permite alternar entre la vista de edición por capas (pistas de vídeo, voces, música y efectos sonoros) y la vista de Cine que reproduce el archivo MP4 master compuesto.',
      whenToUse: 'Usa "Vídeo Final MP4" para disfrutar del audiocuento completo y "Multi-Pista" para inspeccionar escena por escena.',
      targetSection: 'animation'
    },
    {
      id: 'ed_render_btn',
      name: 'Ensamblar & Renderizar Episodio',
      icon: 'sync',
      category: 'editor',
      badge: 'Acción',
      badgeColor: 'bg-amber-500 text-zinc-950 font-bold',
      description: 'Envía una orden al motor de renderizado FFmpeg en el servidor para que compile todas las imágenes, transiciones cinemáticas (slide-left), pistas de voz y subtítulos en un nuevo archivo MP4.',
      whenToUse: 'Siempre que hayas hecho cambios en los textos, duración o imágenes y quieras generar un nuevo vídeo.',
      targetSection: 'animation'
    },
    {
      id: 'ed_download_mp4',
      name: 'Descargar MP4',
      icon: 'download',
      category: 'editor',
      badge: 'Acción',
      badgeColor: 'bg-zinc-800 text-zinc-300 border border-zinc-700',
      description: 'Descarga directa del archivo MP4 final en resolución 1080p Full HD a tu ordenador para guardarlo, compartirlo por WhatsApp o enviarlo a tu editor.',
      whenToUse: 'Cuando quieras tener el archivo de vídeo físico en tu equipo local.',
      targetSection: 'animation'
    },

    // Storyboard & Voice
    {
      id: 'st_gen_scene',
      name: 'Generar Viñeta con IA (Icono de Pincel)',
      icon: 'brush',
      category: 'storyboard',
      badge: 'IA Gemini',
      badgeColor: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20',
      description: 'Pide al modelo de IA que cree una ilustración 3D 16:9 para esa escena concreta respetando la descripción visual y el estilo de Milo.',
      whenToUse: 'Cuando una escena esté pendiente de ilustración o quieras probar una variante visual.',
      targetSection: 'storyboard'
    },
    {
      id: 'vo_synth_audio',
      name: 'Sintetizar Voz con Gemini TTS',
      icon: 'record_voice_over',
      category: 'storyboard',
      badge: 'IA Gemini',
      badgeColor: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20',
      description: 'Llama al modelo Gemini 3.8 Flash TTS para generar la locución humana en español neutro, calculando automáticamente la cadencia de lectura y sincronización.',
      whenToUse: 'Para crear o actualizar el audio de una escena tras haber modificado el diálogo.',
      targetSection: 'voice'
    }
  ];

  filteredItems(): ButtonGuideItem[] {
    const tab = this.activeTab();
    if (tab === 'all') return this.buttonsList;
    return this.buttonsList.filter(b => b.category === tab);
  }

  getActiveTabLabel(): string {
    const t = this.tabs.find(x => x.id === this.activeTab());
    return t ? t.label : 'Todos';
  }

  navigateTo(section: string): void {
    this.close.emit();
    this.studio.activeSection.set(section as any);
  }
}
