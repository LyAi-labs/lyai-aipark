import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express, { Router, Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import { join } from 'node:path';
import { config } from './server/config';
import { logger } from './server/utils/logger';
import { errorHandler } from './server/errors';
import { db } from './server/db';
import { authRouter, requireAuth } from './server/auth';
import { aiRouter } from './server/ai';
import { storageRouter } from './server/storage';
import { voiceRouter } from './server/audio';
import { visualRouter } from './server/visuals';
import { renderRouter } from './server/render';
import { qcRouter, qcService } from './server/qc';
import { youtubeRouter } from './server/youtube';
import { schedulerRouter } from './server/scheduler';
import { pipelineRouter } from './server/pipeline';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
app.use(express.json({ limit: '30mb' }));
app.use(cookieParser());

const api = Router();

// ──────────────────────────────────────────────────────────────────────────────
// Auth routes — public (no requireAuth here)
// ──────────────────────────────────────────────────────────────────────────────
api.use('/auth', authRouter);

// Public Google OAuth 2.0 redirects
api.get('/youtube/callback', (req: Request, res: Response, next: NextFunction) => youtubeRouter(req, res, next));
api.get('/auth/google/callback', (req: Request, res: Response, next: NextFunction) => youtubeRouter(req, res, next));

// ──────────────────────────────────────────────────────────────────────────────
// Storage routes — public streaming & signed access (upload/sign/delete are guarded with requireAuth inside storageRouter)
// ──────────────────────────────────────────────────────────────────────────────
api.use('/assets', storageRouter);

// ──────────────────────────────────────────────────────────────────────────────
// Voice & Audio routes (catalog and test audition public; scene and batch guarded with requireAuth)
// ──────────────────────────────────────────────────────────────────────────────
api.use('/voice', voiceRouter);

// ──────────────────────────────────────────────────────────────────────────────
// Phase 07 — Visuals & Storyboard routes (scene, batch, character and thumbnail guarded with requireAuth)
// ──────────────────────────────────────────────────────────────────────────────
api.use('/visuals', visualRouter);

// ──────────────────────────────────────────────────────────────────────────────
// Phase 08 — Real Video Rendering Engine (FFmpeg Worker: 202 Accepted, SSE, jobs)
// ──────────────────────────────────────────────────────────────────────────────
api.use('/render', renderRouter);

// ──────────────────────────────────────────────────────────────────────────────
// Phase 09 — Objective Quality Control (Audio Drift & COPPA Checks)
// ──────────────────────────────────────────────────────────────────────────────
api.use('/qc', qcRouter);

// ──────────────────────────────────────────────────────────────────────────────
// Health endpoint — public (monitoring, load-balancer probes)
// ──────────────────────────────────────────────────────────────────────────────
api.get('/health/db', async (_req: Request, res: Response) => {
  try {
    await db.$queryRaw`SELECT 1`;
    return res.json({
      status: 'connected',
      database: 'PostgreSQL 16',
      orm: 'Prisma 6.4.1',
      tablesRegistered: 20,
    });
  } catch (error: any) {
    return res.status(503).json({
      status: 'disconnected',
      database: 'PostgreSQL 16',
      orm: 'Prisma 6.4.1',
      tablesRegistered: 20,
      message: 'PostgreSQL instance not reachable on configured DATABASE_URL. Start via docker compose up -d postgres.',
      error: error.message,
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// Phase 12 — End-to-End Automation Loop Orchestrator (1-Click Production)
// Endpoints: /start, /status/:id, /events/:id, /:id/cancel, /history
// ──────────────────────────────────────────────────────────────────────────────
api.use('/pipeline', pipelineRouter);

// ──────────────────────────────────────────────────────────────────────────────
// Phase 03 — Global Auth Guard
// All routes registered BELOW this point require a valid JWT.
// Routes mounted ABOVE (/auth/*, /health/*, /assets/*, /render, /qc, /pipeline) handle auth internally or are public.
// ──────────────────────────────────────────────────────────────────────────────
api.use(requireAuth);

// ──────────────────────────────────────────────────────────────────────────────
// Phase 04 — Hardened AI Router (Gemini 3.8 Flash + Zod Validation + Telemetry)
// Endpoints: /generate-story, /generate-character, /quality-control, /generate-metadata, /cost-summary
// ──────────────────────────────────────────────────────────────────────────────
api.use(aiRouter);

// ──────────────────────────────────────────────────────────────────────────────
// Phase 10 — Real YouTube Integration (OAuth 2.0 & Data API v3)
// Endpoints: /status, /auth-url, /publish, /disconnect, /publications/:episodeId
// ──────────────────────────────────────────────────────────────────────────────
api.use('/youtube', youtubeRouter);

// ──────────────────────────────────────────────────────────────────────────────
// Phase 11 — Background Scheduler & Worker Queues
// Endpoints: /status, /start, /stop, /trigger, /jobs/*, /calendar/*
// ──────────────────────────────────────────────────────────────────────────────
api.use('/scheduler', schedulerRouter);

// Mount API router under both /api and /try1/api to ensure full compatibility
app.use('/api', api);
app.use('/try1/api', api);

const angularApp = new AngularNodeAppEngine();

/**
 * Global API Error Handling Middleware
 */
app.use(errorHandler);

/**
 * Serve static files from /browser
 */
app.use(
  ['/try1', '/'],
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = config.app.port;
  app.listen(port, (error) => {
    if (error) {
      logger.error('Failed to start Node Express server', { error: error.message });
      throw error;
    }

    logger.info(`Node Express server listening on http://localhost:${port}`, {
      env: config.app.env,
      storageDriver: config.storage.driver,
      aiConfigured: config.ai.hasApiKey
    });
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
