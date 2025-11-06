import { GoogleGenAI } from "@google/genai";
import { SermonAssistantTool, SermonNote, OutlineFormat, BibleSearchResult } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const generateContent = async (prompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Gemini API call failed:", error);
        throw new Error("Failed to generate content from Gemini API.");
    }
};

export const getCommentary = async (verseReference: string, commentaryStyle: string): Promise<string> => {
    let prompt: string;
    if (commentaryStyle === 'General Pastoral Commentary') {
        prompt = `Provide a detailed commentary for ${verseReference} from a pastoral perspective, suitable for a sermon. Focus on theological themes, historical context, and practical application. Format the response with clear headings.`;
    } else {
        prompt = `Provide a detailed commentary for ${verseReference}, drawing from the style, focus, and theological perspective of the "${commentaryStyle}". Focus on theological themes, historical context, and practical application relevant to that commentary's style. Format the response with clear headings.`;
    }
    return generateContent(prompt);
};

export const getCrossReferences = async (verseReference: string): Promise<string> => {
    const prompt = `List the top 5 most relevant cross-references for ${verseReference}. For each reference, provide the verse text and a brief explanation of its connection to the original verse.`;
    return generateContent(prompt);
};

export const getWordStudy = async (word: string, verseReference: string): Promise<string> => {
    const prompt = `Perform a detailed word study for the term "${word}" as it appears in ${verseReference}. Provide the original Hebrew or Greek word, its Strong's Concordance number, a comprehensive definition, its morphology, and examples of its usage elsewhere in the Bible.`;
    return generateContent(prompt);
};

export const getIllustration = async (verseReference: string): Promise<string> => {
    const prompt = `Generate a short, compelling sermon illustration or anecdote (under 150 words) that captures the main theme of ${verseReference}. It should be relatable and thought-provoking for a modern audience.`;
    return generateContent(prompt);
};

export const getSermonAssistantResult = async (query: string, tool: SermonAssistantTool): Promise<string> => {
    let prompt = '';
    switch(tool) {
        case SermonAssistantTool.SermonTopic:
            prompt = `Generate 5 creative sermon topic names or titles based on the following theme or scripture: "${query}".`;
            break;
        case SermonAssistantTool.SermonPoints:
            prompt = `Create a 3-point sermon outline based on the following theme or scripture: "${query}". Each point should have a clear title and a brief description.`;
            break;
        case SermonAssistantTool.HistoricalEvents:
            prompt = `Provide a relevant historical event that can be used as an illustration for a sermon on "${query}". Briefly explain the event and its connection to the theme.`;
            break;
        case SermonAssistantTool.MovieTV:
            prompt = `Suggest an example from a popular movie or TV show that illustrates the theme of "${query}". Describe the scene and explain how it connects.`;
            break;
        case SermonAssistantTool.PopCulture:
            prompt = `Find a recent pop culture reference or trend that connects to the sermon theme of "${query}". Explain the connection.`;
            break;
        case SermonAssistantTool.CurrentEvents:
            prompt = `Identify a recent current event that can be used as an illustration for a sermon on "${query}". Provide a brief summary and its relevance.`;
            break;
        case SermonAssistantTool.NotablePeople:
            prompt = `Share a story or quote from a notable person (past or present) that illustrates the theme of "${query}".`;
            break;
    }
    return generateContent(prompt);
};

export const searchBible = async (query: string): Promise<BibleSearchResult[]> => {
    const prompt = `You are a Bible search engine. Find up to 10 verses in the King James Version of the Bible that contain the phrase "${query}". Respond ONLY with a valid JSON array of objects. Each object must have "book", "chapter", "verse", and "text" properties. Example: [{"book": "John", "chapter": 3, "verse": 16, "text": "For God so loved the world..."}]. Do not include any introductory text, backticks, or explanations. If no results are found, return an empty array [].`;

    try {
        const resultText = await generateContent(prompt);
        // Clean the response to ensure it's valid JSON
        const cleanedText = resultText.trim().replace(/^```json\n?/, '').replace(/```$/, '');
        const results = JSON.parse(cleanedText);
        return results as BibleSearchResult[];
    } catch (error) {
        console.error("Failed to parse Bible search results:", error);
        // Fallback to empty array if parsing fails
        return [];
    }
};


const serializeSermonNotes = (notes: SermonNote[]): string => {
    return notes.map(note => {
        switch(note.type) {
            case 'heading':
                return `Heading: ${note.content}`;
            case 'verse':
                return `Verse (${note.reference}): "${note.content}"`;
            case 'text':
                return `Note: ${note.content}`;
            case 'illustration':
                return `Illustration (for ${note.reference}): ${note.content}`;
            case 'highlight':
                return `Highlight (from ${note.source}): "${note.content}"`;
            case 'assistant':
                 return `AI Suggestion (for "${note.source}"): ${note.content}`;
            default:
                return '';
        }
    }).join('\n');
};

export const generateSermonOutline = async (notes: SermonNote[], format: OutlineFormat): Promise<string> => {
    const serializedNotes = serializeSermonNotes(notes);
    if (!serializedNotes.trim()) {
        return "There are no notes to create an outline from.";
    }
    
    const prompt = `As an expert homiletics assistant, analyze the following sermon notes and structure them into a coherent sermon outline.
The notes include scripture verses, headings, personal thoughts, and illustrations.
Organize them logically with a clear introduction, main points (with sub-points if necessary), and a conclusion.
The final output should be a well-structured outline, ready for a preacher to use.

Format the entire outline using ${format}.

Here are the sermon notes:
---
${serializedNotes}
---
`;

    return generateContent(prompt);
};