export interface TranslationResult {
  english: string;
  japanese: string;
  japaneseRomaji: string;
  chinese: string;
  chinesePinyin: string;
}

export interface TranslationHistoryItem {
  id: string;
  originalText: string;
  result: TranslationResult;
  timestamp: string;
}

export interface PlaybackState {
  isPlaying: boolean;
  isPaused: boolean;
  progress: number; // 0 to 100
  duration: number; // in seconds (estimated)
  currentTime: number; // in seconds
  rate: number; // rate e.g. 1.0
}
