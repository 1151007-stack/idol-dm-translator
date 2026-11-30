export type ActiveTab = "chat" | "reply";

export type ReplyTone = "polite" | "affectionate" | "cheer";

export interface IdolSubscription {
  id: string;
  nickname: string;
  startDate: string; // YYYY-MM-DD
  platform: "Bubble" | "Weverse DM" | "Fromm" | "其他";
}

export interface TranslatedMessage {
  sender: "idol" | "fan" | "system" | string;
  timestamp: string;
  koreanText: string;
  chineseTranslation: string;
  nuanceNote: string;
}

export interface ScreenshotTranslationResult {
  platform: string;
  overallSummary: string;
  messages: TranslatedMessage[];
  fullCombinedTranslation: string;
}

export interface ReplyTranslationResult {
  koreanText: string;
  backTranslation: string;
  explanation: string;
  alternativeKorean: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  hex: string;
}

