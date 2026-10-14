import { Injectable, inject, signal } from '@angular/core';
import { Studio } from './studio';
import { VisualGenerator } from './visual-generator';
import {
  Character,
  KidsCharacterGenerationParams,
  KidsGenreOption,
  KidsGenreStoryParams,
  KidsGenreType,
  KidsMoralValue,
  KidsTargetAge,
  NarrativeStructureType,
  Scene,
  StoryGenerationResponse
} from '../models/studio.models';

@Injectable({
  providedIn: 'root'
})
export class GeminiStudio {
  private studio = inject(Studio);
  private visualGen = inject(VisualGenerator);

  // Reactive state signals for asynchronous Gemini generations
  isGeneratingStory = signal<boolean>(false);
  isGeneratingCharacter = signal<boolean>(false);
  lastError = signal<string | null>(null);
  lastGeneratedStoryTitle = signal<string | null>(null);

  /**
   * Catalog of child narrative genres with age suitability and default tone
   */
  readonly kidsGenres: KidsGenreOption[] = [
    {
      id: 'forest-adventure',
      label: 'Aventura en la Naturaleza & Bosque',
      icon: 'forest',
      description: 'Exploración al aire libre, amistad entre animales del bosque, curiosidad y trabajo en equipo.',
      recommendedAge: '4-6',
      defaultTone: 'Alegre, curioso y reconfortante'
    },
    {
      id: 'science-discovery',
      label: 'Ciencia & Pequeños Inventores',
      icon: 'biotech',
      description: 'Experimentos divertidos, preguntas curiosas (¿por qué llueve? ¿cómo vuelan las aves?) y pensamiento lógico.',
      recommendedAge: '7-9',
      defaultTone: 'Fascinante, dinámico y pedagógico'
    },
    {
      id: 'bedtime-calm',
      label: 'Cuentos para Dormir & Relajación',
      icon: 'bedtime',
      description: 'Ritmo suave, atmósferas acogedoras, luciérnagas y música de cuna para calmar antes del sueño.',
      recommendedAge: '2-3',
      defaultTone: 'Tranquilizador, tierno y pausado'
    },
    {
      id: 'music-rhyme',
      label: 'Musical & Rimas Divertidas',
      icon: 'music_note',
      description: 'Estructura repetitiva en verso, canciones cortas memorables y patrones rítmicos para cantar juntos.',
      recommendedAge: '2-3',
      defaultTone: 'Festivo, rítmico y muy interactivo'
    },
    {
      id: 'everyday-mystery',
      label: 'Pequeños Detectives & Misterio',
      icon: 'search',
      description: 'Resolver pistas cotidianas (¿dónde está el peluche? ¿de quién son estas huellas?) sin elementos de miedo.',
      recommendedAge: '4-6',
      defaultTone: 'Intrigante, divertido y empoderador'
    },
    {
      id: 'fantasy-magic',
      label: 'Fantasía Dulce & Criaturas Mágicas',
      icon: 'auto_awesome',
      description: 'Dragones tiernos, estrellas parlantes, arcoíris y reinos de ensueño con moralejas humanas.',
      recommendedAge: '4-6',
      defaultTone: 'Mágico, deslumbrante y poético'
    },
    {
      id: 'healthy-habits',
      label: 'Hábitos Saludables & Rutinas',
      icon: 'sentiment_very_satisfied',
      description: 'Lavarse los dientes, recoger los juguetes, comer fruta de colores y hacer amigos en el cole.',
      recommendedAge: '2-3',
      defaultTone: 'Animado, positivo y motivador'
    },
    {
      id: 'slapstick-comedy',
      label: 'Comedia Slapstick & Humor Sano',
      icon: 'theater_comedy',
      description: 'Tropiezos tiernos, confusión cómica inofensiva y risas compartidas sin agresión.',
      recommendedAge: '4-6',
      defaultTone: 'Desenfadado, enérgico y muy cómico'
    }
  ];

