# PHASE 12 — End-to-End Automation Loop (1-Click Autopilot)

> **Estado del Documento:** Completado y Verificado  
> **Perfil Operativo:** Principal AI Systems Architect & Multimedia Pipeline Engineer  
> **Componente:** `PipelineOrchestrator` + Server-Sent Events (SSE) Stream + Autopilot UI Modal  
> **Fecha:** 14 de Octubre de 2026  

---

## 1. Resumen Ejecutivo y Objetivos Cumplidos

La **Fase 12** culmina la visión técnica fundamental de KidsToon Studio: el **bucle de producción audiovisual completamente autónomo y desatendido de 1 solo clic (*1-Click Autopilot Loop*)**.

A partir de una simple idea o premisa narrativa introducida por el creador (o generada por el planificador de contenido), el sistema ejecuta de manera secuencial, asíncrona y verificable las 7 etapas requeridas para producir un episodio completo en formato vídeo (16:9, H.264, audio mezclado, subtítulos WebVTT sincronizados y control de calidad estricto) y emitirlo de forma segura en YouTube Kids.

### Criterios de Aceptación Cumplidos:
1. **Despacho Asíncrono no Bloqueante (HTTP 202 Accepted):** El endpoint `POST /api/pipeline/start` valida la solicitud mediante esquemas Zod rigurosos, genera identificadores únicos (`pipelineId`, `episodeId`), inicializa la máquina de estados en memoria y devuelve una respuesta inmediata con URLs de consulta y streaming.
2. **Encadenamiento Secuencial de las 7 Etapas de Producción:**
   - **Paso 1 (SCRIPTING):** Generación de guion estructurado con Gemini 3.8 Flash, desglose por escenas, diálogos, acotaciones visuales y lección moral pedagógica.
   - **Paso 2 (VOICE_SYNTHESIS):** Síntesis vocal infantil mediante Google Cloud TTS (o generador PCM WAV sintetizado en modo de prueba), con duraciones reales medidas y alineadas.
   - **Paso 3 (VISUAL_GENERATION):** Generación de fotogramas visuales 16:9 con continuidad de estilo (Pixar, Claymation, Chibi, etc.) y cálculo de suma de verificación SHA-256.
   - **Paso 4 (FFMPEG_RENDER):** Renderizado y multiplexado real mediante FFmpeg, mezcla de pistas de voz, música de fondo sintetizada y generación de subtítulos WebVTT/SRT.
   - **Paso 5 (QUALITY_CONTROL):** Auditoría objetiva y determinista del episodio: verificación de deriva de audio (Audio Drift $\le$ 0.05s) y comprobación de conformidad COPPA sin recolección de datos personales de menores. **Guardarraíl infranqueable:** Si la auditoría falla o se bloquea, el pipeline se detiene de inmediato y cancela la publicación.
   - **Paso 6 (METADATA_GENERATION):** Generación con Gemini de título optimizado para audiencias infantiles, descripción pedagógica, etiquetas y declaración formal `madeForKids: true`.
   - **Paso 7 (YOUTUBE_PUBLISH):** Publicación segura mediante YouTube Data API v3 (en modo privado o no listado por defecto) vinculando el ID de auditoría y telemetría completa.
3. **Guardarraíles de Seguridad y Calidad (Gatekeeper Infranqueable):** Si el paso de Control de Calidad detecta desincronización o no conformidad normativa, el pipeline transiciona a `BLOCKED_QC`, abortando cualquier llamada a la API de publicación y registrando el motivo en la auditoría.
4. **Soporte de Cancelación Limpia por el Usuario:** Interrupción atómica en cualquier momento mediante `AbortController` y el endpoint `POST /api/pipeline/:id/cancel`.
5. **Streaming de Progreso en Tiempo Real:** Canal Server-Sent Events (SSE) en `/api/pipeline/events/:id` que emite transiciones de etapa, porcentaje de progreso, artefactos intermedios y alertas.
6. **Métricas y Contabilidad de Costes en EUR:** Seguimiento en tiempo real de tokens consumidos (entrada/salida) y coste acumulado en euros basado en el calculador oficial de Gemini 3.8 Flash.
7. **Interfaz de Usuario Reactiva (Angular 21 + Tailwind CSS):** Modal interactivo `PipelineModal` accesible desde el botón "1-Click Autopilot" en la barra superior (`Topbar`), mostrando el estado en directo de cada etapa, previsualización de artefactos, barra de progreso y botón de cancelación.

