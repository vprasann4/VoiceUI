/**
 * Voice AG-UI event definitions.
 *
 * Extends the AG-UI protocol (@ag-ui/core) with voice-specific events.
 * AG-UI events (tool calls, errors) are re-exported as-is.
 * Voice extensions use a VOICE_ prefix convention.
 */

import { z } from 'zod';

// ── Re-export AG-UI types we use directly ────────────────────

export { EventType } from '@ag-ui/core';
export type {
  ToolCallStartEvent,
  ToolCallArgsEvent,
  ToolCallEndEvent,
  RunErrorEvent,
} from '@ag-ui/core';

import type {
  ToolCallStartEvent,
  ToolCallArgsEvent,
  ToolCallEndEvent,
  RunErrorEvent,
} from '@ag-ui/core';

// ── Voice-specific Event Types ───────────────────────────────

export enum VoiceEventType {
  CONNECTED = 'VOICE_CONNECTED',
  DISCONNECTED = 'VOICE_DISCONNECTED',
  MODE_CHANGE = 'VOICE_MODE_CHANGE',
  SPEECH_START = 'VOICE_SPEECH_START',
  SPEECH_END = 'VOICE_SPEECH_END',
  TRANSCRIPT_UPDATE = 'VOICE_TRANSCRIPT_UPDATE',
}

// ── Voice Modes ──────────────────────────────────────────────

export const VoiceMode = z.enum(['speaking', 'listening', 'thinking', 'idle']);
export type VoiceMode = z.infer<typeof VoiceMode>;

// ── Voice Event Base ─────────────────────────────────────────
// AG-UI's BaseEventSchema locks `type` to its EventType enum, so we can't
// extend it with our VOICE_* literals. This base mirrors the same shape
// (optional timestamp, passthrough for extra fields).

const VoiceBaseEvent = z.object({
  timestamp: z.number().optional(),
}).passthrough();

// ── Voice Event Schemas ──────────────────────────────────────

export const VoiceConnectedEventSchema = VoiceBaseEvent.extend({
  type: z.literal(VoiceEventType.CONNECTED),
});

export const VoiceDisconnectedEventSchema = VoiceBaseEvent.extend({
  type: z.literal(VoiceEventType.DISCONNECTED),
});

export const VoiceModeChangeEventSchema = VoiceBaseEvent.extend({
  type: z.literal(VoiceEventType.MODE_CHANGE),
  mode: VoiceMode,
});

export const VoiceSpeechStartEventSchema = VoiceBaseEvent.extend({
  type: z.literal(VoiceEventType.SPEECH_START),
});

export const VoiceSpeechEndEventSchema = VoiceBaseEvent.extend({
  type: z.literal(VoiceEventType.SPEECH_END),
});

export const VoiceTranscriptUpdateEventSchema = VoiceBaseEvent.extend({
  type: z.literal(VoiceEventType.TRANSCRIPT_UPDATE),
  role: z.enum(['agent', 'user']),
  text: z.string(),
  isFinal: z.boolean(),
});

// ── Inferred Types ───────────────────────────────────────────

export type VoiceConnectedEvent = z.infer<typeof VoiceConnectedEventSchema>;
export type VoiceDisconnectedEvent = z.infer<typeof VoiceDisconnectedEventSchema>;
export type VoiceModeChangeEvent = z.infer<typeof VoiceModeChangeEventSchema>;
export type VoiceSpeechStartEvent = z.infer<typeof VoiceSpeechStartEventSchema>;
export type VoiceSpeechEndEvent = z.infer<typeof VoiceSpeechEndEventSchema>;
export type VoiceTranscriptUpdateEvent = z.infer<typeof VoiceTranscriptUpdateEventSchema>;

// ── Combined Event Type ──────────────────────────────────────
// Union of AG-UI events we handle + our voice extensions.
// TypeScript discriminated union on the `type` field.

export type VoiceAGUIEvent =
  // AG-UI events we use directly
  | ToolCallStartEvent
  | ToolCallArgsEvent
  | ToolCallEndEvent
  | RunErrorEvent
  // Voice extensions
  | VoiceConnectedEvent
  | VoiceDisconnectedEvent
  | VoiceModeChangeEvent
  | VoiceSpeechStartEvent
  | VoiceSpeechEndEvent
  | VoiceTranscriptUpdateEvent;
