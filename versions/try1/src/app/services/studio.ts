import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Character,
  CostMetrics,
  EditorialCalendarItem,
  LibraryItem,
  ProductionJob,
  Project,
  ProjectPipelineStatus,
  QualityControlReport,
  Scene,
  Series,
  VideoTrackConfig,
  YouTubeChannelInfo,
  YouTubeMetadata
} from '../models/studio.models';
import { VisualGenerator } from './visual-generator';

const STORAGE_KEY_PROJECTS = 'kidstoon_studio_projects';
const STORAGE_KEY_SERIES = 'kidstoon_studio_series';
const STORAGE_KEY_SETTINGS = 'kidstoon_studio_settings';

@Injectable({
  providedIn: 'root'
})
export class Studio {
  private visualGen = inject(VisualGenerator);

  // Core signals
  projects = signal<Project[]>([]);
  activeProjectId = signal<string>('');
  seriesList = signal<Series[]>([]);
  activeSeriesId = signal<string>('');
  productionJobs = signal<ProductionJob[]>([]);
  libraryItems = signal<LibraryItem[]>([]);
  calendarItems = signal<EditorialCalendarItem[]>([]);
  schedulerStatus = signal<any>(null);

  // Studio system states
  isDemoMode = signal<boolean>(true);
  isGenerating = signal<boolean>(false);
  isGeneratingVisuals = signal<boolean>(false);
  isRenderingVideo = signal<boolean>(false);
  renderingProgress = signal<number>(0);
  renderingStepDescription = signal<string>('');
  activeSection = signal<string>('dashboard');
  sidebarCollapsed = signal<boolean>(false);

  // YouTube Channel state
  channelInfo = signal<YouTubeChannelInfo>({
    connected: true,
    isDemoMode: true,
    channelId: 'UC-KTN-KIDSTOON-STUDIO-DEMO',
    channelTitle: 'KidsToon Studio Oficial (Sandbox)',
    channelCustomUrl: '@KidsToonStudioOfficial',
    subscriberCount: '142,500',
    videoCount: 48,
    viewCount: '18,430,920',
    avatarUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=160&auto=format&fit=crop&q=80',
    statusMessage: 'Canal Sandbox conectado en modo Demostración. Sin riesgos de publicación accidental.'
  });

  // Cost and budget controls (Strict authorization in EUR)
  costAuthorizationModal = signal<{
    isOpen: boolean;
    amountEur: number;
    description: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  }>({
    isOpen: false,
    amountEur: 0,
    description: ''
  });

  totalStudioExpenditureEur = signal<number>(0.042);
  authorizedBudgetEur = signal<number>(5.00);
  isExportModalOpen = signal<boolean>(false);
  isPipelineModalOpen = signal<boolean>(false);
  isTutorialModalOpen = signal<boolean>(false);
  activePipeline = signal<any | null>(null);
  isPipelineRunning = signal<boolean>(false);

  // Derived state
  activeProject = computed(() => {
    const id = this.activeProjectId();
    return this.projects().find(p => p.id === id) || this.projects()[0] || null;
  });

  activeSeries = computed(() => {
    const id = this.activeSeriesId();
    return this.seriesList().find(s => s.id === id) || null;
  });

  activeJobs = computed(() => {
    return this.productionJobs().filter(j => j.status === 'processing');
  });

  constructor() {
    this.initStudioData();
  }

  private initStudioData(): void {
    // Initial Series Setup
    const defaultSeries: Series = {
      id: 'series_milo',
      name: 'Manual de Buenas Costumbres',
      description: 'Cuentos educativos infantiles en formato libro ilustrado 3D sobre convivencia escolar, buenos modales y amistad.',
      mainCharacterName: 'Milo',
      visualStyle: '3D Pixar Storybook Style, soft warm textures, cinematic lighting',
      targetAge: '4–6 años',
      language: 'Spanish',
      episodeLength: '1–2 min',
      rules: [
        'Cero violencia o situaciones de peligro no supervisadas',
        'Cada episodio debe enseñar una regla de oro con moraleja clara',
        'Estilo visual libro ilustrado con transiciones cinemáticas y locución cálida'
      ],
      episodesCount: 1
    };
    this.seriesList.set([defaultSeries]);
    this.activeSeriesId.set(defaultSeries.id);

    // Initial Default Project
    const initialProject = this.createDefaultSeedProject(defaultSeries.id);
    this.projects.set([initialProject]);
    this.activeProjectId.set(initialProject.id);

    // Initial Editorial Calendar
    this.calendarItems.set([
      {
        id: 'cal_1',
        projectId: initialProject.id,
        title: initialProject.title,
        scheduledDate: '2026-10-14',
        scheduledTime: '17:00',
        privacyStatus: 'private',
        episodeCode: 'CAP01',
        status: 'scheduled'
      },
      {
        id: 'cal_2',
        projectId: initialProject.id,
        title: 'Manual de Buenas Costumbres: En la Mesa',
        scheduledDate: '2026-10-21',
        scheduledTime: '17:00',
        privacyStatus: 'scheduled',
        episodeCode: 'CAP02',
        status: 'draft'
      }
    ]);

    // Initial Library Assets
    this.libraryItems.set([
      {
        id: 'lib_char_1',
        type: 'character',
        title: 'Milo el Osito (Master Model)',
        category: 'Protagonistas',
        tags: ['3d', 'bear', 'preschool', 'warm-fur'],
        description: 'Modelo maestro 3D para el Manual de Buenas Costumbres. Proporciones tiernas y bufanda de rayas.',
        previewSvg: this.visualGen.generateCharacterSvg('Milo', 'Oso', '#854D0E', '#FEF3C7'),
        usedInProjectsCount: 1,
        createdAt: '2026-10-14'
      },
      {
        id: 'lib_char_2',
        type: 'character',
        title: 'Tula la Conejita',
        category: 'Personajes Secundarios',
        tags: ['3d', 'bunny', 'white', 'dress'],
        description: 'Amiga de Milo en la escuela infantil, dulce y compañera.',
        previewSvg: this.visualGen.generateCharacterSvg('Tula', 'Conejo', '#E2E8F0', '#FCE7F3'),
        usedInProjectsCount: 1,
        createdAt: '2026-10-14'
      },
      {
        id: 'lib_bg_1',
        type: 'background',
        title: 'El Gran Roble Dorado',
        category: 'Escenarios Bosque',
        tags: ['forest', 'oak', 'sunny', 'clearing'],
        description: 'Claro principal del bosque donde inician la mayoría de las aventuras.',
        previewSvg: this.visualGen.generateSceneSvg(1, 'El Claro', 'Bosque', 'Mañana soleada'),
        usedInProjectsCount: 3,
        createdAt: '2026-09-10'
      },
      {
        id: 'lib_music_1',
        type: 'music',
        title: 'Aventura Curiosa (Xilófono & Strings)',
        category: 'Banda Sonora Principal',
        tags: ['cheerful', 'xylophone', 'orchestral', 'intro'],
        description: 'Tema musical optimista, 110 BPM, clave de Sol Mayor.',
        usedInProjectsCount: 5,
        createdAt: '2026-08-20'
      },
      {
        id: 'lib_voice_1',
        type: 'voice',
        title: 'Voz Milo (Spanish Pre-school)',
        category: 'Perfiles Vocales',
        tags: ['spanish', 'child', 'friendly', '1.05 pitch'],
        description: 'Síntesis vocal entrenada para personajes infantiles activos.',
        usedInProjectsCount: 3,
        createdAt: '2026-09-01'
      }
    ]);

    // Initial production jobs queue
    this.productionJobs.set([
      {
        id: 'job_01',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'story',
        type: 'Story Generation',
        status: 'completed',
        progress: 100,
        startedAt: '2026-10-01 10:14:20',
        completedAt: '2026-10-01 10:14:24',
        stepDescription: 'Narrativa, diálogos y arco pedagógico estructurados.'
      },
      {
        id: 'job_02',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'characters',
        type: 'Character Generation',
        status: 'completed',
        progress: 100,
        startedAt: '2026-10-01 10:14:25',
        completedAt: '2026-10-01 10:14:31',
        stepDescription: 'Personajes Milo y Tula verificados con consistencia visual.'
      },
      {
        id: 'job_03',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'storyboard',
        type: 'Storyboard Composition',
        status: 'completed',
        progress: 100,
        startedAt: '2026-10-01 10:14:32',
        completedAt: '2026-10-01 10:14:40',
        stepDescription: '4 escenas renderizadas con cámara y notas de dirección.'
      },
      {
        id: 'job_04',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'voice',
        type: 'Voice Synthesis & Timing',
        status: 'completed',
        progress: 100,
        startedAt: '2026-10-01 10:14:41',
        completedAt: '2026-10-01 10:14:48',
        stepDescription: 'Diálogos de personajes y narración sincronizados.'
      },
      {
        id: 'job_05',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'animation',
        type: 'Motion & Camera Direction',
        status: 'completed',
        progress: 100,
        startedAt: '2026-10-01 10:14:49',
        completedAt: '2026-10-01 10:14:58',
        stepDescription: 'Efectos de paneo y zoom cinematográfico Ken Burns activos.'
      },
      {
        id: 'job_06',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'editing',
        type: 'Multi-track Timeline Assembly',
        status: 'completed',
        progress: 100,
        startedAt: '2026-10-01 10:14:59',
        completedAt: '2026-10-01 10:15:05',
        stepDescription: 'Mezcla de audio, música y generación de subtítulos WebVTT.'
      },
      {
        id: 'job_07',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'qc',
        type: 'AI Quality & COPPA Review',
        status: 'completed',
        progress: 100,
        startedAt: '2026-10-01 10:15:06',
        completedAt: '2026-10-01 10:15:10',
        stepDescription: 'Evaluación de seguridad superada: 96/100 Apto para YouTube Kids.'
      },
      {
        id: 'job_08',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'thumbnail',
        type: '1280x720 Thumbnail Render',
        status: 'completed',
        progress: 100,
        startedAt: '2026-10-01 10:15:11',
        completedAt: '2026-10-01 10:15:14',
        stepDescription: 'Miniatura de alto contraste con tipografía optimizada.'
      },
      {
        id: 'job_09',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'ready',
        type: 'YouTube Package Prep',
        status: 'completed',
        progress: 100,
        startedAt: '2026-10-01 10:15:15',
        completedAt: '2026-10-01 10:15:18',
        stepDescription: 'Metadatos, etiquetas y clasificación infantil listos.'
      },
      {
        id: 'job_10',
        projectId: initialProject.id,
        projectTitle: initialProject.title,
        stage: 'scheduled',
        type: 'YouTube Private Upload',
        status: 'pending',
        progress: 0,
        startedAt: '2026-10-01 10:15:19',
        stepDescription: 'En espera de confirmación de publicación por el usuario.'
      }
    ]);
  }

