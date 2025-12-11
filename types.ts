export interface Persona {
  id: string;
  name: string;
  tag: string;
  avatarColor: string;
  description: string;
  promptTone: string;
}

export interface GeneratedContent {
  id: string; // Unique ID for the card
  personaId: string;
  text: string;
  status: 'idle' | 'loading' | 'streaming' | 'completed' | 'error';
  timestamp: number;
}

export interface VibeStrategy {
  id: string;
  title: string;
  description: string;
  emoji: string; // A single emoji representing the vibe
}

export interface AppState {
  selectedFile: File | null;
  previewUrl: string | null;
  selectedPersonaIds: string[];
  results: GeneratedContent[];
  isGlobalGenerating: boolean;
  
  // New Strategy State
  generatedStrategies: VibeStrategy[];
  isAnalyzingImage: boolean;
  selectedStrategyId: string | null;
}