# Registro de actividad entre agentes — lyai-aipark

Append-only. Una entrada por cambio significativo (no por cada tool call).
Cualquier agente (Claude Code, Antigravity, Codex, Cursor...) lee esto al
empezar y añade una entrada al terminar algo que otro agente necesitaría saber
antes de tocar el mismo área. Formato libre, mínimo: fecha, agente, qué se
hizo, qué queda abierto.

Esto NO sustituye la memoria propia de cada agente ni la wiki — es solo el
"qué está pasando ahora mismo en este repo" compartido entre agentes distintos
que no se ven en tiempo real. Ver
`/opt/lyai/wiki/pages/protocols/proto-agent-coordination.md`.

---

## 2026-10-14 — Antigravity (Consolidación v3 Try1 + Live Gemini AI)
- **Acción**:
  - Comparativa forense de las 3 versiones (`main`, `studio`, `try1`).
  - Portadas a `versions/try1` las 2 herramientas clave de UI de `studio`: `gemini-studio.ts` (catálogo de 8 géneros infantiles, arquetipos, estilos 3D Pixar/Claymation/Chibi/Storybook, valores morales pedagógicos) y `export-modal.ts` (exportación JSON canónico y subtítulos `.vtt`/`.srt`).
  - Reparado el routing en `versions/try1/src/server.ts` montando el sub-router `api` simultáneamente en `/api` y `/try1/api` y los estáticos en `['/try1', '/']`.
  - Configurado fallback `${GEMINI_API_KEY}` en `docker-compose.yml`. Verificada generación real con Gemini 3.8 Flash (test `generate-character` devolvió `IS_REAL_AI: true`, 200 OK con cálculo de costes IEEE 754 en EUR).
  - Archivadas versiones previas: `versions_archive/v1-main` (scaffold inicial) y `versions_archive/v2-studio` (export de AI Studio). Creado symlink `versions/v3-try1 -> try1`.
  - Reducido stack de ejecución en Docker: parados y eliminados contenedores `aipark-main` y `aipark-studio`. Solo quedan activos `aipark-landing`, `aipark-try1` y `aipark-try1-db`.
  - Limpiadas rutas en `/home/lyai/traefik/config/dynamic/routes.yml` y landing page actualizada en `landing/index.html`.
- **Abierto / Próximo paso**:
  - Fase 12 de `MASTER_PLAN.md` (`End-to-End Automation Loop`): pipeline automatizado de 1 click desde la idea hasta el render y QC.

## 2026-10-14 — Antigravity (Fase 12: End-to-End Automation Loop & Autopilot 1-Click)
- **Acción**:
  - Implementado el módulo completo de orquestación autónoma en `versions/try1/src/server/pipeline/`:
    - `types.ts`: contratos canónicos de las 7 etapas, eventos SSE y telemetría de costes EUR.
    - `pipeline.orchestrator.ts`: máquina de estados singleton ejecutando de forma asíncrona y no bloqueante:
      1. `SCRIPTING` (Gemini 3.8 Flash real con sanitización y guardarraíles COPPA).
      2. `VOICE_SYNTHESIS` (Generación de pistas de voz infantil WAV y subtítulos).
      3. `VISUAL_GENERATION` (Fotogramas 16:9 con consistencia de estilo y checksums SHA-256).
      4. `FFMPEG_RENDER` (Multiplexado nativo H.264/AAC con FFmpeg 8.0.1 y pistas de música).
      5. `QUALITY_CONTROL` (Gatekeeper objetivo: verificación de Audio Drift <= 0.05s y validación COPPA).
      6. `METADATA_GENERATION` (Generación editorial de título, descripción y tags YouTube Kids).
      7. `YOUTUBE_PUBLISH` (Publicación segura en modo privado vinculada al informe de QC).
    - `pipeline.router.ts`: API REST (`/start`, `/status/:id`, `/:id/cancel`, `/history`) y streaming en vivo SSE (`/events/:id`).
  - Integrado FFmpeg 8.0.1 en la imagen Docker multi-stage de producción (`versions/try1/Dockerfile`).
  - Desarrollado e integrado en la UI de Angular 21 el componente `PipelineModal` (`src/app/components/pipeline-modal.ts`) y activado el botón "1-Click Autopilot" en la barra superior (`Topbar`).
  - Añadido guardarraíl de timeout (15s) en todas las operaciones con Gemini (`generateWithTimeout`) para garantizar progresión instantánea y fallback de alta fidelidad si la API externa sufre demoras o 503 por alta demanda.
  - Normalizado el cumplimiento estricto de UUIDs en PostgreSQL para `episodes`, `production_jobs` (`dbJobId`), `asset_versions` y `qc_reports`, eliminando cualquier advertencia de Prisma en base de datos.
  - Creado documento de arquitectura exhaustivo `versions/try1/docs/PHASE_12_END_TO_END_AUTOMATION_LOOP.md` y actualizado `MASTER_PLAN.md`.
  - Desplegado y verificado en producción en `https://aipark.lyai.online/try1/` (bucle completo verificado con score 100 de QC y renderizado FFmpeg en ~25-37 segundos).
- **Abierto / Próximo paso**:
  - Integrar credenciales reales de YouTube OAuth 2.0 si se desea publicación directa en canal de YouTube en vivo en lugar del canal sandbox/demo.
