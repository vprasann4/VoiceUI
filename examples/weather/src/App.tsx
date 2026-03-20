import { useCallback, useRef, type ReactNode } from 'react';
import { ElevenLabsAdapter } from '@voiceui/adapter-elevenlabs';
import {
  VoiceUIProvider,
  useVoiceUI,
  useVoiceState,
  useSurfaces,
  useTranscript,
  VoiceSurface,
  VoiceIndicator,
  VoiceTranscript,
} from '@voiceui/react';

const AGENT_ID = import.meta.env.VITE_ELEVENLABS_AGENT_ID;

// ── Tool Renderers ───────────────────────────────────────────
// Map tool names to React components. When the voice agent calls
// show_weather({ city, temperature, condition }), voiceui renders
// the corresponding component via the tool registry.

function WeatherCard({ city, temperature, condition }: { city: string; temperature: string; condition: string }) {
  const conditionEmoji: Record<string, string> = {
    sunny: '\u2600\uFE0F',
    cloudy: '\u2601\uFE0F',
    rainy: '\uD83C\uDF27\uFE0F',
    snowy: '\u2744\uFE0F',
    'partly cloudy': '\u26C5',
    stormy: '\u26A1',
    windy: '\uD83C\uDF2C\uFE0F',
    foggy: '\uD83C\uDF2B\uFE0F',
  };
  const emoji = conditionEmoji[condition?.toLowerCase()] || '\uD83C\uDF24\uFE0F';

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{city}</h3>
          <p className="text-4xl font-bold text-gray-900 mt-1">{temperature}</p>
          <p className="text-gray-500 mt-1 capitalize">{condition}</p>
        </div>
        <span className="text-5xl">{emoji}</span>
      </div>
    </div>
  );
}

const tools: Record<string, (args: Record<string, unknown>) => ReactNode> = {
  show_weather: (args) => (
    <WeatherCard
      city={String(args.city || '')}
      temperature={String(args.temperature || args.temp || '')}
      condition={String(args.condition || args.conditions || '')}
    />
  ),
};

// ── Main Content ─────────────────────────────────────────────

function VoiceApp() {
  const { connected, adapter } = useVoiceUI();
  const voiceState = useVoiceState();
  const { surfaces, store } = useSurfaces();
  const transcript = useTranscript();

  const handleConnect = useCallback(async () => {
    await adapter.connect();
  }, [adapter]);

  const handleDisconnect = useCallback(async () => {
    await adapter.disconnect();
  }, [adapter]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">voiceui Weather Demo</h1>
          <div className="flex items-center gap-4">
            <VoiceIndicator mode={voiceState.mode} connected={voiceState.connected} />
            {!connected ? (
              <button
                onClick={handleConnect}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Connect
              </button>
            ) : (
              <button
                onClick={handleDisconnect}
                className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors cursor-pointer"
              >
                Disconnect
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6 space-y-6">
        {/* Surfaces — rendered tool call results */}
        {surfaces.length > 0 && (
          <div className="space-y-4">
            {surfaces.map((surface) => (
              <VoiceSurface key={surface.id} surface={surface} store={store} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {connected && surfaces.length === 0 && (
          <div className="text-center py-16">
            <p className="text-gray-400 text-lg">
              Try saying &ldquo;What&apos;s the weather in San Francisco?&rdquo;
            </p>
          </div>
        )}

        {/* Not connected */}
        {!connected && (
          <div className="text-center py-16">
            <p className="text-gray-400 text-lg">
              Click Connect to start a voice session
            </p>
          </div>
        )}

        {/* Transcript */}
        {transcript.length > 0 && (
          <div className="border-t border-gray-200 pt-6">
            <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wide mb-4">
              Transcript
            </h2>
            <VoiceTranscript messages={transcript} />
          </div>
        )}
      </main>
    </div>
  );
}

// ── App Root ─────────────────────────────────────────────────

export function App() {
  const adapterRef = useRef(new ElevenLabsAdapter({ agentId: AGENT_ID }));

  return (
    <VoiceUIProvider adapter={adapterRef.current} tools={tools}>
      <VoiceApp />
    </VoiceUIProvider>
  );
}