  /**
   * Predefined narrative structures tailored for children
   */
  readonly narrativeStructures: { id: NarrativeStructureType; label: string; desc: string }[] = [
    {
      id: 'classic-3-acts',
      label: 'Estructura Clásica de 3 Actos',
      desc: 'Planteamiento del deseo, obstáculo/conflicto divertido y desenlace reconfortante.'
    },
    {
      id: 'cause-effect-rhythm',
      label: 'Causa & Efecto Rítmico (Preescolar)',
      desc: 'Cada acción del personaje desencadena una reacción visual encadenada.'
    },
    {
      id: 'scavenger-hunt',
      label: 'Búsqueda del Tesoro & Pistas',
      desc: 'Superación secuencial de 3 pruebas o acertijos hasta encontrar la sorpresa.'
    },
    {
      id: 'team-problem-solving',
      label: 'Resolución Cooperativa de Problemas',
      desc: 'Un desafío que ningún personaje puede resolver solo, pero que logran juntos.'
    },
    {
      id: 'cumulative-tale',
      label: 'Cuento Acumulativo Repetitivo',
      desc: 'Patrón rítmico donde se van sumando personajes o elementos que los niños corean.'
    }
  ];

  /**
   * Predefined core moral values and pedagogical competencies
   */
  readonly moralValues: { id: KidsMoralValue; label: string; desc: string }[] = [
    {
      id: 'empathy-sharing',
      label: 'Empatía & Compartir',
      desc: 'Ponerse en el lugar del amigo y descubrir que la diversión se multiplica compartiendo.'
    },
    {
      id: 'patience-effort',
      label: 'Paciencia & Esfuerzo',
      desc: 'Entender que aprender algo nuevo lleva tiempo y que equivocarse es parte del juego.'
    },
    {
      id: 'scientific-curiosity',
      label: 'Curiosidad & Observación',
      desc: 'Hacerse preguntas sobre el entorno, experimentar y respetar la verdad.'
    },
    {
      id: 'overcoming-fear',
      label: 'Superación de Pequeños Miedos',
      desc: 'Afrontar la oscuridad, ruidos desconocidos o la timidez con apoyo cariñoso.'
    },
    {
      id: 'environmental-care',
      label: 'Cuidado de la Naturaleza',
      desc: 'Respeto por las plantas, animales del bosque, el agua y el reciclaje.'
    },
    {
      id: 'honesty-kindness',
      label: 'Honestidad & Bondad',
      desc: 'Decir la verdad con cariño y valorar los actos desinteresados de ayuda.'
    }
  ];

  /**
   * Character archetypes designed for children's shows
   */
  readonly characterArchetypes = [
    {
      id: 'curious-leader',
      label: 'Protagonista Curioso & Valiente',
      desc: 'El corazón aventurero que da el primer paso y propone las expediciones.',
      icon: 'explore'
    },
    {
      id: 'comic-relief',
      label: 'Compañero Gracioso & Entusiasta',
      desc: 'Un poco torpe y comilón, pero siempre leal y con ocurrencias geniales.',
      icon: 'sentiment_very_satisfied'
    },
    {
      id: 'gentle-mentor',
      label: 'Pequeño Sabio & Consejero',
      desc: 'Observador, amante de los libros y la naturaleza, aporta calma e ingenio.',
      icon: 'auto_stories'
    },
    {
      id: 'shy-inventor',
      label: 'Amigo Tímido pero Ingenioso',
      desc: 'De voz suave, pero con una inventiva asombrosa para fabricar soluciones.',
      icon: 'handyman'
    },
    {
      id: 'loyal-pet',
      label: 'Mascota o Criatura Fantástica',
      desc: 'No habla pero se expresa con gestos expresivos, lealtad y ternura pura.',
      icon: 'pets'
    }
  ];

  /**
   * Common animal/creature species for kids cartoons
   */
  readonly commonSpecies = [
    'Zorro rojo',
    'Liebre saltarina',
    'Búho sabio',
    'Oso panda curioso',
    'Cachorro de perro leal',
    'Gatito juguetón',
    'Robot amigable',
    'Ardilla inventora',
    'Dinosaurio bebé herbívoro',
    'Nutria nadadora',
    'Erizo suave',
    'Niña exploradora humana'
  ];

