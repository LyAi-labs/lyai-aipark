/**
 * Cartoon Studio — FFmpeg Process Wrapper & Video Compositor
 * Phase 08: Real Video Rendering Engine (FFmpeg Worker)
 *
 * Implements mechanical, transparent execution of native FFmpeg child processes
 * via child_process.spawn. Provides scene clip rendering, audio-video multiplexing,
 * lossless concat demuxing, and granular progress telemetry.
 * Zero external wrappers. Direct OS-level control.
 */

import { spawn, execFileSync } from 'node:child_process';
import { promises as fs, existsSync } from 'node:fs';
import { join } from 'node:path';
import { config } from '../config';
import { logger } from '../utils/logger';
import { MotionEffect, TemplateStyle, TransitionEffect } from './render.types';

export interface FfmpegCapabilities {
  available: boolean;
  version: string;
  ffmpegPath: string;
  ffprobePath: string;
}

export interface SceneClipRenderOptions {
  imagePath: string;
  audioPath?: string;
  outputPath: string;
  duration: number; // in seconds
  motionType?: MotionEffect;
  width?: number; // default 1920
  height?: number; // default 1080
  fps?: number; // default 24
  abortSignal?: AbortSignal;
  onProgress?: (progressPercent: number) => void;
  templateStyle?: TemplateStyle;
  bookTitle?: string;
  pageNumber?: number;
  dialogue?: string;
  speaker?: string;
}

export interface ConcatClipOptions {
  transitionType?: TransitionEffect;
  transitionDuration?: number;
  clipDurations?: number[];
  fps?: number;
}

export interface MixAudioOptions {
  videoPath: string;
  musicPath: string;
  outputPath: string;
  musicVolume?: number; // default 0.15
  voiceVolume?: number; // default 1.0
  abortSignal?: AbortSignal;
  onProgress?: (progressPercent: number) => void;
}

/**
 * Checks system for FFmpeg and FFprobe binary availability and parses version.
 */
