/**
 * Cartoon Studio — Pipeline Router (Phase 12)
 * REST API Endpoints and Server-Sent Events (SSE) streaming for End-to-End Automation Loop.
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pipelineOrchestrator } from './pipeline.orchestrator';
import { PipelineConfig } from './types';
import { logger } from '../utils/logger';

export const pipelineRouter = Router();

const StartPipelineSchema = z.object({
  idea: z.string().min(5, 'La idea debe contener al menos 5 caracteres'),
  title: z.string().optional(),
  targetAge: z.enum(['2-3', '3-5', '4-6', '6-8', '8-10']).optional().default('4-6'),
  genre: z.string().optional().default('forest-adventure'),
  tone: z.string().optional().default('Alegre, curioso y pedagógico'),
  moralLesson: z.string().optional().default('Empatía, compañerismo y respeto por los demás'),
  sceneCount: z.number().int().min(1).max(10).optional().default(3),
  language: z.string().optional().default('es-ES'),
  visualStyle: z.string().optional().default('3D Cartoon Pixar/Illumination'),
  templateStyle: z.enum(['standard', 'storybook']).optional().default('storybook'),
  transitionType: z.enum(['cut', 'slideleft', 'wipeleft', 'smoothleft', 'fade']).optional().default('slideleft'),
  autoPublishYouTube: z.boolean().optional().default(true),
  privacyStatus: z.enum(['private', 'unlisted', 'public']).optional().default('private'),
  forceBypassQcForTesting: z.boolean().optional().default(false),
});

/**
 * POST /api/pipeline/start
 * Dispatches an autonomous end-to-end production job.
 * Returns HTTP 202 Accepted with pipelineId and streaming event URLs.
 */
pipelineRouter.post('/start', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validated = StartPipelineSchema.parse(req.body);

    const config: PipelineConfig = {
      ...validated,
      userId: (req as any).user?.id,
    };

    const { pipelineId, episodeId } = pipelineOrchestrator.startAsync(config);

    return res.status(202).json({
      success: true,
      pipelineId,
      episodeId,
      status: 'QUEUED',
      message: 'Pipeline audiovisual autónomo encolado y en ejecución.',
      statusUrl: `/api/pipeline/status/${pipelineId}`,
      eventsUrl: `/api/pipeline/events/${pipelineId}`,
    });
  } catch (err: any) {
    logger.error('Error starting pipeline', { error: err.message });
    return next(err);
  }
});

/**
 * GET /api/pipeline/status/:pipelineId
 * Returns complete execution state snapshot for the specified pipeline.
 */
pipelineRouter.get('/status/:pipelineId', (req: Request, res: Response) => {
  const pipelineId = String(req.params['pipelineId']);
  const state = pipelineOrchestrator.getPipeline(pipelineId);

  if (!state) {
    return res.status(404).json({
      error: 'PIPELINE_NOT_FOUND',
      message: `No se encontró ningún pipeline con ID: ${pipelineId}`,
    });
  }

  return res.json({
    success: true,
    pipeline: state,
  });
});

/**
 * GET /api/pipeline/events/:pipelineId
 * Server-Sent Events (SSE) streaming real-time progress for the pipeline.
 */
pipelineRouter.get('/events/:pipelineId', (req: Request, res: Response) => {
  const pipelineId = String(req.params['pipelineId']);
  const state = pipelineOrchestrator.getPipeline(pipelineId);

  if (!state) {
    res.status(404).json({
      error: 'PIPELINE_NOT_FOUND',
      message: `No se encontró ningún pipeline con ID: ${pipelineId}`,
    });
    return;
  }

  // Setup SSE Headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  // Send initial snapshot
  res.write(`event: initial_state\ndata: ${JSON.stringify(state)}\n\n`);

  // Subscribe to live events
  const unsubscribe = pipelineOrchestrator.onEvent(pipelineId, (event) => {
    res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);

    if (
      event.type === 'pipeline_completed' ||
      event.type === 'pipeline_failed' ||
      event.type === 'pipeline_blocked_qc' ||
      event.type === 'pipeline_cancelled'
    ) {
      setTimeout(() => res.end(), 1000);
    }
  });

  req.on('close', () => {
    unsubscribe();
  });
});

/**
 * POST /api/pipeline/:pipelineId/cancel
 * Aborts an active pipeline cleanly.
 */
pipelineRouter.post('/:pipelineId/cancel', (req: Request, res: Response) => {
  const pipelineId = String(req.params['pipelineId']);
  const cancelled = pipelineOrchestrator.cancelPipeline(pipelineId);

  if (!cancelled) {
    return res.status(400).json({
      error: 'CANCEL_FAILED',
      message: 'El pipeline no existe o ya ha finalizado.',
    });
  }

  return res.json({
    success: true,
    message: 'Pipeline cancelado correctamente.',
  });
});

/**
 * GET /api/pipeline/history
 * Returns the latest pipeline executions.
 */
pipelineRouter.get('/history', (req: Request, res: Response) => {
  const history = pipelineOrchestrator.listRecent(20);
  return res.json({
    success: true,
    count: history.length,
    pipelines: history,
  });
});
