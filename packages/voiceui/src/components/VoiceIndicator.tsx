/**
 * Visual indicator for the current voice session state.
 * Shows a colored dot and label (speaking, listening, thinking, idle, disconnected).
 * Requires a `pulse-dot` CSS keyframe animation for the speaking state.
 */

import type { VoiceMode } from '@voiceui/ag-ui';

export interface VoiceIndicatorProps {
  mode: VoiceMode;
  connected: boolean;
  className?: string;
}

const MODE_CONFIG: Record<VoiceMode | 'disconnected', { color: string; label: string }> = {
  speaking: { color: '#22c55e', label: 'Agent speaking' },
  listening: { color: '#3b82f6', label: 'Listening' },
  thinking: { color: '#f59e0b', label: 'Thinking' },
  idle: { color: '#9ca3af', label: 'Idle' },
  disconnected: { color: '#9ca3af', label: 'Disconnected' },
};

export function VoiceIndicator({ mode, connected, className }: VoiceIndicatorProps) {
  const config = MODE_CONFIG[connected ? mode : 'disconnected'];

  return (
    <div className={className} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: '50%',
          backgroundColor: config.color,
          animation: mode === 'speaking' && connected ? 'pulse-dot 1.5s ease-in-out infinite' : 'none',
        }}
      />
      <span style={{ fontSize: 14, color: '#6b7280' }}>{config.label}</span>
    </div>
  );
}