  /**
   * Pre-selected 3D visual styles for children's animation
   */
  readonly visualStyles = [
    {
      id: 'pixar-3d',
      label: '3D Cartoon Estilo Pixar / Illumination',
      desc: 'Pelaje aterciopelado, grandes ojos avellana o zafiro, siluetas redondeadas e iluminación cálida de estudio.'
    },
    {
      id: 'claymation-3d',
      label: 'Claymation / Plastilina 3D Suave',
      desc: 'Textura táctil artesanal, huellas dactilares sutiles, volúmenes acolchados y aspecto cálido artesanal.'
    },
    {
      id: 'chibi-kawaii',
      label: 'Chibi / Kawaii 3D Estilizado',
      desc: 'Cabeza grande proporción 1:2, mejillas sonrosadas, extremidades pequeñas y estética ultra-tierna.'
    },
    {
      id: 'storybook-3d',
      label: 'Cuento Ilustrado 3D (Textura Acuarela)',
      desc: 'Pinceladas pictóricas combinadas con volumen tridimensional suave tipo literatura infantil moderna.'
    }
  ];

  /**
   * Available personality traits for selection
   */
  readonly personalityTraitOptions = [
    'Curioso e indagador',
    'Empático y protector',
    'Optimista inquebrantable',
    'Amante de los inventos',
    'Un poco despistado pero genial',
    'Risueño y juguetón',
    'Paciente y reflexivo',
    'Gran narrador de historias',
    'Valiente explorador',
    'Tímido con gran corazón',
    'Amante de la música',
    'Comilón de galletas de avena'
  ];

