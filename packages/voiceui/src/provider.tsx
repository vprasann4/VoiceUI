/**
 * Core React framework for voiceui.
 *
 * Provides VoiceUIStore (external store), VoiceUIProvider (React context),
 * and hooks for accessing voice state, surfaces, and transcript.
 *
 * The store processes AG-UI events (tool calls) and Voice AG-UI events
 * (mode changes, transcript updates) from any VoiceAdapter.
 */

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  EventType,
  VoiceEventType,
} from '@voiceui/ag-ui';
import type { VoiceAdapter, VoiceAGUIEvent, VoiceMode } from '@voiceui/ag-ui';

// ── Store Types ──────────────────────────────────────────────

export interface TranscriptMessage {
  role: 'agent' | 'user';
  text: string;
  timestamp: number;
}

export interface Surface {
  id: string;
  toolName: string;
  args: Record<string, unknown>;
  createdAt: number;
}

export interface VoiceUIState {
  connected: boolean;
  mode: VoiceMode;
  transcript: TranscriptMessage[];
  surfaces: Surface[];
  error: string | null;
}

// ── Store ────────────────────────────────────────────────────

type Listener = () => void;

/** Pending tool call being assembled from AG-UI events */
interface PendingToolCall {
  toolCallName: string;
  argsJson: string;
  timestamp: number;
}

export class VoiceUIStore {
  private state: VoiceUIState;
  private listeners = new Set<Listener>();
  private toolRenderers = new Map<string, (args: Record<string, unknown>) => ReactNode>();
  private snapshotCache: VoiceUIState;
  private pendingToolCalls = new Map<string, PendingToolCall>();

  constructor() {
    this.state = {
      connected: false,
      mode: 'idle',
      transcript: [],
      surfaces: [],
      error: null,
    };
    this.snapshotCache = this.state;
  }

  getSnapshot = (): VoiceUIState => {
    return this.snapshotCache;
  };

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private update(partial: Partial<VoiceUIState>): void {
    this.state = { ...this.state, ...partial };
    this.snapshotCache = this.state;
    for (const listener of this.listeners) {
      listener();
    }
  }

  /** Register a React render function for a tool name */
  registerTool(name: string, render: (args: Record<string, unknown>) => ReactNode): void {
    this.toolRenderers.set(name, render);
  }

  /** Get the render function for a tool */
  getToolRenderer(name: string): ((args: Record<string, unknown>) => ReactNode) | undefined {
    return this.toolRenderers.get(name);
  }

  /** Process a Voice AG-UI event */
  handleEvent = (event: VoiceAGUIEvent): void => {
    switch (event.type) {
      // ── AG-UI: Tool Call lifecycle ──────────────────────
      case EventType.TOOL_CALL_START: {
        // Start accumulating — don't create surface yet
        this.pendingToolCalls.set(event.toolCallId, {
          toolCallName: event.toolCallName,
          argsJson: '',
          timestamp: event.timestamp ?? Date.now(),
        });
        break;
      }

      case EventType.TOOL_CALL_ARGS: {
        // Accumulate args (voice sends full JSON in one delta)
        const pending = this.pendingToolCalls.get(event.toolCallId);
        if (pending) {
          pending.argsJson += event.delta;
        }
        break;
      }

      case EventType.TOOL_CALL_END: {
        // Finalize: parse args, create surface
        const completed = this.pendingToolCalls.get(event.toolCallId);
        if (completed) {
          this.pendingToolCalls.delete(event.toolCallId);
          let args: Record<string, unknown> = {};
          try {
            args = JSON.parse(completed.argsJson);
          } catch {
            // If args can't be parsed, use empty object
          }
          const surface: Surface = {
            id: event.toolCallId,
            toolName: completed.toolCallName,
            args,
            createdAt: completed.timestamp,
          };
          this.update({
            surfaces: [...this.state.surfaces, surface],
          });
        }
        break;
      }

      // ── AG-UI: Error ───────────────────────────────────
      case EventType.RUN_ERROR: {
        this.update({ error: event.message });
        break;
      }

      // ── Voice: Connection lifecycle ────────────────────
      case VoiceEventType.CONNECTED:
        this.update({ connected: true, error: null });
        break;

      case VoiceEventType.DISCONNECTED:
        this.update({ connected: false, mode: 'idle' });
        break;

      // ── Voice: Mode + Speech ───────────────────────────
      case VoiceEventType.MODE_CHANGE:
        this.update({ mode: event.mode });
        break;

      // ── Voice: Transcript ──────────────────────────────
      case VoiceEventType.TRANSCRIPT_UPDATE:
        this.update({
          transcript: [
            ...this.state.transcript,
            { role: event.role, text: event.text, timestamp: event.timestamp ?? Date.now() },
          ],
        });
        break;

      // SPEECH_START, SPEECH_END — available for future use
      default:
        break;
    }
  };

  /** Reset state (on disconnect or reconnect) */
  reset(): void {
    this.pendingToolCalls.clear();
    this.update({
      connected: false,
      mode: 'idle',
      transcript: [],
      surfaces: [],
      error: null,
    });
  }
}

// ── Context ──────────────────────────────────────────────────

const VoiceUIContext = createContext<{
  store: VoiceUIStore;
  adapter: VoiceAdapter;
} | null>(null);

// ── Provider ─────────────────────────────────────────────────

export interface VoiceUIProviderProps {
  adapter: VoiceAdapter;
  children: ReactNode;
  /** Register tool renderers before mounting */
  tools?: Record<string, (args: Record<string, unknown>) => ReactNode>;
}

export function VoiceUIProvider({ adapter, children, tools }: VoiceUIProviderProps) {
  const storeRef = useRef<VoiceUIStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = new VoiceUIStore();
  }
  const store = storeRef.current;

  // Register tool renderers from props into the store's registry
  if (tools) {
    for (const [name, render] of Object.entries(tools)) {
      store.registerTool(name, render);
    }
  }

  // Wire adapter events into the store's event processor
  useEffect(() => {
    const unsub = adapter.subscribe(store.handleEvent);
    return unsub;
  }, [adapter, store]);

  return (
    <VoiceUIContext.Provider value={{ store, adapter }}>
      {children}
    </VoiceUIContext.Provider>
  );
}

// ── Hooks ────────────────────────────────────────────────────

function useStore(): VoiceUIStore {
  const ctx = useContext(VoiceUIContext);
  if (!ctx) throw new Error('useVoiceUI must be used inside <VoiceUIProvider>');
  return ctx.store;
}

function useAdapter(): VoiceAdapter {
  const ctx = useContext(VoiceUIContext);
  if (!ctx) throw new Error('useVoiceUI must be used inside <VoiceUIProvider>');
  return ctx.adapter;
}

/** Access full voice UI state */
export function useVoiceUI() {
  const store = useStore();
  const adapter = useAdapter();
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return { ...state, adapter, store };
}

/** Access only voice mode state */
export function useVoiceState() {
  const store = useStore();
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return {
    connected: state.connected,
    mode: state.mode,
    isSpeaking: state.mode === 'speaking',
    isListening: state.mode === 'listening',
    isThinking: state.mode === 'thinking',
    isIdle: state.mode === 'idle',
  };
}

/** Access surfaces (tool-call-generated UI) */
export function useSurfaces() {
  const store = useStore();
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return { surfaces: state.surfaces, store };
}

/** Access transcript messages */
export function useTranscript() {
  const store = useStore();
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return state.transcript;
}
