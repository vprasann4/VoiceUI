import type { TranscriptMessage } from '../provider.js';

export interface VoiceTranscriptProps {
  messages: TranscriptMessage[];
  className?: string;
}

export function VoiceTranscript({ messages, className }: VoiceTranscriptProps) {
  if (messages.length === 0) return null;

  return (
    <div className={className}>
      {messages.map((msg, i) => (
        <div key={i} style={{ marginBottom: 8 }}>
          <span style={{ fontWeight: 600, color: msg.role === 'agent' ? '#1d4ed8' : '#374151' }}>
            {msg.role === 'agent' ? 'Agent' : 'You'}:
          </span>{' '}
          <span style={{ color: '#4b5563' }}>{msg.text}</span>
        </div>
      ))}
    </div>
  );
}