  /**
   * Generates a complete structured kids narrative using Gemini 3.8 Flash
   * based on selected children's genre parameters
   */
  async generateKidsStructuredStory(params: KidsGenreStoryParams): Promise<boolean> {
    const project = this.studio.activeProject();
    if (!project) {
      this.lastError.set('No hay un proyecto activo seleccionado en el estudio.');
      return false;
    }

    // Strict API Cost Authorization: estimate ~0.015 EUR for Gemini 3.8 Flash screenplay
    const authorized = await this.studio.promptCostAuthorization(
      0.015,
      `Generar guion estructurado con Gemini 3.8 Flash (Género: ${params.genre}, Edad: ${params.targetAge})`
    );
    if (!authorized) {
      return false;
    }

    this.isGeneratingStory.set(true);
    this.lastError.set(null);

    try {
      const response = await fetch('/api/generate-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: params.episodeIdea || project.idea || project.title,
          title: project.title,
          genre: params.genre,
          targetAge: params.targetAge,
          narrativeStructure: params.narrativeStructure,
          moralValue: params.moralValue,
          language: params.language || project.language || 'Spanish',
          duration: params.targetDurationSeconds ? `${params.targetDurationSeconds}s` : project.durationCategory,
          educationalObjective: params.moralValue,
          tone: params.tone,
          numberOfScenes: params.numberOfScenes || 4,
          visualStyle: params.visualStyle || '3D Cartoon Pixar/Illumination'
        })
      });

      if (!response.ok) {
        throw new Error(`Error en el servidor de IA (${response.status}): ${response.statusText}`);
      }

      const data: StoryGenerationResponse = await response.json();
      if (!data.success || !data.story) {
        throw new Error(data.error || 'La respuesta de la IA no contiene una historia válida.');
      }

      const generated = data.story;

      // Map generated scenes into typed Studio Scene objects with visual SVG and timing
      const mappedScenes: Scene[] = (generated.scenes || []).map((s: any, idx: number) => {
        const sceneId = s.scene_id || `SCENE_0${idx + 1}`;
        const locationName = s.location || 'Escenario del Bosque';
        const actionDesc = s.action || 'Acción de la escena infantil';
        const charactersInScene = Array.isArray(s.characters) ? s.characters : ['Milo'];

        return {
          id: 'sc_' + Date.now().toString(36) + '_' + idx,
          scene_id: sceneId,
          location: locationName,
          time: s.time || 'Día soleado',
          characters: charactersInScene,
          action: actionDesc,
          camera: s.camera || 'Plano general medio con suave movimiento de cámara',
          dialogue: s.dialogue || '',
          narration: s.narration || '',
          sound_effects: s.sound_effects || 'Ambiente natural y efectos de sonido cómicos suaves',
          music: s.music || 'Música instrumental alegre de xilófono y cuerdas',
          duration: typeof s.duration === 'number' ? s.duration : 15,
          visual_prompt: s.visual_prompt || `${locationName}, ${actionDesc}, 3D cartoon style Pixar`,
          visualSvg: this.visualGen.generateSceneSvg(idx + 1, s.action || locationName, locationName, s.time || 'Mañana soleada'),
          motionType: (idx % 2 === 0 ? 'pan-right' : 'zoom-in')
        };
      });

      // Map generated characters or maintain existing ones if coherent
      const mappedCharacters: Character[] = (generated.characters || []).map((c: any, idx: number) => {
        const charName = c.name || `Personaje_${idx + 1}`;
        const charSpecies = c.species || 'Animal del bosque';
        const colorPalette = Array.isArray(c.colorPalette) && c.colorPalette.length > 0
          ? c.colorPalette
          : ['#EA580C', '#FEF3C7', '#65A30D', '#3B82F6'];

        return {
          id: 'char_' + Date.now().toString(36) + '_' + idx,
          name: charName,
          species: charSpecies,
          personality: c.personality || 'Alegre, bondadoso y curioso',
          age: c.age || '5 años',
          colorPalette,
          clothing: c.clothing || 'Prenda identificativa colorida',
          visualFeatures: c.visualFeatures || 'Pelaje suave, grandes ojos expresivos, proporciones tiernas 1:2',
          voiceProfile: {
            voiceType: typeof c.voiceProfile === 'string' ? c.voiceProfile : (c.voiceProfile?.voiceType || 'Infantil cálido'),
            pitch: 1.05,
            speed: 0.95,
            timbre: 'Claro y expresivo'
          },
          visualConsistencyPrompt: c.visualConsistencyPrompt || `Cute 3D cartoon ${charSpecies.toLowerCase()}, Pixar aesthetic, consistent character turnaround.`,
          masterPrompt: c.masterPrompt || `Master 3D sheet for ${charName}: 8k resolution, stylized cartoon textures, soft studio lighting.`,
          avatarSvg: this.visualGen.generateCharacterSvg(charName, charSpecies)
        };
      });

      // Map age to valid Project targetAge
      const safeTargetAge: '2-4' | '4-6' | '6-8' | '8-10' | '10-12' =
        params.targetAge === '2-3' ? '2-4' :
        (params.targetAge === '7-9' ? '6-8' :
        (params.targetAge === '10-12' ? '10-12' : '4-6'));

      // Update the active project with the structured story
      const updatedProject = {
        ...project,
        title: generated.title || project.title,
        logline: generated.logline || project.logline,
        targetAge: safeTargetAge,
        educationalObjective: generated.educational_objective || project.educationalObjective,
        moral: generated.moral || project.moral,
        ending: generated.ending || project.ending,
        scenes: mappedScenes.length > 0 ? mappedScenes : project.scenes,
        characters: mappedCharacters.length > 0 ? mappedCharacters : project.characters
      };

      this.studio.updateProject(updatedProject);
      this.lastGeneratedStoryTitle.set(updatedProject.title);

      // Record API expenditure if real AI metrics are returned
      if (data.metrics?.costEur) {
        this.studio.recordApiExpense(
          data.metrics.costEur,
          `Guion Género "${params.genre}" (${data.metrics.inputTokens + data.metrics.outputTokens} tokens)`
        );
      }

      return true;
    } catch (err: any) {
      console.error('Error in generateKidsStructuredStory:', err);
      this.lastError.set(err.message || 'Error al conectar con la API de Gemini');
      return false;
    } finally {
      this.isGeneratingStory.set(false);
    }
  }

  /**
   * Generates a complete children's character profile using Gemini 3.8 Flash
   * (Name, personality traits, and 3D visual style consistency)
   */
  async generateKidsCharacterProfile(params: KidsCharacterGenerationParams): Promise<Character | null> {
    const project = this.studio.activeProject();
    if (!project) {
      this.lastError.set('No hay un proyecto activo seleccionado para vincular el personaje.');
      return null;
    }

    // Strict API Cost Authorization: ~0.005 EUR
    const authorized = await this.studio.promptCostAuthorization(
      0.005,
      `Diseñar perfil de personaje con Gemini 3.8 Flash (${params.archetype} - ${params.species})`
    );
    if (!authorized) {
      return null;
    }

    this.isGeneratingCharacter.set(true);
    this.lastError.set(null);

    try {
      const response = await fetch('/api/generate-character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: params.name,
          species: params.species,
          archetype: params.archetype,
          personalityTraits: params.personalityTraits,
          visualStyle: params.visualStyle,
          age: params.age || '5 años',
          colorDominant: params.colorDominant,
          roleInStory: params.roleInStory,
          storyContext: params.storyContext || project.logline
        })
      });

      if (!response.ok) {
        throw new Error(`Error en el servidor de personajes (${response.status}): ${response.statusText}`);
      }

      const data = await response.json();
      if (!data.success || !data.character) {
        throw new Error(data.error || 'La respuesta no contiene datos de personaje.');
      }

      const c = data.character;
      const characterId = 'char_' + Date.now().toString(36);
      const colorPalette = Array.isArray(c.colorPalette) && c.colorPalette.length > 0
        ? c.colorPalette
        : ['#EA580C', '#FEF3C7', '#65A30D', '#3B82F6'];

      const newCharacter: Character = {
        id: characterId,
        name: c.name || params.name || 'Personaje Nuevo',
        species: c.species || params.species || 'Animal animado',
        personality: c.personality || (params.personalityTraits ? params.personalityTraits.join(', ') : 'Curioso y amigable'),
        age: c.age || params.age || '5 años',
        colorPalette,
        clothing: c.clothing || 'Ropa infantil icónica y colorida',
        visualFeatures: c.visualFeatures || 'Pelaje suave, grandes ojos expresivos, proporciones estilizadas 3D',
        voiceProfile: {
          voiceType: c.voiceProfile?.voiceType || 'Infantil alegre',
          pitch: c.voiceProfile?.pitch || 1.05,
          speed: c.voiceProfile?.speed || 0.95,
          timbre: c.voiceProfile?.timbre || 'Cálido y divertido'
        },
        visualConsistencyPrompt: c.visualConsistencyPrompt || `Cute 3D cartoon ${c.name} the ${c.species}, consistent turnaround model.`,
        masterPrompt: c.masterPrompt || `Master 3D character asset: ${c.name}, 8k render, Pixar aesthetic.`,
        tagline: c.tagline || '¡Listo para aprender jugando!',
        turnaroundNotes: c.turnaroundNotes || 'Mantener proporciones faciales suaves.',
        avatarSvg: this.visualGen.generateCharacterSvg(c.name || 'Heroe', c.species || 'Animal')
      };

      // Automatically add to active project's character bible
      this.studio.updateProject({
        ...project,
        characters: [...project.characters, newCharacter]
      });

      // Record API expense
      if (data.metrics?.costEur) {
        this.studio.recordApiExpense(
          data.metrics.costEur,
          `Ficha de Personaje: "${newCharacter.name}" (${newCharacter.species})`
        );
      }

      return newCharacter;
    } catch (err: any) {
      console.error('Error in generateKidsCharacterProfile:', err);
      this.lastError.set(err.message || 'Error al generar el perfil del personaje con Gemini.');
      return null;
    } finally {
      this.isGeneratingCharacter.set(false);
    }
  }
}