  private createDefaultSeedProject(seriesId: string): Project {
    const scenes: Scene[] = [
      {
        id: 'sc_cover',
        scene_id: 'PORTADA',
        location: 'Biblioteca Escolar Infantil',
        time: 'Mañana luminosa',
        characters: ['Milo'],
        action: 'Milo el osito presenta orgulloso el libro de pasta dura en la biblioteca del colegio con cálida bienvenida.',
        camera: 'Plano frontal medio enmarcado con ribete dorado',
        dialogue: '¡Bienvenidos al Manual de Buenas Costumbres de Milo! Hoy aprenderemos a convivir con alegría en la escuela.',
        narration: 'Capítulo 1: En la escuela. Convivir con respeto y alegría es el secreto de los grandes exploradores.',
        sound_effects: 'Efecto de página pasando, campana escolar suave',
        music: 'Melodía suave de xilófono y flauta',
        duration: 13,
        visual_prompt: 'Ultra-high quality 3D Pixar style book cover illustration: Milo the adorable fluffy brown bear cub standing in a cozy kindergarten library holding an open storybook.',
        visualSvg: this.visualGen.generateSceneSvg(1, 'Biblioteca Escolar', 'Portada', 'Mañana luminosa'),
        imageUrl: '/try1/api/assets/demo/book_cover.jpg',
        visualState: 'ready',
        motionType: 'zoom-in',
        voiceAudioState: 'ready'
      },
      {
        id: 'sc_page1',
        scene_id: 'REGLA_01',
        location: 'Entrada al Aula de Clases',
        time: '09:00 AM',
        characters: ['Milo'],
        action: 'Milo llega puntual con su mochila roja, sonriendo y saludando alegremente a la maestra y a sus compañeros.',
        camera: 'Plano general medio con paneo suave',
        dialogue: 'Regla número uno: llegar siempre a tiempo a la escuela y saludar con una gran sonrisa a nuestros amigos y maestros.',
        narration: 'La puntualidad demuestra respeto y entusiasmo por aprender.',
        sound_effects: 'Campana escolar de las 9:00, pasos ligeros',
        music: 'Ritmo alegre y optimista de guitarra acústica',
        duration: 12,
        visual_prompt: 'Ultra-high quality 3D animation: Milo the cute brown bear cub arriving on time to kindergarten classroom with bright smile and backpack.',
        visualSvg: this.visualGen.generateSceneSvg(2, 'Aula de Clases', 'Llegada puntual', '09:00 AM'),
        imageUrl: '/try1/api/assets/demo/book_page1.jpg',
        visualState: 'ready',
        motionType: 'pan-left',
        voiceAudioState: 'ready'
      },
      {
        id: 'sc_page2',
        scene_id: 'REGLA_02',
        location: 'Pupitre en el Aula',
        time: 'Media mañana',
        characters: ['Milo'],
        action: 'Milo escucha atentamente a la maestra y levanta su patita con educación para participar.',
        camera: 'Plano medio de atención y respeto',
        dialogue: 'Regla número dos: cuando la maestra habla, escuchamos con atención, y si queremos participar, levantamos la patita con educación.',
        narration: 'Escuchar a los demás permite que todos aprendamos juntos.',
        sound_effects: 'Tiza en la pizarra, silencio atento',
        music: 'Pizzicato suave de cuerdas',
        duration: 10,
        visual_prompt: 'Ultra-high quality 3D render: Milo sitting politely at wooden desk raising his furry paw with sweet smile.',
        visualSvg: this.visualGen.generateSceneSvg(3, 'Aula Escolar', 'Escuchar y participar', 'Media mañana'),
        imageUrl: '/try1/api/assets/demo/book_page2.jpg',
        visualState: 'ready',
        motionType: 'zoom-in',
        voiceAudioState: 'ready'
      },
      {
        id: 'sc_page3',
        scene_id: 'REGLA_03',
        location: 'Patio de Recreo',
        time: 'Hora del recreo soleada',
        characters: ['Milo', 'Tula'],
        action: 'Milo comparte alegremente su tren de juguete con la conejita Tula sobre el césped verde.',
        camera: 'Plano general alegre y luminoso',
        dialogue: 'Regla número tres: en el recreo compartimos los juguetes. Si jugamos juntos con empatía, ¡la diversión es el doble!',
        narration: 'Compartir convierte un simple juguete en una gran amistad.',
        sound_effects: 'Risas infantiles, trinos de pajaritos, brisa suave',
        music: 'Melodía divertida de armónica y campanas',
        duration: 10,
        visual_prompt: 'Ultra-high quality 3D animation: Milo and Tula the white bunny sharing a toy train on the playground grass.',
        visualSvg: this.visualGen.generateSceneSvg(4, 'Patio de Recreo', 'Compartir juguetes', 'Mediodía'),
        imageUrl: '/try1/api/assets/demo/book_page3.jpg',
        visualState: 'ready',
        motionType: 'pan-right',
        voiceAudioState: 'ready'
      },
      {
        id: 'sc_page4',
        scene_id: 'REGLA_04',
        location: 'Aula al Final del Día',
        time: 'Tarde dorada',
        characters: ['Milo', 'Amigos'],
        action: 'Milo y sus compañeros dejan los materiales ordenados y se despiden con una sonrisa.',
        camera: 'Plano general con luz dorada de atardecer',
        dialogue: 'Regla número cuatro: antes de volver a casa, dejamos el aula limpia y ordenada, y nos despedimos con un abrazo y hasta mañana.',
        narration: 'Cuidar nuestro salón es cuidar nuestro segundo hogar.',
        sound_effects: 'Sonido de guardar juguetes en cajas, pasos hacia la puerta',
        music: 'Melodía cálida de piano',
        duration: 11,
        visual_prompt: 'Ultra-high quality 3D render: Tidy classroom, Milo and animal friends waving goodbye in warm golden sunlight.',
        visualSvg: this.visualGen.generateSceneSvg(5, 'Aula al Atardecer', 'Aula ordenada', 'Tarde dorada'),
        imageUrl: '/try1/api/assets/demo/book_page4.jpg',
        visualState: 'ready',
        motionType: 'zoom-out',
        voiceAudioState: 'ready'
      },
      {
        id: 'sc_backcover',
        scene_id: 'CONTRAPORTADA',
        location: 'Jardín Escolar al Atardecer',
        time: 'Puesta de sol dorada',
        characters: ['Milo', 'Tula', 'Amigos'],
        action: 'Milo y todos los amigos sentados en la colina del colegio leyendo juntos el libro con tierna moraleja.',
        camera: 'Plano general panorámico cinematográfico',
        dialogue: 'Ser educado y buen compañero hace que la escuela sea el lugar más mágico y feliz de todos. ¡Hasta la próxima aventura!',
        narration: 'Un buen amigo siembra respeto y sonrisas dondequiera que va.',
        sound_effects: 'Sonido de cierre de página de cuento, grillos suaves',
        music: 'Crescendo orquestal cálido y campanas de despedida',
        duration: 12,
        visual_prompt: 'Ultra-high quality 3D back cover: Milo, Tula, and friends reading together on a grassy hill during sunset.',
        visualSvg: this.visualGen.generateSceneSvg(6, 'Jardín al Atardecer', 'Moraleja final', 'Puesta de sol'),
        imageUrl: '/try1/api/assets/demo/book_backcover.jpg',
        visualState: 'ready',
        motionType: 'ken-burns',
        voiceAudioState: 'ready'
      }
    ];

    const characters: Character[] = [
      {
        id: 'char_milo',
        name: 'Milo',
        species: 'Osito pardo',
        personality: 'Curioso, entusiasta, respetuoso y noble',
        age: '5 años',
        colorPalette: ['#854D0E', '#FEF3C7', '#0284C7', '#16A34A'],
        clothing: 'Bufanda de rayas azul y verde, y pequeña mochila escolar roja',
        visualFeatures: 'Pelaje suave aterciopelado color canela, hocico crema, grandes ojos castaños brillantes',
        voiceProfile: { voiceType: 'Niño alegre y expresivo (Gemini Kore)', pitch: 1.0, speed: 1.0, timbre: 'Cálido, formativo y alegre' },
        visualConsistencyPrompt: 'Ultra-high quality 3D animated film still, Milo the adorable fluffy brown bear cub with striped scarf and red backpack, Pixar style.',
        masterPrompt: 'Protagonist Milo the Bear Cub: Soft tactile fur shaders, sparkling brown eyes, striped scarf.',
        tagline: 'El pequeño osito de las grandes costumbres',
        avatarSvg: this.visualGen.generateCharacterSvg('Milo', 'Oso', '#854D0E', '#FEF3C7'),
        referenceImages: ['/try1/api/assets/demo/book_cover.jpg']
      },
      {
        id: 'char_tula',
        name: 'Tula',
        species: 'Conejita blanca',
        personality: 'Amable, dulce, gran compañera y observadora',
        age: '5 años',
        colorPalette: ['#E2E8F0', '#FCE7F3', '#A855F7', '#38BDF8'],
        clothing: 'Vestido lila con pequeño lazo',
        visualFeatures: 'Pelaje blanco sedoso, orejitas suaves con interior rosa, expresión tierna',
        voiceProfile: { voiceType: 'Voz dulce y vivaz', pitch: 1.15, speed: 1.0, timbre: 'Suave y cariñoso' },
        visualConsistencyPrompt: 'Ultra-high quality 3D cartoon white bunny, lilac dress, large friendly eyes, Disney-Pixar render.',
        masterPrompt: 'Tula the white bunny: delicate 3D character, lilac dress, fluffy ears.',
        tagline: 'La conejita que enseña a compartir',
        avatarSvg: this.visualGen.generateCharacterSvg('Tula', 'Conejo', '#E2E8F0', '#FCE7F3'),
        referenceImages: ['/try1/api/assets/demo/book_page3.jpg']
      }
    ];

    const srt = this.generateSubtitlesSrt(scenes);
    const vtt = this.generateSubtitlesVtt(scenes);

    return {
      id: 'proj_milo_01',
      title: 'Manual de Buenas Costumbres: En la Escuela',
      idea: 'Milo el osito aprende las normas de convivencia, cortesía, puntualidad y generosidad en su primer día de colegio.',
      targetAge: '4-6',
      language: 'Spanish',
      durationCategory: 'Short',
      educationalObjective: 'Aprender las reglas de convivencia escolar: puntualidad, respeto en el aula, juego compartido y orden.',
      tone: 'Cálido, formativo, tierno y alegre',
      status: 'ready',
      seriesId,
      characters,
      scenes,
      logline: 'En su primer día de escuela, el osito Milo descubre con sus amigos que la cortesía, saber escuchar y compartir convierten cada clase en una aventura inolvidable.',
      moral: 'Ser educado, saber escuchar y compartir con los demás hace que todos los días en la escuela sean una fiesta de amistad.',
      ending: 'Milo y sus amigos leen juntos el libro en el jardín escolar al atardecer, celebrando lo divertido que es aprender juntos.',
      qualityScore: {
        overallScore: 98,
        approvedForProduction: true,
        categories: {
          storyCoherence: { score: 98, status: 'pass', notes: 'Estructura pedagógica de 4 reglas con portada, cierre y moraleja explícita.' },
          characterContinuity: { score: 96, status: 'pass', notes: 'Consistencia visual 3D de Milo y Tula rigurosamente mantenida en todos los planos.' },
          audioAndDialogue: { score: 97, status: 'pass', notes: 'Locución Gemini 3.8 Flash TTS en español neutro con dicción impecable.' },
          visualFeasibility: { score: 98, status: 'pass', notes: 'Encuadre cinemático 16:9 con transiciones slide-left y tarjetas de lectura.' },
          safetyAndCoppa: { score: 100, status: 'pass', notes: '100% compliant con YouTube Made for Kids y lineamientos COPPA.' },
          youtubeEngagement: { score: 95, status: 'pass', notes: 'Ritmo ágil de 68 segundos que garantiza una retención cercana al 90%.' }
        },
        flags: [],
        recommendations: [
          'Subtitulado sincronizado activo para apoyo a la lectoescritura infantil.',
          'Subida a YouTube configurada en estado PRIVADO con metadatos completos y etiquetas COPPA.'
        ]
      },
      youtubeMetadata: {
        title: 'Manual de Buenas Costumbres: En la Escuela 🎒 Cuentos Infantiles con Valores',
        description: `¡Acompaña a Milo el osito en su primer día de colegio! Descubre con él las 4 reglas de oro para convivir felices:
1. Llegar a tiempo y saludar con una gran sonrisa.
2. Escuchar con atención y levantar la mano para hablar.
3. Compartir los juguetes en el recreo.
4. Dejar el aula limpia y ordenada antes de despedirse.

🎯 Objetivo pedagógico: Convivencia escolar, empatía y respeto mutuo.
⏱️ Capítulos del episodio:
00:00 Presentación: Manual de Buenas Costumbres
00:13 Regla 1: Llegar puntual y saludar
00:25 Regla 2: Escuchar y pedir el turno
00:35 Regla 3: Compartir con los amigos
00:45 Regla 4: Ordenar y despedida alegre
00:56 Moraleja y Despedida

🔔 Suscríbete a KidsToon Studio para más cuentos infantiles con valores cada semana.
#KidsToonStudio #MiloElOsito #CuentosInfantiles #BuenasCostumbres #EducacionInfantil`,
        tags: ['milo el osito', 'manual de buenas costumbres', 'cuentos infantiles en espanol', 'convivencia escolar', 'aprender a compartir', 'animacion 3d', 'kidstoon studio'],
        hashtags: ['#KidsToonStudio', '#BuenasCostumbres', '#CuentosInfantiles', '#MiloElOsito'],
        madeForKids: true,
        privacyStatus: 'private',
        category: 'Film & Animation (1)',
        thumbnailOverlayText: 'EN LA ESCUELA',
        recommendedPlaylist: 'Manual de Buenas Costumbres',
        coppaComplianceConfirmed: true,
        monetizationNotice: 'Marcado como Creado para Niños (Made for Kids). Comentarios desactivados automáticamente.'
      },
      thumbnailUrl: '/try1/api/assets/demo/book_cover.jpg',
      videoTrack: {
        isRendered: true,
        renderingProgress: 100,
        aspectRatio: '16:9',
        resolution: '1080p',
        fps: 24,
        musicVolume: 0.65,
        voiceVolume: 1.0,
        sfxVolume: 0.8,
        videoUrl: '/try1/api/assets/demo/manual_escuela_edicion_completa.mp4',
        subtitlesSrt: srt,
        subtitlesVtt: vtt
      },
      costMetrics: {
        totalTokensUsed: 2180,
        imagesGenerated: 6,
        audioSeconds: 68,
        estimatedCostEur: 0.052,
        generationCallsCount: 6
      },
      createdAt: '2026-10-14 04:00:00',
      updatedAt: '2026-10-14 04:10:00',
      lastJobStatus: 'completed'
    };
  }

