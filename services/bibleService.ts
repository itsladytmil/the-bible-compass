
import type { BibleApiResponse } from '../types';

const API_URL = 'https://bible-api.com/';

export const fetchChapter = async (book: string, chapter: number, version: string): Promise<BibleApiResponse> => {
    const response = await fetch(`${API_URL}${book}+${chapter}?translation=${version}`);
    if (!response.ok) {
        throw new Error('Network response was not ok');
    }
    const data: BibleApiResponse = await response.json();
    return data;
};
