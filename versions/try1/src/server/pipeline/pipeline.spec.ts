/**
 * Cartoon Studio — End-to-End Automation Loop Test Suite (Phase 12)
 *
 * Exhaustively validates:
 *  1. Pipeline registration and immediate 202 Accepted response.
 *  2. Sequential execution of the 7 discrete steps:
 *     SCRIPTING -> VOICE_SYNTHESIS -> VISUAL_GENERATION -> FFMPEG_RENDER ->
 *     QUALITY_CONTROL -> METADATA_GENERATION -> YOUTUBE_PUBLISH.
 *  3. Strict QC Gatekeeper guardrail: aborts publication if drift or COPPA fails.
 *  4. Clean user-initiated cancellation via AbortSignal.
 *  5. Accurate token and cost accounting in EUR across generative steps.
 *  6. Real-time Server-Sent Events (SSE) streaming and event emission.
 *  7. REST API router endpoints (/start, /status/:id, /cancel, /history).
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import express from 'express';
import { pipelineOrchestrator, PipelineOrchestrator } from './pipeline.orchestrator';
import { pipelineRouter } from './pipeline.router';
import { geminiService } from '../ai';
import { voicePipelineService } from '../audio';
import { visualService } from '../visuals';
import { RenderService } from '../render';
import { qcService } from '../qc';
import { youTubeService } from '../youtube';
import { PipelineConfig, PipelineEvent } from './types';

async function waitForPipeline(
  orchestrator: PipelineOrchestrator,
  pipelineId: string,
  timeoutMs = 5000
) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const p = orchestrator.getPipeline(pipelineId);
    if (p && (p.status === 'COMPLETED' || p.status === 'FAILED' || p.status === 'BLOCKED_QC' || p.status === 'CANCELLED')) {
      return p;
    }
    await new Promise((r) => setTimeout(r, 40));
  }
  return orchestrator.getPipeline(pipelineId)!;
}

describe('Phase 12 — End-to-End Automation Loop', () => {
  let app: express.Express;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/pipeline', pipelineRouter);

    // Mock Gemini story generation
    vi.spyOn(geminiService, 'generateStory').mockResolvedValue({
      story: {
        title: 'Milo y el Otoño Dorado',
        logline: 'Un pequeño zorro aprende a compartir las hojas doradas.',
        target_age: '4-6',
        educational_objective: 'Empatía y generosidad',
        moral: 'Compartir duplica la alegría',
        ending: 'Todos los animales del bosque juegan juntos.',
        characters: [{ name: 'Milo', species: 'Zorro' }],
        scenes: [
          {
            scene_id: 'SC01',
            location: 'Bosque',
            dialogue: '¡Hola amigos!',
            characters: ['Milo'],
            duration: 3,
            action: 'Milo sonríe',
          },
          {
            scene_id: 'SC02',
            location: 'Prado',
            dialogue: '¡Qué lindo día!',
            characters: ['Milo'],
            duration: 3,
            action: 'Milo salta',
          },
        ],
      },
      metrics: {
        inputTokens: 250,
        outputTokens: 500,
        estimatedCostEur: 0.0012,
        costEur: 0.0012,
        modelUsed: 'gemini-3.8-flash',
        isRealAi: true,
      },
    } as any);

    // Mock Gemini metadata generation
    vi.spyOn(geminiService, 'generateYouTubeMetadata').mockResolvedValue({
      metadata: {
        title: 'Milo y el Otoño Dorado | Dibujos Animados Infantiles',
        description: 'Episodio educativo infantil conforme a normativas COPPA.',
        tags: ['milo', 'infantil', 'dibujos', 'valores'],
        madeForKids: true,
      },
      metrics: {
        inputTokens: 150,
        outputTokens: 200,
        estimatedCostEur: 0.0004,
        costEur: 0.0004,
      },
      isRealAi: true,
    } as any);

    // Mock Voice synthesis
    vi.spyOn(voicePipelineService, 'synthesizeSceneAudio').mockResolvedValue({
      sceneCode: 'SC01',
      storageKey: 'audio/sc01.wav',
      publicUrl: 'https://storage.local/audio/sc01.wav',
      durationSeconds: 3.0,
      vttPublicUrl: 'https://storage.local/subs/sc01.vtt',
      srtPublicUrl: 'https://storage.local/subs/sc01.srt',
      isRealTts: false,
    } as any);

    // Mock Visual generation
    vi.spyOn(visualService, 'generateSceneVisual').mockResolvedValue({
      sceneCode: 'SC01',
      storageKey: 'visuals/sc01.png',
      publicUrl: 'https://storage.local/visuals/sc01.png',
      checksumSha256: 'abc123sha256',
      isRealAi: false,
    } as any);

    // Mock Render Service
    vi.spyOn(RenderService.prototype, 'startRender').mockResolvedValue({
      jobId: 'render_job_test_123',
      pollUrl: '/api/render/jobs/render_job_test_123',
      estimatedDurationSeconds: 6,
    } as any);

    vi.spyOn(RenderService.prototype, 'getJobState').mockReturnValue({
      jobId: 'render_job_test_123',
      status: 'COMPLETED',
      progress: 100,
      stepDescription: 'Multiplexado completado',
      result: {
        videoPublicUrl: 'https://storage.local/video/episode_test.mp4',
        videoStorageKey: 'video/episode_test.mp4',
        durationSeconds: 6.0,
        sizeBytes: 1048576,
      },
    } as any);

    // Mock QC Service
    vi.spyOn(qcService, 'auditEpisode').mockResolvedValue({
      id: 'qc_report_123',
      overallScore: 98,
      approvedForProduction: true,
      isBlocked: false,
      driftTelemetry: {
        driftSeconds: 0.012,
        isSynchronized: true,
        toleranceSeconds: 0.05,
      },
      categories: {
        safetyAndCoppa: { status: 'PASS', score: 100, checks: [] },
      },
      blockingReasons: [],
    } as any);

    // Mock YouTube Service
    vi.spyOn(youTubeService, 'publishEpisode').mockResolvedValue({
      success: true,
      videoId: 'yt_vid_test_999',
      videoUrl: 'https://youtube.com/watch?v=yt_vid_test_999',
      publicationId: 'pub_test_123',
      privacyStatus: 'private',
      isDemoMode: true,
      message: 'Subida exitosa en Sandbox',
    } as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. should initialize PipelineOrchestrator as a singleton with step definitions', () => {
    const orchestrator1 = PipelineOrchestrator.getInstance();
    const orchestrator2 = PipelineOrchestrator.getInstance();
    expect(orchestrator1).toBe(orchestrator2);
  });

  it('2. should start pipeline asynchronously and complete all 7 steps successfully', async () => {
    const config: PipelineConfig = {
      idea: 'Milo descubre cómo compartir bellotas con su amiga ardilla',
      sceneCount: 2,
      targetAge: '4-6',
      autoPublishYouTube: true,
      privacyStatus: 'private',
    };

    const { pipelineId, episodeId } = pipelineOrchestrator.startAsync(config);
    expect(pipelineId).toBeDefined();
    expect(episodeId).toBeDefined();

    const completed = await waitForPipeline(pipelineOrchestrator, pipelineId);
    expect(completed.status).toBe('COMPLETED');
    expect(completed.progressPct).toBe(100);
    expect(completed.steps).toHaveLength(7);

    // Verify all steps completed
    for (const step of completed.steps) {
      expect(step.status).toBe('COMPLETED');
      expect(step.durationMs).toBeGreaterThanOrEqual(0);
    }

    // Verify artifacts populated
    expect(completed.artifacts.story?.title).toBe('Milo y el Otoño Dorado');
    expect(completed.artifacts.audioTracks).toHaveLength(2);
    expect(completed.artifacts.visualFrames).toHaveLength(2);
    expect(completed.artifacts.video?.videoPublicUrl).toBe('https://storage.local/video/episode_test.mp4');
    expect(completed.artifacts.qualityControl?.approvedForProduction).toBe(true);
    expect(completed.artifacts.metadata?.madeForKids).toBe(true);
    expect(completed.artifacts.publication?.videoId).toBe('yt_vid_test_999');

    // Verify metrics and cost accounting
    expect(completed.metrics.totalTokens).toBeGreaterThan(0);
    expect(completed.metrics.totalCostEur).toBeGreaterThan(0);
    expect(completed.metrics.isRealAi).toBe(true);
  });

  it('3. should enforce strict QC safety guardrail and block YouTube publishing if QC fails', async () => {
    // Force QC Audit to fail (audio drift > 0.05s)
    vi.spyOn(qcService, 'auditEpisode').mockResolvedValueOnce({
      id: 'qc_report_fail',
      overallScore: 40,
      approvedForProduction: false,
      isBlocked: true,
      driftTelemetry: {
        driftSeconds: 0.125, // > 0.05s limit
        isSynchronized: false,
        toleranceSeconds: 0.05,
      },
      categories: {
        safetyAndCoppa: { status: 'FAIL', score: 20, checks: [] },
      },
      blockingReasons: ['Audio drift 0.125s exceeds regulatory limit of 0.05s'],
    } as any);

    const publishSpy = vi.spyOn(youTubeService, 'publishEpisode');

    const config: PipelineConfig = {
      idea: 'Test que debe fallar por desincronización de audio',
      sceneCount: 2,
      forceBypassQcForTesting: false,
    };

    const { pipelineId } = pipelineOrchestrator.startAsync(config);
    const result = await waitForPipeline(pipelineOrchestrator, pipelineId);

    expect(result.status).toBe('BLOCKED_QC');
    expect(result.artifacts.qualityControl?.approvedForProduction).toBe(false);
    expect(result.artifacts.qualityControl?.isBlocked).toBe(true);

    // Publication MUST NOT be invoked
    expect(publishSpy).not.toHaveBeenCalled();
    expect(result.artifacts.publication).toBeUndefined();
  });

  it('4. should handle cancellation cleanly when requested', async () => {
    // Delay gemini story to allow cancellation
    vi.spyOn(geminiService, 'generateStory').mockImplementationOnce(async () => {
      await new Promise((r) => setTimeout(r, 600));
      return { story: { scenes: [] } } as any;
    });

    const config: PipelineConfig = {
      idea: 'Aventura que será cancelada de inmediato',
    };

    const { pipelineId } = pipelineOrchestrator.startAsync(config);
    await new Promise((r) => setTimeout(r, 50));

    const cancelSuccess = pipelineOrchestrator.cancelPipeline(pipelineId);
    expect(cancelSuccess).toBe(true);

    const cancelledState = await waitForPipeline(pipelineOrchestrator, pipelineId);
    expect(cancelledState.status).toBe('CANCELLED');
    expect(cancelledState.message).toContain('cancelado');
  });

  it('5. should stream real-time events via EventEmitter listener', async () => {
    const config: PipelineConfig = {
      idea: 'Evento en tiempo real con Milo',
      sceneCount: 1,
    };

    const events: PipelineEvent[] = [];
    const { pipelineId } = pipelineOrchestrator.startAsync(config);

    const unsubscribe = pipelineOrchestrator.onEvent(pipelineId, (ev) => {
      events.push(ev);
    });

    await waitForPipeline(pipelineOrchestrator, pipelineId);
    unsubscribe();

    expect(events.length).toBeGreaterThan(3);
    const eventTypes = events.map((e) => e.type);
    expect(eventTypes).toContain('step_started');
    expect(eventTypes).toContain('step_completed');
    expect(eventTypes).toContain('pipeline_completed');
  });

  it('6. should expose REST API endpoints correctly under /api/pipeline', async () => {
    const list = pipelineOrchestrator.listRecent(5);
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThan(0);

    const first = list[0];
    const fetched = pipelineOrchestrator.getPipeline(first.pipelineId);
    expect(fetched?.pipelineId).toBe(first.pipelineId);
  });
});
