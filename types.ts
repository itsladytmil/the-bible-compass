export interface Verse {
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface BibleApiResponse {
  reference: string;
  verses: Verse[];
  text: string;
  translation_id: string;
  translation_name: string;
}

export interface SelectedVerse {
    book: string;
    chapter: number;
    verse: number;
    text: string;
}

export interface SermonNote {
  id: string;
  type: 'verse' | 'text' | 'illustration' | 'heading' | 'highlight' | 'assistant';
  content: string;
  reference?: string;
  source?: string;
  isDeleting?: boolean;
}

export enum StudyTool {
  Commentary = 'Commentary',
  CrossReference = 'Cross-References',
  WordStudy = 'Word Study',
  Illustrations = 'Illustrations',
}

export enum SermonAssistantTool {
    SermonTopic = 'Sermon Topics',
    SermonPoints = 'Sermon Points',
    HistoricalEvents = 'Historical Events',
    MovieTV = 'Movie & TV Examples',
    PopCulture = 'Pop Culture Examples',
    CurrentEvents = 'Current Events Examples',
    NotablePeople = 'Notable People Examples'
}

export interface HistoryEntry {
  book: string;
  chapter: number;
}

export type OutlineFormat = 'Roman Numeral' | 'Bullet Points';

export interface BibleSearchResult {
  book: string;
  chapter: number;
  verse: number;
  text: string;
}