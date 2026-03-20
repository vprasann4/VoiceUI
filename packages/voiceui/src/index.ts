// Provider + Hooks
export {
  VoiceUIProvider,
  useVoiceUI,
  useVoiceState,
  useSurfaces,
  useTranscript,
  VoiceUIStore,
  type VoiceUIProviderProps,
  type VoiceUIState,
  type Surface,
  type TranscriptMessage,
} from './provider.js';

// Components
export { VoiceSurface, type VoiceSurfaceProps } from './components/VoiceSurface.js';
export { VoiceIndicator, type VoiceIndicatorProps } from './components/VoiceIndicator.js';
export { VoiceTranscript, type VoiceTranscriptProps } from './components/VoiceTranscript.js';
