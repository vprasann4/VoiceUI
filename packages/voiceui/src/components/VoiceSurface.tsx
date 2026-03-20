import type { ReactNode } from 'react';
import type { Surface, VoiceUIStore } from '../provider.js';

export interface VoiceSurfaceProps {
  surface: Surface;
  store: VoiceUIStore;
  /** Fallback when no renderer is registered for the tool */
  fallback?: ReactNode;
}

/**
 * Renders a single surface by looking up its tool name
 * in the store's registered tool renderers.
 */
export function VoiceSurface({ surface, store, fallback }: VoiceSurfaceProps) {
  const renderer = store.getToolRenderer(surface.toolName);

  if (!renderer) {
    if (fallback) return <>{fallback}</>;
    return (
      <div style={{ padding: '1rem', background: '#fef3c7', borderRadius: 8, marginBottom: '0.5rem' }}>
        <strong>Unknown tool:</strong> {surface.toolName}
        <pre style={{ fontSize: 12, marginTop: 4 }}>{JSON.stringify(surface.args, null, 2)}</pre>
      </div>
    );
  }

  return <>{renderer(surface.args)}</>;
}
