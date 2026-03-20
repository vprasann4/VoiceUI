import type { VoiceAGUIEvent } from './events.js';

/**
 * VoiceAdapter — the contract every provider adapter must implement.
 *
 * An adapter connects to a voice provider (ElevenLabs, Vapi, LiveKit, etc.),
 * translates provider-specific events into Voice AG-UI events, and emits them
 * through a single subscribe callback.
 *
 * Events emitted are a mix of standard AG-UI events (TOOL_CALL_START, etc.)
 * and voice extensions (VOICE_MODE_CHANGE, VOICE_TRANSCRIPT_UPDATE, etc.).
 *
 * The adapter owns the connection lifecycle. The core framework only sees
 * VoiceAGUIEvent objects — never provider-specific types.
 */
export interface VoiceAdapter {
  /**
   * Open a connection to the voice provider.
   * Resolves when the connection is established and ready to receive audio.
   * MUST emit a VOICE_CONNECTED event after successful connection.
   */
  connect(): Promise<void>;

  /**
   * Close the connection to the voice provider.
   * Should clean up all resources (WebSocket, WebRTC, etc.).
   * MUST emit a VOICE_DISCONNECTED event after disconnect.
   */
  disconnect(): Promise<void>;

  /**
   * Subscribe to Voice AG-UI events from this adapter.
   * Returns an unsubscribe function.
   */
  subscribe(handler: (event: VoiceAGUIEvent) => void): () => void;
}