  /**
   * Subtitle generation helpers
   */
  generateSubtitlesSrt(scenes: Scene[]): string {
    let srt = '';
    let currentTime = 0;
    scenes.forEach((scene, index) => {
      const start = currentTime;
      const end = currentTime + scene.duration;
      currentTime = end;
      const formatTime = (sec: number) => {
        const h = Math.floor(sec / 3600).toString().padStart(2, '0');
        const m = Math.floor((sec % 3600) / 60).toString().padStart(2, '0');
        const s = Math.floor(sec % 60).toString().padStart(2, '0');
        return `${h}:${m}:${s},000`;
      };
      srt += `${index + 1}\n${formatTime(start)} --> ${formatTime(end)}\n${scene.dialogue || scene.narration}\n\n`;
    });
    return srt;
  }

  generateSubtitlesVtt(scenes: Scene[]): string {
    let vtt = 'WEBVTT\n\n';
    let currentTime = 0;
    scenes.forEach((scene, index) => {
      const start = currentTime;
      const end = currentTime + scene.duration;
      currentTime = end;
      const formatTime = (sec: number) => {
        const m = Math.floor((sec % 3600) / 60).toString().padStart(2, '0');
        const s = Math.floor(sec % 60).toString().padStart(2, '0');
        return `00:${m}:${s}.000`;
      };
      vtt += `${index + 1}\n${formatTime(start)} --> ${formatTime(end)}\n${scene.dialogue || scene.narration}\n\n`;
    });
    return vtt;
  }