export function checkFfmpegAvailability(): FfmpegCapabilities {
  const ffmpegPath = config.ffmpeg?.ffmpegPath || 'ffmpeg';
  const ffprobePath = config.ffmpeg?.ffprobePath || 'ffprobe';

  try {
    const output = execFileSync(ffmpegPath, ['-version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    });
    const match = output.match(/ffmpeg version\s+([^\s]+)/i);
    const version = match ? match[1] : 'detected';

    return {
      available: true,
      version,
      ffmpegPath,
      ffprobePath,
    };
  } catch (error: any) {
    logger.warn('FFmpeg binary check failed', { error: error.message, ffmpegPath });
    return {
      available: false,
      version: 'none',
      ffmpegPath,
      ffprobePath,
    };
  }
}

/**
 * Parses time string (HH:MM:SS.xx) from FFmpeg stderr output and returns seconds.
 */
export function parseFfmpegTime(timeStr: string): number {
  const parts = timeStr.trim().split(':');
  if (parts.length === 3) {
    const hours = parseFloat(parts[0]) || 0;
    const minutes = parseFloat(parts[1]) || 0;
    const seconds = parseFloat(parts[2]) || 0;
    return hours * 3600 + minutes * 60 + seconds;
  }
  return 0;
}

/**
 * Spawns FFmpeg child process with arguments and captures stdout/stderr and progress.
 */
export function runFfmpegCommand(
  args: string[],
  options: {
    totalDurationSeconds?: number;
    abortSignal?: AbortSignal;
    onProgress?: (progressPercent: number) => void;
  } = {}
): Promise<void> {
  const ffmpegPath = config.ffmpeg?.ffmpegPath || 'ffmpeg';

  return new Promise((resolve, reject) => {
    let stderrBuffer = '';

    const proc = spawn(ffmpegPath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    if (options.abortSignal) {
      if (options.abortSignal.aborted) {
        proc.kill('SIGKILL');
        return reject(new Error('FFmpeg operation was aborted before start'));
      }
      options.abortSignal.addEventListener('abort', () => {
        proc.kill('SIGKILL');
        reject(new Error('FFmpeg operation aborted by signal'));
      });
    }

    proc.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      stderrBuffer += text;

      // Extract time=HH:MM:SS.xx progress markers
      if (options.onProgress && options.totalDurationSeconds && options.totalDurationSeconds > 0) {
        const timeMatch = text.match(/time=(\d{2}:\d{2}:\d{2}\.\d+)/);
        if (timeMatch) {
          const currentSeconds = parseFfmpegTime(timeMatch[1]);
          const percent = Math.min(100, Math.round((currentSeconds / options.totalDurationSeconds) * 100));
          options.onProgress(percent);
        }
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to spawn FFmpeg process: ${err.message}`));
    });

    proc.on('close', (code) => {
      if (code === 0) {
        if (options.onProgress) {
          options.onProgress(100);
        }
        resolve();
      } else {
        const lastStderr = stderrBuffer.slice(-800);
        reject(new Error(`FFmpeg exited with non-zero code ${code}: ${lastStderr}`));
      }
    });
  });
}

/**
 * Generates an FFmpeg video filter for Ken Burns / camera motion and canvas resolution fitting.
 */
export function buildMotionFilter(
  motionType: MotionEffect = 'static',
  width = 1920,
  height = 1080,
  duration = 5,
  fps = 24
): string {
  // Base scale preserving aspect ratio + pad to exact resolution with black borders if needed
  const padFilter = `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1`;

  const totalFrames = Math.max(24, Math.ceil(duration * fps));

  switch (motionType) {
    case 'zoom-in': {
      // Zoom from 1.0 to 1.12 over scene duration
      return `zoompan=z='min(zoom+0.0012,1.12)':d=${totalFrames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${width}x${height}:fps=${fps},${padFilter}`;
    }
    case 'zoom-out': {
      // Zoom out smoothly
      return `zoompan=z='max(1.12-on*0.0012,1.0)':d=${totalFrames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${width}x${height}:fps=${fps},${padFilter}`;
    }
    case 'pan-left': {
      // Slight pan left
      return `zoompan=z=1.08:x='if(lte(on,-1),(iw-iw/zoom)/2,max(0,x-1.5))':y='(ih-ih/zoom)/2':d=${totalFrames}:s=${width}x${height}:fps=${fps},${padFilter}`;
    }
    case 'pan-right': {
      // Slight pan right
      return `zoompan=z=1.08:x='if(lte(on,-1),0,min((iw-iw/zoom),x+1.5))':y='(ih-ih/zoom)/2':d=${totalFrames}:s=${width}x${height}:fps=${fps},${padFilter}`;
    }
    case 'ken-burns': {
      // Subtle combined zoom and diagonal drift
      return `zoompan=z='min(zoom+0.0008,1.10)':d=${totalFrames}:x='x+0.5':y='y+0.3':s=${width}x${height}:fps=${fps},${padFilter}`;
    }
    case 'static':
    default:
      return padFilter;
  }
}

/**
 * Resolves local Truetype DejaVu Serif or Sans font path for storybook rendering.
 */
export function resolveStorybookFont(isBold = false): string {
  const candidateDirs = [
    '/usr/share/fonts/dejavu',
    '/usr/share/fonts/truetype/dejavu',
  ];
  const filename = isBold ? 'DejaVuSerif-Bold.ttf' : 'DejaVuSerif.ttf';
  for (const dir of candidateDirs) {
    const full = `${dir}/${filename}`;
    if (existsSync(full)) {
      return full;
    }
  }
  for (const dir of candidateDirs) {
    const full = `${dir}/${isBold ? 'DejaVuSans-Bold.ttf' : 'DejaVuSans.ttf'}`;
    if (existsSync(full)) {
      return full;
    }
  }
  return '';
}

/**
 * Escapes characters that are special in FFmpeg filter string syntax.
 */
export function escapeFfmpegFilterText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/:/g, '\\:')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
    .replace(/%/g, '\\%');
}

/**
 * Splits dialogue text into balanced lines for storybook reading.
 */
export function wrapDialogueText(text: string, maxCharsPerLine = 70): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (!currentLine) {
      currentLine = word;
    } else if ((currentLine + ' ' + word).length <= maxCharsPerLine) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

/**
 * Builds the FFmpeg filter complex for a warm parchment storybook page.
 */
export function buildStorybookFilter(params: {
  width: number;
  height: number;
  duration: number;
  fps: number;
  bookTitle?: string;
  pageNumber?: number;
  dialogue?: string;
  speaker?: string;
}): string {
  const { width, height, duration, fps, bookTitle, pageNumber, dialogue } = params;
  const boldFont = resolveStorybookFont(true);
  const regularFont = resolveStorybookFont(false);

  const boldFontParam = boldFont ? `:fontfile=${boldFont}` : '';
  const regularFontParam = regularFont ? `:fontfile=${regularFont}` : '';

  // Base parchment background (warm creamy tone #FBF8EE)
  let filter = `color=c=0xFBF8EE:s=${width}x${height}:d=${duration}:r=${fps}[bg];`;

  // Scale illustration to 1280x660 with elegant cream letterbox padding
  filter += `[0:v]scale=1280:660:force_original_aspect_ratio=decrease,pad=1280:660:(ow-iw)/2:(oh-ih)/2:color=0xEDE6D6[img];`;

  // Overlay illustration onto parchment canvas
  filter += `[bg][img]overlay=x=(W-w)/2:y=125[v0];`;

  // Outer gold border (6px) and inner accent border (2px)
  filter += `[v0]drawbox=x=30:y=30:w=${width - 60}:h=${height - 60}:color=0xC5A059:t=6,`;
  filter += `drawbox=x=42:y=42:w=${width - 84}:h=${height - 84}:color=0xDFD7BF:t=2,`;

  // Translucent dialogue card at bottom
  filter += `drawbox=x=200:y=805:w=1520:h=175:color=0xFAF5E8@0.9:t=fill,`;
  filter += `drawbox=x=200:y=805:w=1520:h=175:color=0xC5A059:t=2`;

  // Book title in header
  if (bookTitle) {
    const escTitle = escapeFfmpegFilterText(bookTitle);
    filter += `,drawtext=text='${escTitle}':fontcolor=0x4A3B2C:fontsize=32:x=(w-text_w)/2:y=65${boldFontParam}`;
  }

  // Page number footer
  if (pageNumber !== undefined && pageNumber > 0) {
    const pageText = escapeFfmpegFilterText(`- Página ${pageNumber} -`);
    filter += `,drawtext=text='${pageText}':fontcolor=0x786C5E:fontsize=22:x=(w-text_w)/2:y=1030${regularFontParam}`;
  }

  // Dialogue text wrapped inside bottom card (up to 3 lines)
  const rawText = dialogue?.trim() || '';
  if (rawText) {
    const lines = wrapDialogueText(rawText, 70).slice(0, 3);
    const startY = lines.length === 1 ? 880 : lines.length === 2 ? 855 : 835;
    const lineHeight = 42;

    lines.forEach((line, idx) => {
      const escLine = escapeFfmpegFilterText(line);
      const y = startY + idx * lineHeight;
      filter += `,drawtext=text='${escLine}':fontcolor=0x26221F:fontsize=28:x=(w-text_w)/2:y=${y}${regularFontParam}`;
    });
  }

  filter += `[vout]`;
  return filter;
}

/**
 * Renders an individual scene clip combining image (PNG) + voice audio (WAV) into an MP4 segment.
 * Supports standard animation motion or illustrated Storybook page layout.
 */
export async function renderSceneClip(options: SceneClipRenderOptions): Promise<void> {
  const width = options.width ?? 1920;
  const height = options.height ?? 1080;
  const fps = options.fps ?? 24;
  const duration = Math.max(1, options.duration);

  // If Storybook layout is active, composite the illustrated book page
  if (options.templateStyle === 'storybook') {
    const filterComplex = buildStorybookFilter({
      width,
      height,
      duration,
      fps,
      bookTitle: options.bookTitle,
      pageNumber: options.pageNumber,
      dialogue: options.dialogue,
      speaker: options.speaker,
    });

    const args: string[] = [
      '-y',
      '-loop', '1',
      '-framerate', `${fps}`,
      '-t', `${duration}`,
      '-i', options.imagePath,
    ];

    if (options.audioPath) {
      args.push('-i', options.audioPath);
    } else {
      args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
    }

    args.push(
      '-filter_complex', filterComplex,
      '-map', '[vout]',
      '-map', '1:a',
      '-af', `apad=whole_dur=${duration}`,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '22',
      '-pix_fmt', 'yuv420p',
      '-r', `${fps}`,
      '-c:a', 'aac',
      '-b:a', '192k',
      '-t', `${duration}`,
      options.outputPath
    );

    await runFfmpegCommand(args, {
      totalDurationSeconds: duration,
      abortSignal: options.abortSignal,
      onProgress: options.onProgress,
    });
    return;
  }

  // Standard pipeline motion filter
  const videoFilter = buildMotionFilter(options.motionType, width, height, duration, fps);

  const args: string[] = [
    '-y',
    '-loop', '1',
    '-framerate', `${fps}`,
    '-t', `${duration}`,
    '-i', options.imagePath,
  ];

  if (options.audioPath) {
    args.push('-i', options.audioPath);
  } else {
    args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
  }

  args.push(
    '-vf', videoFilter,
    '-af', `apad=whole_dur=${duration}`,
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '22',
    '-pix_fmt', 'yuv420p',
    '-r', `${fps}`,
    '-c:a', 'aac',
    '-b:a', '192k',
    '-t', `${duration}`,
    options.outputPath
  );

  await runFfmpegCommand(args, {
    totalDurationSeconds: duration,
    abortSignal: options.abortSignal,
    onProgress: options.onProgress,
  });
}

/**
 * Concatenates rendered scene MP4 segments into a unified timeline.
 * Supports page-turn animated transitions (xfade + acrossfade) or lossless concat demuxing (-c copy).
 */
export async function concatSceneClips(
  clipPaths: string[],
  outputConcatPath: string,
  tempDir: string,
  abortSignal?: AbortSignal,
  concatOptions?: ConcatClipOptions
): Promise<void> {
  if (clipPaths.length === 0) {
    throw new Error('No clip paths provided for concatenation');
  }

  if (clipPaths.length === 1) {
    await fs.copyFile(clipPaths[0], outputConcatPath);
    return;
  }

  const transitionType = concatOptions?.transitionType;
  const isTransitionActive = transitionType && transitionType !== 'cut';

  if (isTransitionActive && clipPaths.length >= 2) {
    const rawTransitionDuration = concatOptions.transitionDuration ?? 0.6;

    // Probe actual duration of rendered clip segments via ffprobe
    const ffprobePath = config.ffmpeg?.ffprobePath || 'ffprobe';
    const probedDurations: number[] = [];
    for (let i = 0; i < clipPaths.length; i++) {
      try {
        const out = execFileSync(ffprobePath, [
          '-v', 'error',
          '-show_entries', 'format=duration',
          '-of', 'default=noprint_wrappers=1:nokey=1',
          clipPaths[i]
        ], { encoding: 'utf8', timeout: 5000 });
        const val = parseFloat(out.trim());
        probedDurations.push(!isNaN(val) && val > 0 ? val : (concatOptions?.clipDurations?.[i] || 4));
      } catch {
        probedDurations.push(concatOptions?.clipDurations?.[i] || 4);
      }
    }
    const clipDurations = probedDurations;

    // Ensure transition duration is safe for the shortest clip
    const minClipDuration = Math.min(...clipDurations);
    const transitionDuration = Math.min(rawTransitionDuration, Math.max(0.2, (minClipDuration - 0.2) / 2));

    const n = clipPaths.length;
    // Calculate transition offsets: offset_k = sum_{j=0}^{k}(D_j) - (k+1)*T
    const offsets: number[] = [];
    let cumulative = 0;
    for (let k = 0; k < n - 1; k++) {
      cumulative += clipDurations[k];
      const offset = Math.max(0.1, Number((cumulative - (k + 1) * transitionDuration).toFixed(3)));
      offsets.push(offset);
    }

    // Build xfade and acrossfade chains
    const filterParts: string[] = [];
    if (n === 2) {
      filterParts.push(
        `[0:v][1:v]xfade=transition=${transitionType}:duration=${transitionDuration}:offset=${offsets[0]}[vout]`,
        `[0:a][1:a]acrossfade=d=${transitionDuration}[aout]`
      );
    } else {
      // First pair
      filterParts.push(
        `[0:v][1:v]xfade=transition=${transitionType}:duration=${transitionDuration}:offset=${offsets[0]}[v1]`,
        `[0:a][1:a]acrossfade=d=${transitionDuration}[a1]`
      );

      // Intermediate pairs
      for (let i = 2; i < n - 1; i++) {
        const prevIdx = i - 1;
        filterParts.push(
          `[v${prevIdx}][${i}:v]xfade=transition=${transitionType}:duration=${transitionDuration}:offset=${offsets[i - 1]}[v${i}]`,
          `[a${prevIdx}][${i}:a]acrossfade=d=${transitionDuration}[a${i}]`
        );
      }

      // Final pair
      const lastInput = n - 1;
      const lastPrev = n - 2;
      filterParts.push(
        `[v${lastPrev}][${lastInput}:v]xfade=transition=${transitionType}:duration=${transitionDuration}:offset=${offsets[lastPrev]}[vout]`,
        `[a${lastPrev}][${lastInput}:a]acrossfade=d=${transitionDuration}[aout]`
      );
    }

    const args: string[] = ['-y'];
    for (const clip of clipPaths) {
      args.push('-i', clip);
    }

    args.push(
      '-filter_complex', filterParts.join(';'),
      '-map', '[vout]',
      '-map', '[aout]',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '22',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      outputConcatPath
    );

    await runFfmpegCommand(args, { abortSignal });
    return;
  }

  // Default: lossless demuxer (-c copy)
  const manifestPath = join(tempDir, 'concat_manifest.txt');
  const manifestContent = clipPaths
    .map((p) => `file '${p.replace(/\\/g, '/')}'`)
    .join('\n');

  await fs.writeFile(manifestPath, manifestContent, 'utf8');

  const args = [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', manifestPath,
    '-c', 'copy',
    outputConcatPath,
  ];

  await runFfmpegCommand(args, { abortSignal });
}

/**
 * Mixes background music and episode voice audio, applying configured volume levels.
 */
export async function mixAudioTracks(options: MixAudioOptions): Promise<void> {
  const musicVol = options.musicVolume ?? 0.15;
  const voiceVol = options.voiceVolume ?? 1.0;

  // Use FFmpeg filter_complex amix with volume adjustment
  const filter = `[0:a]volume=${voiceVol}[v_aud];[1:a]volume=${musicVol}[m_aud];[v_aud][m_aud]amix=inputs=2:duration=first:dropout_transition=2[a_out]`;

  const args = [
    '-y',
    '-i', options.videoPath,
    '-i', options.musicPath,
    '-filter_complex', filter,
    '-map', '0:v:0',
    '-map', '[a_out]',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '256k',
    options.outputPath,
  ];

  await runFfmpegCommand(args, {
    abortSignal: options.abortSignal,
    onProgress: options.onProgress,
  });
}
