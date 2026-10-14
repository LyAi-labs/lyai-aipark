/**
 * Cartoon Studio — End-to-End Automation Loop Types (Phase 12)
 * Production-ready types for the 1-click autonomous audiovisual pipeline.
 */

import type { TemplateStyle, TransitionEffect } from '../render/render.types';

export type PipelineStepName =
  | 'SCRIPTING'
  | 'VOICE_SYNTHESIS'
  | 'VISUAL_GENERATION'
  | 'FFMPEG_RENDER'
  | 'QUALITY_CONTROL'
  | 'METADATA_GENERATION'
  | 'YOUTUBE_PUBLISH';

export type PipelineStepStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';

export type PipelineStatus =
  | 'IDLE'
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'BLOCKED_QC'
  | 'CANCELLED';

export interface PipelineConfig {
  pipelineId?: string;
  episodeId?: string;
  seriesId?: string;
  userId?: string;

  // Creative & Pedagogical inputs
  idea: string;
  title?: string;
  targetAge?: '2-3' | '3-5' | '4-6' | '6-8' | '8-10';
  genre?: string;
  tone?: string;
  moralLesson?: string;
  sceneCount?: number;
  language?: string;
  visualStyle?: string;
  templateStyle?: TemplateStyle;
  transitionType?: TransitionEffect;

  // Guardrails & Execution options
  autoPublishYouTube?: boolean;
  privacyStatus?: 'private' | 'unlisted' | 'public';
  budgetLimitEur?: number;
  forceBypassQcForTesting?: boolean;
}

export interface PipelineStepDetail {
  stepIndex: number;
  name: PipelineStepName;
  label: string;
  status: PipelineStepStatus;
  progressPct: number;
  summary?: string;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  output?: Record<string, unknown>;
  error?: string;
}

export interface PipelineArtifacts {
  story?: {
    title: string;
    logline: string;
    moral: string;
    scenesCount: number;
    charactersCount: number;
  };
  audioTracks?: Array<{
    sceneIndex: number;
    sceneCode: string;
    durationSeconds: number;
    publicUrl: string;
  }>;
  visualFrames?: Array<{
    sceneIndex: number;
    sceneCode: string;
    publicUrl: string;
    checksumSha256: string;
  }>;
  video?: {
    renderJobId?: string;
    videoPublicUrl: string;
    durationSeconds: number;
    sizeBytes?: number;
  };
  qualityControl?: {
    reportId: string;
    overallScore: number;
    approvedForProduction: boolean;
    isBlocked: boolean;
    driftSeconds: number;
    coppaStatus: string;
    blockingReasons?: string[];
  };
  metadata?: {
    title: string;
    description: string;
    tags: string[];
    madeForKids: boolean;
  };
  publication?: {
    videoId?: string;
    videoUrl?: string;
    publicationId?: string;
    isDemoMode: boolean;
    privacyStatus: string;
  };
}

export interface PipelineExecutionMetrics {
  totalDurationMs: number;
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  totalCostEur: number;
  stepDurations: Partial<Record<PipelineStepName, number>>;
  isRealAi: boolean;
}

export interface PipelineExecutionState {
  pipelineId: string;
  episodeId: string;
  status: PipelineStatus;
  currentStepIndex: number;
  currentStepName: PipelineStepName | 'NONE';
  progressPct: number;
  message: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  config: PipelineConfig;
  steps: PipelineStepDetail[];
  artifacts: PipelineArtifacts;
  metrics: PipelineExecutionMetrics;
  error?: string;
}

export type PipelineEventType =
  | 'pipeline_queued'
  | 'pipeline_started'
  | 'step_started'
  | 'step_progress'
  | 'step_completed'
  | 'step_failed'
  | 'pipeline_blocked_qc'
  | 'pipeline_completed'
  | 'pipeline_failed'
  | 'pipeline_cancelled';

export interface PipelineEvent {
  type: PipelineEventType;
  pipelineId: string;
  timestamp: string;
  currentStepIndex: number;
  progressPct: number;
  message: string;
  state: Partial<PipelineExecutionState>;
}