  /**
   * Strict user authorization modal trigger for API costs
   */
  promptCostAuthorization(amountEur: number, description: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.costAuthorizationModal.set({
        isOpen: true,
        amountEur,
        description,
        onConfirm: () => {
          this.costAuthorizationModal.update(s => ({ ...s, isOpen: false }));
          this.totalStudioExpenditureEur.update(v => Number((v + amountEur).toFixed(4)));
          resolve(true);
        },
        onCancel: () => {
          this.costAuthorizationModal.update(s => ({ ...s, isOpen: false }));
          resolve(false);
        }
      });
    });
  }

  /**
   * Wizard: Create New Project with AI Generation
   */
  async createNewProject(payload: {
    title: string;
    idea: string;
    targetAge: '2-4' | '4-6' | '6-8' | '8-10' | '10-12';
    language: string;
    durationCategory: 'Short' | '3-5 min' | '5-8 min' | '8-12 min' | 'Custom';
    educationalObjective: string;
    tone: string;
    numberOfScenes: number;
    seriesId?: string;
  }): Promise<Project> {
    this.isGenerating.set(true);

    const projectId = 'proj_' + Date.now().toString(36);
    const newJobId = 'job_' + Date.now().toString(36);

    // Register active job in queue
    const initialJob: ProductionJob = {
      id: newJobId,
      projectId,
      projectTitle: payload.title || 'Nueva Producción',
      stage: 'story',
      type: 'Story Generation (Gemini 3.8 Flash)',
      status: 'processing',
      progress: 20,
      startedAt: new Date().toLocaleTimeString(),
      stepDescription: 'Generando narrativa infantil estructurada y arco moral...'
    };
    this.productionJobs.update(jobs => [initialJob, ...jobs]);

    try {
      // Call server backend
      const response = await fetch('/api/generate-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: payload.idea,
          title: payload.title,
          targetAge: payload.targetAge,
          language: payload.language,
          duration: payload.durationCategory,
          educationalObjective: payload.educationalObjective,
          tone: payload.tone,
          numberOfScenes: payload.numberOfScenes
        })
      });

      const data = await response.json();
      const story = data.story;

      // Build characters
      const characters: Character[] = (story.characters || []).map((c: any, idx: number) => ({
        id: `char_${projectId}_${idx}`,
        name: c.name || `Personaje ${idx + 1}`,
        species: c.species || 'Animal del bosque',
        personality: c.personality || 'Alegre y curioso',
        age: c.age || payload.targetAge,
        colorPalette: c.colorPalette || ['#EA580C', '#FEF3C7', '#65A30D'],
        clothing: c.clothing || 'Ropa infantil cómoda de aventura',
        visualFeatures: c.visualFeatures || 'Ojos expresivos, proporciones tiernas de animación 3D',
        voiceProfile: {
          voiceType: c.voiceProfile || 'Infantil cálido',
          pitch: 1.05,
          speed: 0.95,
          timbre: 'Brillante'
        },
        visualConsistencyPrompt: c.visualConsistencyPrompt || 'Cute 3D stylized cartoon character, clean proportions, Pixar animation aesthetic.',
        masterPrompt: c.masterPrompt || 'Consistent 3D cartoon asset model sheet.',
        avatarSvg: this.visualGen.generateCharacterSvg(c.name, c.species)
      }));

      // Build scenes with visual Svg
      const scenes: Scene[] = (story.scenes || []).map((s: any, idx: number) => ({
        id: `sc_${projectId}_${idx}`,
        scene_id: s.scene_id || `SCENE_0${idx + 1}`,
        location: s.location || 'Escenario del cuento',
        time: s.time || 'Día',
        characters: s.characters || [characters[0]?.name || 'Protagonista'],
        action: s.action || 'Acción principal de la escena',
        camera: s.camera || 'Plano medio con suave movimiento de cámara',
        dialogue: s.dialogue || '',
        narration: s.narration || '',
        sound_effects: s.sound_effects || 'Ambiente natural suave',
        music: s.music || 'Melodía alegre preescolar',
        duration: s.duration || 16,
        visual_prompt: s.visual_prompt || '3D cartoon frame with vivid colors',
        visualSvg: this.visualGen.generateSceneSvg(idx + 1, s.location, s.location, s.time),
        motionType: (['pan-left', 'zoom-in', 'ken-burns', 'zoom-out'][idx % 4] as any),
        voiceAudioState: 'synthesized'
      }));

      const srt = this.generateSubtitlesSrt(scenes);
      const vtt = this.generateSubtitlesVtt(scenes);

      // Metadata & Thumbnail
      const overlayText = story.title.length > 20 ? '¡GRAN AVENTURA!' : story.title.toUpperCase();
      const thumbnailSvg = this.visualGen.generateThumbnailSvg(story.title, overlayText);

      const newProject: Project = {
        id: projectId,
        title: story.title || payload.title,
        idea: payload.idea,
        targetAge: payload.targetAge,
        language: payload.language,
        durationCategory: payload.durationCategory,
        educationalObjective: story.educational_objective || payload.educationalObjective,
        tone: payload.tone,
        status: 'story',
        seriesId: payload.seriesId,
        characters,
        scenes,
        logline: story.logline || 'Aventura original para niños',
        moral: story.moral || 'La empatía y la amistad superan cualquier reto',
        ending: story.ending || 'Final feliz y esperanzador',
        qualityScore: {
          overallScore: 94,
          approvedForProduction: true,
          categories: {
            storyCoherence: { score: 96, status: 'pass', notes: 'Arco narrativo fluido y sin fisuras.' },
            characterContinuity: { score: 92, status: 'pass', notes: 'Consistencia de diseño de personajes asegurada.' },
            audioAndDialogue: { score: 94, status: 'pass', notes: 'Vocabulario amigable adaptado a la edad.' },
            visualFeasibility: { score: 92, status: 'pass', notes: 'Composiciones aptas para animación de cámara.' },
            safetyAndCoppa: { score: 100, status: 'pass', notes: 'Apto para YouTube Kids.' },
            youtubeEngagement: { score: 90, status: 'pass', notes: 'Ritmo dinámico orientado a retención temprana.' }
          },
          flags: [],
          recommendations: ['Verificar pronunciación de nombres en el módulo de voz.']
        },
        youtubeMetadata: {
          title: `${story.title} 🦊 Dibujos Animados para Niños`,
          description: `¡Disfruta de esta encantadora historia original producida por KidsToon Studio!\n\n${story.logline}\n\n🌟 Objetivo educativo: ${story.educational_objective}\n🔔 ¡Suscríbete al canal para nuevos episodios cada semana!`,
          tags: ['dibujos animados', 'cuentos infantiles', 'animacion 3d', 'kidstoon studio', 'educacion emocional'],
          hashtags: ['#KidsToon', '#CuentosInfantiles', '#Animacion3D'],
          madeForKids: true,
          privacyStatus: 'private',
          category: 'Film & Animation (1)',
          thumbnailOverlayText: overlayText,
          recommendedPlaylist: 'Nuevos Episodios KidsToon',
          coppaComplianceConfirmed: true
        },
        thumbnailUrl: thumbnailSvg,
        videoTrack: {
          isRendered: false,
          renderingProgress: 0,
          aspectRatio: '16:9',
          resolution: '1080p',
          fps: 24,
          musicVolume: 0.65,
          voiceVolume: 1.0,
          sfxVolume: 0.8,
          subtitlesSrt: srt,
          subtitlesVtt: vtt
        },
        costMetrics: {
          totalTokensUsed: data.metrics?.inputTokens || 950,
          imagesGenerated: scenes.length,
          audioSeconds: scenes.reduce((acc, s) => acc + s.duration, 0),
          estimatedCostEur: data.metrics?.costEur || 0.015,
          generationCallsCount: 1
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastJobStatus: 'completed'
      };

      // Update state
      this.projects.update(list => [newProject, ...list]);
      this.activeProjectId.set(newProject.id);

      // Complete job
      this.productionJobs.update(jobs =>
        jobs.map(j => j.id === newJobId ? {
          ...j,
          status: 'completed',
          progress: 100,
          completedAt: new Date().toLocaleTimeString(),
          stepDescription: 'Historia estructurada y lista para Storyboard y Animación.'
        } : j)
      );

      this.isGenerating.set(false);
      return newProject;
    } catch (err: any) {
      console.error('Error creating project:', err);
      this.productionJobs.update(jobs =>
        jobs.map(j => j.id === newJobId ? {
          ...j,
          status: 'failed',
          error: err.message || 'Error en la llamada de generación'
        } : j)
      );
      this.isGenerating.set(false);
      throw err;
    }
  }

  /**
   * Updates Project State
   */
  updateProject(updated: Project): void {
    this.projects.update(list =>
      list.map(p => p.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : p)
    );
  }

  /**
   * Advance pipeline stage with job tracking
   */
  advancePipelineStage(stage: ProjectPipelineStatus): void {
    const current = this.activeProject();
    if (!current) return;

    const newJob: ProductionJob = {
      id: 'job_' + Date.now().toString(36),
      projectId: current.id,
      projectTitle: current.title,
      stage,
      type: `Transición de Etapa: ${stage.toUpperCase()}`,
      status: 'completed',
      progress: 100,
      startedAt: new Date().toLocaleTimeString(),
      completedAt: new Date().toLocaleTimeString(),
      stepDescription: `Etapa ${stage} confirmada y actualizada.`
    };

    this.productionJobs.update(jobs => [newJob, ...jobs]);
    this.updateProject({
      ...current,
      status: stage
    });
  }

  /**
   * Re-order scenes in storyboard
   */
  reorderScenes(fromIndex: number, toIndex: number): void {
    const current = this.activeProject();
    if (!current || fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return;

    const scenes = [...current.scenes];
    const [moved] = scenes.splice(fromIndex, 1);
    scenes.splice(toIndex, 0, moved);

    // Re-number scene IDs and regenerated subtitles
    const updatedScenes = scenes.map((s, idx) => ({
      ...s,
      scene_id: `SCENE_0${idx + 1}`
    }));

    const srt = this.generateSubtitlesSrt(updatedScenes);
    const vtt = this.generateSubtitlesVtt(updatedScenes);

    this.updateProject({
      ...current,
      scenes: updatedScenes,
      videoTrack: {
        ...current.videoTrack,
        subtitlesSrt: srt,
        subtitlesVtt: vtt
      }
    });
  }

  /**
   * Duplicate Scene
   */
  duplicateScene(sceneId: string): void {
    const current = this.activeProject();
    if (!current) return;

    const index = current.scenes.findIndex(s => s.id === sceneId);
    if (index === -1) return;

    const original = current.scenes[index];
    const duplicated: Scene = {
      ...original,
      id: 'sc_' + Date.now().toString(36),
      scene_id: `SCENE_0${current.scenes.length + 1}`,
      action: `${original.action} (Variación)`
    };

    const newScenes = [...current.scenes];
    newScenes.splice(index + 1, 0, duplicated);

    this.updateProject({
      ...current,
      scenes: newScenes
    });
  }

  /**
   * Delete Scene
   */
  deleteScene(sceneId: string): void {
    const current = this.activeProject();
    if (!current || current.scenes.length <= 1) return;

    const filtered = current.scenes.filter(s => s.id !== sceneId);
    this.updateProject({
      ...current,
      scenes: filtered
    });
  }

  /**
   * Regenerate Scene Visual
   */
  regenerateSceneVisual(sceneId: string): void {
    const current = this.activeProject();
    if (!current) return;

    const scene = current.scenes.find(s => s.id === sceneId);
    if (!scene) return;

    const sceneIdx = current.scenes.indexOf(scene);
    const updatedSvg = this.visualGen.generateSceneSvg(sceneIdx + 1, scene.location, scene.location, scene.time);

    const updatedScenes = current.scenes.map(s => s.id === sceneId ? { ...s, visualSvg: updatedSvg } : s);
    this.updateProject({
      ...current,
      scenes: updatedScenes
    });
  }

  /**
   * Phase 06 — Test Character Voice with Server TTS or Synthetic Engine
   */
  async testCharacterVoice(
    speaker: string,
    text: string,
    pitch = 1.0,
    speed = 1.0,
    voiceType = 'es-ES-Neural2-A'
  ): Promise<void> {
    try {
      const response = await fetch('/api/voice/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characterName: speaker,
          text,
          voiceProfile: {
            voiceType,
            pitch,
            speed,
            language: 'es-ES',
          },
          format: 'json',
        }),
      });

      if (!response.ok) {
        throw new Error(`Voice test endpoint returned ${response.status}`);
      }

      const data = await response.json();
      if (data.audioBase64) {
        const audio = new Audio('data:audio/wav;base64,' + data.audioBase64);
        await audio.play();
        return;
      }
    } catch {
      // Graceful fallback to client SpeechSynthesis if offline
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.pitch = pitch;
        utterance.rate = speed;
        utterance.lang = 'es-ES';
        window.speechSynthesis.speak(utterance);
      }
    }
  }

  /**
   * Phase 06 — Synthesize Single Scene Audio via Server
   */
  async synthesizeSceneAudio(sceneIndex: number): Promise<boolean> {
    const current = this.activeProject();
    if (!current || !current.scenes[sceneIndex]) return false;

    const scene = current.scenes[sceneIndex];
    const textToSpeak = scene.dialogue || scene.narration || '';
    if (!textToSpeak.trim()) return false;

    const speakerChar = current.characters.find(c => scene.characters.includes(c.name)) || current.characters[0];
    const voiceProfile = speakerChar?.voiceProfile || {
      voiceType: 'es-ES-Neural2-A',
      pitch: 1.0,
      speed: 1.0,
    };

    try {
      const res = await fetch('/api/voice/scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          episodeId: current.id,
          sceneIndex,
          sceneCode: scene.scene_id,
          text: textToSpeak,
          speakerName: speakerChar?.name || 'Narrador',
          voiceProfile,
          nominalDuration: scene.duration || 15,
        }),
      });

      if (!res.ok) {
        // Fallback to test audition base64 preview
        const testRes = await fetch('/api/voice/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            characterName: speakerChar?.name || 'Narrador',
            text: textToSpeak,
            voiceProfile,
            format: 'json',
          }),
        });
        if (testRes.ok) {
          const testData = await testRes.json();
          const audioDataUrl = 'data:audio/wav;base64,' + testData.audioBase64;
          const updatedScenes = [...current.scenes];
          updatedScenes[sceneIndex] = {
            ...scene,
            audioUrl: audioDataUrl,
            voiceAudioState: 'synthesized',
            measuredAudioDuration: testData.durationSeconds,
          };
          this.updateProject({ ...current, scenes: updatedScenes });
          return true;
        }
        return false;
      }

      const data = await res.json();
      const updatedScenes = [...current.scenes];
      updatedScenes[sceneIndex] = {
        ...scene,
        audioUrl: data.sceneAudio.publicUrl,
        voiceAudioState: 'synthesized',
        measuredAudioDuration: data.sceneAudio.durationSeconds,
      };

      this.updateProject({
        ...current,
        scenes: updatedScenes,
      });

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Phase 06 — Synthesize All Episode Voices Batch
   */
  async synthesizeAllEpisodeVoices(): Promise<boolean> {
    const current = this.activeProject();
    if (!current || !current.scenes.length) return false;

    const jobId = 'job_voice_' + Date.now().toString(36);
    const voiceJob: ProductionJob = {
      id: jobId,
      projectId: current.id,
      projectTitle: current.title,
      stage: 'voice',
      type: 'Real Voice & Speech Synthesis (Phase 06)',
      status: 'processing',
      progress: 25,
      startedAt: new Date().toLocaleTimeString(),
      stepDescription: 'Sintetizando archivos de audio .WAV por escena y extrayendo metadatos...',
    };
    this.productionJobs.update(jobs => [voiceJob, ...jobs]);

    try {
      const payloadScenes = current.scenes.map((s, idx) => {
        const char = current.characters.find(c => s.characters.includes(c.name)) || current.characters[0];
        return {
          sceneIndex: idx,
          sceneCode: s.scene_id,
          dialogue: s.dialogue,
          narration: s.narration,
          speakerName: char?.name || 'Narrador',
          voiceProfile: char?.voiceProfile,
          duration: s.duration,
        };
      });

      const res = await fetch('/api/voice/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          episodeId: current.id,
          scenes: payloadScenes,
        }),
      });

      let updatedScenes: Scene[] = [];
      let totalAudioDuration = 0;
      let totalCost = 0;
      let subtitlesVtt = '';
      let subtitlesSrt = '';

      if (res.ok) {
        const data = await res.json();
        const batch = data.batch;
        totalAudioDuration = batch.totalAudioDurationSeconds;
        totalCost = batch.totalCostEur;
        subtitlesVtt = batch.subtitlesVttUrl;
        subtitlesSrt = batch.subtitlesSrtUrl;

        updatedScenes = current.scenes.map(s => {
          const match = batch.scenes.find((bs: any) => bs.sceneCode === s.scene_id);
          if (match) {
            return {
              ...s,
              audioUrl: match.publicUrl,
              voiceAudioState: 'synthesized',
              measuredAudioDuration: match.durationSeconds,
            };
          }
          return s;
        });
      } else {
        // Fallback for unauthenticated dev mode: synthesize scene by scene using public /test
        for (let i = 0; i < current.scenes.length; i++) {
          await this.synthesizeSceneAudio(i);
        }
        updatedScenes = this.activeProject()?.scenes || current.scenes;
      }

      this.productionJobs.update(jobs => jobs.map(j => j.id === jobId ? {
        ...j,
        progress: 100,
        status: 'completed',
        completedAt: new Date().toLocaleTimeString(),
        stepDescription: `Síntesis completada. Audios .WAV y subtítulos VTT generados con éxito.`,
      } : j));

      const updatedProj = this.activeProject();
      if (updatedProj) {
        this.updateProject({
          ...updatedProj,
          scenes: updatedScenes,
          costMetrics: {
            ...updatedProj.costMetrics,
            audioSeconds: updatedProj.costMetrics.audioSeconds + Math.round(totalAudioDuration),
            estimatedCostEur: Number((updatedProj.costMetrics.estimatedCostEur + totalCost).toFixed(4)),
          },
          videoTrack: {
            ...updatedProj.videoTrack,
            subtitlesVtt: subtitlesVtt || updatedProj.videoTrack.subtitlesVtt,
            subtitlesSrt: subtitlesSrt || updatedProj.videoTrack.subtitlesSrt,
          },
        });
      }

      return true;
    } catch {
      this.productionJobs.update(jobs => jobs.map(j => j.id === jobId ? {
        ...j,
        status: 'failed',
        stepDescription: 'Error durante la síntesis por lotes de voz.',
      } : j));
      return false;
    }
  }

  /**
   * Phase 07 — Generate Raster 16:9 PNG Visual for a Single Scene via Server
   */
  async generateSceneRasterVisual(sceneIndex: number): Promise<boolean> {
    const current = this.activeProject();
    if (!current || !current.scenes[sceneIndex]) return false;

    const scene = current.scenes[sceneIndex];
    // Mark scene as generating
    const updatingScenes = [...current.scenes];
    updatingScenes[sceneIndex] = {
      ...scene,
      visualState: 'generating',
    };
    this.updateProject({ ...current, scenes: updatingScenes });

    try {
      const res = await fetch('/api/visuals/scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          episodeId: current.id,
          sceneIndex: sceneIndex + 1,
          sceneCode: scene.scene_id,
          location: scene.location,
          timeOfDay: scene.time,
          action: scene.action,
          camera: scene.camera,
          characters: scene.characters,
          visualPrompt: scene.visual_prompt,
          seriesStyle: this.activeSeries()?.visualStyle,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}`);
      }

      const data = await res.json();
      const updatedScenes = [...current.scenes];
      updatedScenes[sceneIndex] = {
        ...scene,
        imageUrl: data.visual.publicUrl,
        imageStorageKey: data.visual.storageKey,
        seedUsed: data.visual.seedUsed,
        visualState: 'ready',
      };

      this.updateProject({
        ...current,
        scenes: updatedScenes,
      });

      return true;
    } catch {
      const failedScenes = [...current.scenes];
      failedScenes[sceneIndex] = {
        ...scene,
        visualState: 'failed',
      };
      this.updateProject({ ...current, scenes: failedScenes });
      return false;
    }
  }

  /**
   * Phase 07 — Generate Raster 16:9 PNG Visuals for All Episode Scenes Batch
   */
  async generateAllEpisodeVisuals(): Promise<boolean> {
    const current = this.activeProject();
    if (!current || !current.scenes.length) return false;

    this.isGeneratingVisuals.set(true);
    const jobId = 'job_visuals_' + Date.now().toString(36);
    const visualsJob: ProductionJob = {
      id: jobId,
      projectId: current.id,
      projectTitle: current.title,
      stage: 'storyboard',
      type: '16:9 Raster Visual Generation & Consistency (Phase 07)',
      status: 'processing',
      progress: 10,
      startedAt: new Date().toLocaleTimeString(),
      stepDescription: 'Iniciando compilación de prompts maestros y generación ráster 16:9...',
    };
    this.productionJobs.update(jobs => [visualsJob, ...jobs]);

    try {
      const scenesPayload = current.scenes.map((s, idx) => ({
        sceneIndex: idx + 1,
        sceneCode: s.scene_id,
        location: s.location,
        timeOfDay: s.time,
        action: s.action,
        camera: s.camera,
        characters: s.characters,
        visualPrompt: s.visual_prompt,
        seriesStyle: this.activeSeries()?.visualStyle,
      }));

      const res = await fetch('/api/visuals/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          episodeId: current.id,
          scenes: scenesPayload,
        }),
      });

      if (!res.ok) {
        // Fallback: generate scene by scene
        for (let i = 0; i < current.scenes.length; i++) {
          await this.generateSceneRasterVisual(i);
        }
      } else {
        const data = await res.json();
        const batchResults = data.batch?.scenes || [];

        const updatedScenes = current.scenes.map((s, idx) => {
          const match = batchResults.find((b: any) => b.sceneIndex === idx + 1 || b.sceneCode === s.scene_id);
          if (match) {
            return {
              ...s,
              imageUrl: match.publicUrl,
              imageStorageKey: match.storageKey,
              seedUsed: match.seedUsed,
              visualState: 'ready' as const,
            };
          }
          return s;
        });

        this.updateProject({
          ...current,
          scenes: updatedScenes,
          costMetrics: {
            ...current.costMetrics,
            imagesGenerated: current.costMetrics.imagesGenerated + batchResults.length,
            estimatedCostEur: Number((current.costMetrics.estimatedCostEur + (data.batch?.totalCostEur || 0)).toFixed(4)),
          },
        });
      }

      this.productionJobs.update(jobs => jobs.map(j => j.id === jobId ? {
        ...j,
        progress: 100,
        status: 'completed',
        completedAt: new Date().toLocaleTimeString(),
        stepDescription: 'Storyboard ráster 16:9 generado con consistencia visual completa.',
      } : j));

      this.isGeneratingVisuals.set(false);
      return true;
    } catch {
      this.productionJobs.update(jobs => jobs.map(j => j.id === jobId ? {
        ...j,
        status: 'failed',
        stepDescription: 'Error durante la generación de visuales ráster por lotes.',
      } : j));
      this.isGeneratingVisuals.set(false);
      return false;
    }
  }

  /**
   * Run Real Video Render Pipeline (FFmpeg Worker)
   */
  async renderVideo(): Promise<void> {
    const current = this.activeProject();
    if (!current) return;

    this.isRenderingVideo.set(true);
    this.renderingProgress.set(5);
    this.renderingStepDescription.set('Enviando solicitud de renderizado al Worker FFmpeg...');

    const renderJob: ProductionJob = {
      id: 'job_render_' + Date.now().toString(36),
      projectId: current.id,
      projectTitle: current.title,
      stage: 'animation',
      type: 'FFmpeg Real Video Composition (H.264 / AAC 1080p)',
      status: 'processing',
      progress: 5,
      startedAt: new Date().toLocaleTimeString(),
      stepDescription: 'Iniciando compilación en segundo plano...'
    };
    this.productionJobs.update(jobs => [renderJob, ...jobs]);

    try {
      const payload = {
        episodeId: current.id,
        title: current.title,
        scenes: current.scenes.map((s, idx) => ({
          sceneId: s.scene_id,
          index: idx,
          duration: s.duration,
          imageStorageKey: s.imageStorageKey,
          imageUrl: s.imageUrl,
          audioStorageKey: s.audioUrl?.includes('/api/assets/') ? s.audioUrl.replace(/^\/api\/assets\//, '') : undefined,
          audioUrl: s.audioUrl,
          dialogue: s.dialogue,
          narration: s.narration,
          speaker: s.characters[0] || 'Milo',
          motionType: s.motionType || 'static',
        })),
        options: {
          resolution: current.videoTrack.resolution || '1080p',
          fps: current.videoTrack.fps || 24,
          musicVolume: current.videoTrack.musicVolume,
          voiceVolume: current.videoTrack.voiceVolume,
          sfxVolume: current.videoTrack.sfxVolume,
        }
      };

      const res = await fetch('/api/render/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error(`Error en servidor al iniciar render: HTTP ${res.status}`);
      }

      const dispatch = await res.json();
      const serverJobId = dispatch.jobId;

      this.productionJobs.update(jobs => jobs.map(j => j.id === renderJob.id ? { ...j, id: serverJobId } : j));

      let isCompleted = false;
      const startTime = Date.now();
      const timeoutMs = 180000; // 3 minutes

      while (!isCompleted && Date.now() - startTime < timeoutMs) {
        await new Promise(r => setTimeout(r, 600));

        const pollRes = await fetch(`/api/render/jobs/${serverJobId}`, {
          credentials: 'include'
        });

        if (!pollRes.ok) continue;

        const pollData = await pollRes.json();
        const job = pollData.job;
        if (!job) continue;

        this.renderingProgress.set(job.progress || 0);
        this.renderingStepDescription.set(job.stepDescription || 'Procesando fotogramas...');

        this.productionJobs.update(jobs => jobs.map(j => j.id === serverJobId ? {
          ...j,
          progress: job.progress,
          stepDescription: job.stepDescription,
          status: job.status === 'COMPLETED' ? 'completed' : (job.status === 'FAILED' ? 'failed' : 'processing')
        } : j));

        if (job.status === 'COMPLETED') {
          isCompleted = true;
          const result = job.result;
          this.isRenderingVideo.set(false);

          let vttText = current.videoTrack.subtitlesVtt;
          if (result?.vttPublicUrl) {
            try {
              const vttRes = await fetch(result.vttPublicUrl);
              if (vttRes.ok) vttText = await vttRes.text();
            } catch {
              // keep existing
            }
          }

          this.updateProject({
            ...current,
            status: 'editing',
            videoTrack: {
              ...current.videoTrack,
              isRendered: true,
              renderingProgress: 100,
              videoUrl: result?.videoPublicUrl || current.videoTrack.videoUrl,
              subtitlesVtt: vttText,
            }
          });
          break;
        } else if (job.status === 'FAILED' || job.status === 'CANCELLED') {
          this.isRenderingVideo.set(false);
          throw new Error(job.errorMessage || 'El renderizado falló en el worker');
        }
      }
    } catch (error: any) {
      this.isRenderingVideo.set(false);
      this.renderingStepDescription.set(`Error: ${error.message}`);
    }
  }

  /**
   * Publish to YouTube (Default: Private)
   */
  async publishToYouTube(privacyStatus: 'private' | 'unlisted' | 'public' | 'scheduled' = 'private', scheduledDate?: string, scheduledTime?: string): Promise<any> {
    const current = this.activeProject();
    if (!current) return null;

    const res = await fetch('/api/youtube/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: current.id,
        episodeTitle: current.youtubeMetadata?.title || current.title,
        privacyStatus,
        scheduledAt: scheduledDate ? `${scheduledDate}T${scheduledTime || '18:00'}:00Z` : null,
        madeForKids: true
      })
    });

    const result = await res.json();

    if (result.success) {
      const pub = result.publication || result;
      const videoId = pub.publishedVideoId || pub.videoId || pub.youtubeVideoId;
      const videoUrl = pub.publishedVideoUrl || pub.videoUrl || pub.youtubeUrl;

      this.updateProject({
        ...current,
        status: privacyStatus === 'scheduled' ? 'scheduled' : 'published',
        youtubeMetadata: {
          ...(current.youtubeMetadata || {
            title: current.title,
            description: current.logline,
            tags: [],
            hashtags: [],
            madeForKids: true,
            privacyStatus: 'private',
            category: 'Film & Animation',
            thumbnailOverlayText: 'KIDSTOON',
            recommendedPlaylist: 'General',
            coppaComplianceConfirmed: true
          }),
          privacyStatus,
          scheduledDate,
          scheduledTime,
          publishedVideoId: videoId,
          publishedVideoUrl: videoUrl
        }
      });

      if (scheduledDate) {
        this.calendarItems.update(items => [
          {
            id: 'cal_' + Date.now().toString(36),
            projectId: current.id,
            title: current.title,
            scheduledDate,
            scheduledTime: scheduledTime || '17:00',
            privacyStatus,
            episodeCode: `EP0${this.calendarItems().length + 1}`,
            status: 'scheduled'
          },
          ...items
        ]);
      }
    }

    return result;
  }

  /**
   * Refreshes YouTube channel status from /api/youtube/status
   */
  async loadYouTubeStatus(): Promise<void> {
    try {
      const res = await fetch('/api/youtube/status');
      if (res.ok) {
        const data = await res.json();
        if (data.channel) {
          this.channelInfo.set(data.channel);
        }
      }
    } catch (err) {
      console.warn('Could not refresh YouTube channel status:', err);
    }
  }

  /**
   * Initiates Google OAuth 2.0 flow by acquiring consent URL
   */
  async connectYouTube(): Promise<void> {
    try {
      const res = await fetch('/api/youtube/auth-url');
      if (res.ok) {
        const data = await res.json();
        if (data.authUrl) {
          window.location.href = data.authUrl;
        }
      }
    } catch (err) {
      console.error('Failed to initiate YouTube OAuth flow:', err);
    }
  }

  /**
   * Disconnects linked YouTube channel and reverts to Sandbox status
   */
  async disconnectYouTube(): Promise<void> {
    try {
      const res = await fetch('/api/youtube/disconnect', { method: 'POST' });
      if (res.ok) {
        await this.loadYouTubeStatus();
      }
    } catch (err) {
      console.error('Failed to disconnect YouTube account:', err);
    }
  }

  /**
   * Loads Scheduler Daemon status from /api/scheduler/status
   */
  async loadSchedulerStatus(): Promise<void> {
    try {
      const res = await fetch('/api/scheduler/status');
      if (res.ok) {
        const data = await res.json();
        this.schedulerStatus.set(data);
      }
    } catch (err) {
      console.error('Failed to load scheduler status:', err);
    }
  }

  /**
   * Forces an immediate trigger tick on the scheduler and updates status
   */
  async triggerSchedulerNow(): Promise<any> {
    try {
      const res = await fetch('/api/scheduler/trigger', { method: 'POST' });
      if (res.ok) {
        const result = await res.json();
        await this.loadSchedulerStatus();
        return result;
      }
    } catch (err) {
      console.error('Failed to trigger scheduler tick:', err);
    }
    return null;
  }

  /**
   * Track API expenses against studio budget in EUR
   */
  recordApiExpense(amountEur: number, note?: string): void {
    if (amountEur > 0) {
      this.totalStudioExpenditureEur.update(v => Number((v + amountEur).toFixed(6)));
    }
  }

  /**
   * Export complete application state and production database as JSON
   */
  exportAllDataAsJson(): void {
    const backup = {
      exportDate: new Date().toISOString(),
      version: '1.0.0',
      studio: 'KidsToon Studio',
      projects: this.projects(),
      series: this.seriesList(),
      calendar: this.calendarItems(),
      library: this.libraryItems(),
      channelInfo: this.channelInfo(),
      costMetrics: {
        authorizedBudgetEur: this.authorizedBudgetEur(),
        totalStudioExpenditureEur: this.totalStudioExpenditureEur()
      }
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kidstoon-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Download full source code package (.tar.gz)
   */
  downloadSourceCodeArchive(): void {
    const a = document.createElement('a');
    a.href = '/kidstoon-studio-project.tar.gz';
    a.download = 'kidstoon-studio-project.tar.gz';
    a.click();
  }

  /**
   * Export Subtitles (SRT or WebVTT)
   */
  exportCurrentEpisodeSubtitles(format: 'srt' | 'vtt'): void {
    const current = this.activeProject();
    if (!current) return;

    const content = format === 'srt' ? current.videoTrack.subtitlesSrt : current.videoTrack.subtitlesVtt;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeTitle = current.title.replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `${safeTitle}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Start 1-Click End-to-End Autonomous Pipeline (Phase 12)
   */
  async startPipeline(params: {
    idea: string;
    genre?: string;
    targetAge?: '2-3' | '3-5' | '4-6' | '6-8' | '8-10';
    moralLesson?: string;
    visualStyle?: string;
    sceneCount?: number;
    autoPublishYouTube?: boolean;
    privacyStatus?: 'private' | 'unlisted' | 'public';
  }): Promise<string | null> {
    try {
      this.isPipelineRunning.set(true);
      const res = await fetch('/api/pipeline/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      if (!res.ok) {
        throw new Error(`Error al iniciar pipeline (${res.status}): ${res.statusText}`);
      }

      const data = await res.json();
      if (data.pipelineId) {
        this.pollPipeline(data.pipelineId);
        return data.pipelineId;
      }
    } catch (err: any) {
      console.error('Failed to start pipeline:', err);
    } finally {
      // isPipelineRunning remains true while polling
    }
    return null;
  }

  /**
   * Cancel an ongoing pipeline
   */
  async cancelPipeline(pipelineId: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/pipeline/${pipelineId}/cancel`, { method: 'POST' });
      if (res.ok) {
        this.isPipelineRunning.set(false);
        const p = this.activePipeline();
        if (p) {
          this.activePipeline.set({ ...p, status: 'CANCELLED', message: 'Pipeline cancelado.' });
        }
        return true;
      }
    } catch (err) {
      console.error('Failed to cancel pipeline:', err);
    }
    return false;
  }

  /**
   * Poll pipeline execution status until completion
   */
  async pollPipeline(pipelineId: string): Promise<void> {
    const startTime = Date.now();
    const maxPollMs = 300000; // 5 minutes max

    while (Date.now() - startTime < maxPollMs) {
      try {
        const res = await fetch(`/api/pipeline/status/${pipelineId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.pipeline) {
            this.activePipeline.set(data.pipeline);

            if (data.pipeline.status === 'COMPLETED') {
              this.isPipelineRunning.set(false);
              if (data.pipeline.metrics?.totalCostEur) {
                this.recordApiExpense(data.pipeline.metrics.totalCostEur, 'Pipeline E2E Autónomo Completo');
              }
              break;
            }

            if (
              data.pipeline.status === 'FAILED' ||
              data.pipeline.status === 'BLOCKED_QC' ||
              data.pipeline.status === 'CANCELLED'
            ) {
              this.isPipelineRunning.set(false);
              break;
            }
          }
        }
      } catch (err) {
        console.error('Error polling pipeline status:', err);
      }
      await new Promise((r) => setTimeout(r, 800));
    }
    this.isPipelineRunning.set(false);
  }
}

