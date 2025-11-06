import type { HistoryEntry } from '../types';

const HISTORY_KEY = 'bibleCompassHistory';
const MAX_HISTORY_ITEMS = 15;

export const getHistory = (): HistoryEntry[] => {
    try {
        const historyJson = localStorage.getItem(HISTORY_KEY);
        if (historyJson) {
            return JSON.parse(historyJson);
        }
    } catch (error) {
        console.error("Failed to parse reading history:", error);
        return [];
    }
    return [];
};

export const addToHistory = (book: string, chapter: number): void => {
    let history = getHistory();
    // Remove existing entry for the same chapter to move it to the top
    history = history.filter(entry => !(entry.book === book && entry.chapter === chapter));
    
    // Add new entry to the beginning
    history.unshift({ book, chapter });

    // Trim the history to the max length
    if (history.length > MAX_HISTORY_ITEMS) {
        history = history.slice(0, MAX_HISTORY_ITEMS);
    }

    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
};

export const clearHistory = (): void => {
    localStorage.removeItem(HISTORY_KEY);
};