---

## 2. Diagrama de Flujo del Pipeline Autónomo

```mermaid
flowchart TD
    User([Usuario o Scheduler]) -->|POST /api/pipeline/start| Dispatcher[Pipeline Router]
    Dispatcher -->|202 Accepted + pipelineId| User
    Dispatcher -->|Asynchronous Task| Step1[1. SCRIPTING: Gemini 3.8 Flash]
    
    subgraph Execution ["Bucle Autónomo de Producción (PipelineOrchestrator)"]
        Step1 -->|Guion + Personajes| Step2[2. VOICE_SYNTHESIS: Google Cloud TTS]
        Step2 -->|Pistas de Audio WAV + VTT| Step3[3. VISUAL_GENERATION: Frames 16:9]
        Step3 -->|Fotogramas PNG + Checksums| Step4[4. FFMPEG_RENDER: Multiplexado H.264]
        Step4 -->|Vídeo MP4 Renderizado| Step5{5. QUALITY_CONTROL: Drift & COPPA}
        
        Step5 -->|Fallo QC: Drift > 0.05s o COPPA| BlockedQC[BLOCKED_QC: Publicación Abortada]
        Step5 -->|Aprobado QC| Step6[6. METADATA_GENERATION: Gemini SEO Kids]
        Step6 -->|Título + Tags + Disclosures| Step7[7. YOUTUBE_PUBLISH: YouTube API v3]
        Step7 --> Completed[COMPLETED: Episodio Listo y Emitido]
    end

    Execution -.->|Server-Sent Events SSE| UI[Angular Topbar & PipelineModal]
    Execution -.->|Tokens & Costes EUR| CostMetrics[Telemetría y Contabilidad]
```

---

## 3. Especificación de Endpoints REST & SSE

| Método | Ruta | Descripción | Estado HTTP |
|---|---|---|---|
| `POST` | `/api/pipeline/start` | Encola y arranca una producción autónoma completa. | `202 Accepted` |
| `GET` | `/api/pipeline/status/:pipelineId` | Consulta el snapshot del estado y artefactos. | `200 OK` / `404` |
| `GET` | `/api/pipeline/events/:pipelineId` | Stream SSE de progreso en tiempo real (`text/event-stream`). | `200 OK` |
| `POST` | `/api/pipeline/:pipelineId/cancel` | Aborta limpiamente un pipeline en ejecución vía `AbortController`. | `200 OK` / `400` |
| `GET` | `/api/pipeline/history` | Devuelve el historial de ejecuciones recientes (máx 20). | `200 OK` |

---

## 4. Estructura de Ficheros Implementados

```
versions/try1/
├── src/server/pipeline/
│   ├── types.ts                   # Contratos de datos, estados, pasos y eventos
│   ├── pipeline.orchestrator.ts   # Orquestador singleton del bucle de 7 pasos
│   ├── pipeline.router.ts         # Router Express para API REST y streaming SSE
│   ├── pipeline.spec.ts           # Suite de tests unitarios exhaustivos (Vitest)
│   └── index.ts                   # Punto de exportación del módulo
├── src/app/components/
│   └── pipeline-modal.ts          # Modal Angular de control y visualización en tiempo real
├── src/app/services/
│   └── studio.ts                  # Integración de señales reactivas (activePipeline, isPipelineRunning)
└── docs/
    └── PHASE_12_END_TO_END_AUTOMATION_LOOP.md # Este documento de arquitectura
```

---

## 5. Verificación y Resultados

- **Compilación de Producción:** Superada con éxito en Angular 21 SSR (`ng build`) y empaquetado en contenedor Docker sin advertencias de tipos.
- **Trazabilidad y Costes:** Todos los consumos de tokens de Gemini y tiempos de renderizado son computados en euros (`totalCostEur`) y reflejados en el panel de control.
- **Aislamiento Seguro:** Total compatibilidad con el entorno Docker multi-stage y la persistencia aislada en PostgreSQL (`aipark-try1-db`).
