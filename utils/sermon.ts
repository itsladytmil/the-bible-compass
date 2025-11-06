import type { SermonNote } from '../types';

const SERMON_KEY = 'bibleCompassSermon';

export const loadSermonNotes = (): SermonNote[] => {
    try {
        const sermonJson = localStorage.getItem(SERMON_KEY);
        if (sermonJson) {
            return JSON.parse(sermonJson);
        }
    } catch (error) {
        console.error("Failed to parse sermon notes from localStorage:", error);
        return [];
    }
    return [];
};

export const saveSermonNotes = (notes: SermonNote[]): void => {
    try {
        const sermonJson = JSON.stringify(notes);
        localStorage.setItem(SERMON_KEY, sermonJson);
    } catch (error) {
        console.error("Failed to save sermon notes to localStorage:", error);
    }
};

export const clearSermonNotes = (): void => {
    localStorage.removeItem(SERMON_KEY);
};
