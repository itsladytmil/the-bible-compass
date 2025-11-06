import React, { useState, useCallback, useEffect } from 'react';
import Header from './components/Header';
import BibleReader from './components/BibleReader';
import StudyTools from './components/StudyTools';
import SermonBuilder from './components/SermonBuilder';
import SermonAssistant from './components/SermonAssistant';
import ReadingHistory from './components/ReadingHistory';
import { getHistory, addToHistory, clearHistory } from './utils/history';
import { loadSermonNotes, saveSermonNotes, clearSermonNotes } from './utils/sermon';
import type { SelectedVerse, SermonNote, HistoryEntry } from './types';

export default function App() {
    const [selectedVerse, setSelectedVerse] = useState<SelectedVerse | null>(null);
    const [sermonNotes, setSermonNotes] = useState<SermonNote[]>(() => loadSermonNotes());
    const [isPresentationMode, setIsPresentationMode] = useState(false);
    
    // State for Bible Reader and History
    const [book, setBook] = useState('John');
    const [chapter, setChapter] = useState(3);
    const [history, setHistory] = useState<HistoryEntry[]>([]);

    useEffect(() => {
        // On initial mount, add the default chapter and load the history.
        addToHistory(book, chapter);
        setHistory(getHistory());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Empty dependency array means it runs only once on mount.

    useEffect(() => {
        // Save sermon notes whenever they change
        saveSermonNotes(sermonNotes);
    }, [sermonNotes]);


    const handleChapterChange = useCallback((newBook: string, newChapter: number) => {
        setBook(newBook);
        setChapter(newChapter);
        addToHistory(newBook, newChapter);
        setHistory(getHistory());
        setSelectedVerse(null); // Clear selected verse when chapter changes
    }, []);
    
    const handleClearHistory = useCallback(() => {
        clearHistory();
        setHistory([]);
    }, []);

    const handleClearSermon = useCallback(() => {
        if (window.confirm('Are you sure you want to clear your entire sermon? This action cannot be undone.')) {
            clearSermonNotes();
            setSermonNotes([]);
        }
    }, []);

    const handleSelectVerse = useCallback((verse: SelectedVerse) => {
        setSelectedVerse(verse);
    }, []);

    const addNoteToSermon = useCallback((note: SermonNote) => {
        setSermonNotes(prevNotes => [...prevNotes, note]);
    }, []);

    const updateSermonNotes = useCallback((notes: SermonNote[]) => {
        setSermonNotes(notes);
    }, []);

    return (
        <div className={`min-h-screen transition-colors duration-300 ${isPresentationMode ? 'bg-gray-900' : 'bg-gray-800'}`}>
            <Header />
            <main className={`p-4 transition-opacity duration-300 ${isPresentationMode ? 'opacity-0 h-0 overflow-hidden' : 'opacity-100'}`}>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-4 flex flex-col gap-6">
                        <BibleReader 
                            book={book}
                            chapter={chapter}
                            onChapterChange={handleChapterChange}
                            onVerseSelect={handleSelectVerse} 
                            selectedVerse={selectedVerse} 
                            addVerseToSermon={addNoteToSermon} 
                        />
                        <ReadingHistory 
                            history={history}
                            onSelect={handleChapterChange}
                            onClear={handleClearHistory}
                        />
                    </div>
                    <div className="lg:col-span-8 grid grid-cols-1 xl:grid-cols-3 gap-6">
                         <div className="xl:col-span-1">
                            <StudyTools selectedVerse={selectedVerse} addIllustrationToSermon={addNoteToSermon} />
                        </div>
                        <div className="xl:col-span-1">
                            <SermonAssistant addNoteToSermon={addNoteToSermon} />
                        </div>
                        <div className="xl:col-span-1">
                           <SermonBuilder
                                notes={sermonNotes}
                                setNotes={updateSermonNotes}
                                isPresentationMode={isPresentationMode}
                                setPresentationMode={setIsPresentationMode}
                                onClearSermon={handleClearSermon}
                            />
                        </div>
                    </div>
                </div>
            </main>
             {isPresentationMode && (
                <div className="p-4">
                    <SermonBuilder
                        notes={sermonNotes}
                        setNotes={updateSermonNotes}
                        isPresentationMode={isPresentationMode}
                        setPresentationMode={setIsPresentationMode}
                        onClearSermon={handleClearSermon}
                    />
                </div>
            )}
        </div>
    );
}