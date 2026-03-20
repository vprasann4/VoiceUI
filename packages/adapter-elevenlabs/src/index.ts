/**
 * ElevenLabs adapter for voiceui.
 *
 * Translates ElevenLabs Conversation SDK callbacks into AG-UI and
 * Voice AG-UI events. Tool calls follow the AG-UI lifecycle
 * (TOOL_CALL_START → TOOL_CALL_ARGS → TOOL_CALL_END).
 */

import { Conversation } from '@11labs/client';
import { EventType, VoiceEventType } from '@voiceui/ag-ui';
import type { VoiceAdapter, VoiceAGUIEvent } from '@voiceui/ag-ui';

export interface ElevenLabsAdapterConfig {
  agentId: string;
  /** Override dynamic variables passed to the agent */
  dynamicVariables?: Record<string, string | number | boolean>;
}

export class ElevenLabsAdapter implements VoiceAdapter {
  private config: ElevenLabsAdapterConfig;
  private conversation: Conversation | null = null;
  private listeners = new Set<(event: VoiceAGUIEvent) => void>();
  private toolHandlers = new Map<
    string,
    (params: Record<string, unknown>) => unknown
  >();

  constructor(config: ElevenLabsAdapterConfig) {
    this.config = config;
  }

  /**
   * Register a client tool handler.
   * When the agent calls this tool, the handler runs and its return value
   * is sent back to the agent (if the tool expects a response).
   *
   * Any tool NOT registered here will be emitted as AG-UI tool call events
   * for the UI layer to handle.
   */
  registerToolHandler(
    name: string,
    handler: (params: Record<string, unknown>) => unknown
  ): void {
    this.toolHandlers.set(name, handler);
  }

  async connect(): Promise<void> {
    const clientTools: Record<string, (params: any) => any> = {};

    // Register tool handlers that return values to the agent
    for (const [name, handler] of this.toolHandlers) {
      clientTools[name] = (params: any) => {
        // Emit AG-UI tool call sequence even for handled tools
        this.emitToolCall(name, params);
        return handler(params);
      };
    }

    this.conversation = await Conversation.startSession({
      agentId: this.config.agentId,
      connectionType: 'websocket',
      dynamicVariables: this.config.dynamicVariables,
      clientTools,

      onConnect: () => {
        this.emit({
          type: VoiceEventType.CONNECTED,
          timestamp: Date.now(),
        });
      },

      onDisconnect: () => {
        this.emit({
          type: VoiceEventType.DISCONNECTED,
          timestamp: Date.now(),
        });
      },

      onError: (message: string) => {
        this.emit({
          type: EventType.RUN_ERROR,
          message,
          timestamp: Date.now(),
        });
      },

      onModeChange: ({ mode }) => {
        this.emit({
          type: VoiceEventType.MODE_CHANGE,
          mode: mode === 'speaking' ? 'speaking' : 'listening',
          timestamp: Date.now(),
        });

        if (mode === 'speaking') {
          this.emit({ type: VoiceEventType.SPEECH_START, timestamp: Date.now() });
        } else {
          this.emit({ type: VoiceEventType.SPEECH_END, timestamp: Date.now() });
        }
      },

      onMessage: ({ message, source }) => {
        this.emit({
          type: VoiceEventType.TRANSCRIPT_UPDATE,
          role: source === 'ai' ? 'agent' : 'user',
          text: message,
          isFinal: true,
          timestamp: Date.now(),
        });
      },

      onUnhandledClientToolCall: (toolCall) => {
        this.emitToolCall(
          toolCall.tool_name,
          toolCall.parameters ?? {},
          toolCall.tool_call_id
        );
      },

      onStatusChange: () => {},
      onCanSendFeedbackChange: () => {},
      onDebug: () => {},
    });
  }

  async disconnect(): Promise<void> {
    if (this.conversation) {
      await this.conversation.endSession();
      this.conversation = null;
    }
  }

  subscribe(handler: (event: VoiceAGUIEvent) => void): () => void {
    this.listeners.add(handler);
    return () => {
      this.listeners.delete(handler);
    };
  }

  /**
   * Emit a full AG-UI tool call sequence: START → ARGS → END.
   * Voice providers deliver tool calls with all args at once,
   * so we emit a single ARGS event with the full JSON.
   */
  private emitToolCall(
    toolName: string,
    args: Record<string, unknown>,
    toolCallId?: string
  ): void {
    const id = toolCallId ?? `${toolName}_${Date.now()}`;

    this.emit({
      type: EventType.TOOL_CALL_START,
      toolCallId: id,
      toolCallName: toolName,
      timestamp: Date.now(),
    });

    this.emit({
      type: EventType.TOOL_CALL_ARGS,
      toolCallId: id,
      delta: JSON.stringify(args),
      timestamp: Date.now(),
    });

    this.emit({
      type: EventType.TOOL_CALL_END,
      toolCallId: id,
      timestamp: Date.now(),
    });
  }

  private emit(event: VoiceAGUIEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}
