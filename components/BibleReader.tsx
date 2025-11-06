import React, { useState, useEffect, useCallback } from 'react';
import { BIBLE_BOOKS, BIBLE_VERSIONS, CHAPTERS_IN_BOOK } from '../constants';
import type { SelectedVerse, Verse, SermonNote, BibleSearchResult } from '../types';
import { fetchChapter } from '../services/bibleService';
import { searchBible } from '../services/geminiService';
import { AddIcon, SearchIcon } from './icons';
import LoadingSpinner from './LoadingSpinner';

interface BibleReaderProps {
    book: string;
    chapter: number;
    onChapterChange: (book: string, chapter: number) => void;
    onVerseSelect: (verse: SelectedVerse) => void;
    selectedVerse: SelectedVerse | null;
    addVerseToSermon: (note: SermonNote) => void;
}

const BibleReader: React.FC<BibleReaderProps> = ({ book, chapter, onChapterChange, onVerseSelect, selectedVerse, addVerseToSermon }) => {
    const [version1, setVersion1] = useState('kjv');
    const [version2, setVersion2] = useState('web');
    const [content1, setContent1] = useState<Verse[]>([]);
    const [content2, setContent2] = useState<Verse[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [highlighterMode, setHighlighterMode] = useState(false);

    // Search state
    const [searchQuery, setSearchQuery] = useState('');
    const [searchScope, setSearchScope] = useState<'chapter' | 'bible'>('chapter');
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<BibleSearchResult[]>([]);
    const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
    const [localSearchTerm, setLocalSearchTerm] = useState('');


    const chapters = Array.from({ length: CHAPTERS_IN_BOOK[book] || 0 }, (_, i) => i + 1);

    const loadChapter = useCallback(async () => {
        setLoading(true);
        setError(null);
        setLocalSearchTerm(''); // Clear highlights on chapter load
        try {
            const [data1, data2] = await Promise.all([
                fetchChapter(book, chapter, version1),
                fetchChapter(book, chapter, version2),
            ]);
            setContent1(data1.verses);
            setContent2(data2.verses);
        } catch (err) {
            setError('Failed to load scripture. Please try again.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [book, chapter, version1, version2]);

    useEffect(() => {
        loadChapter();
    }, [loadChapter]);

    const handleBookChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newBook = e.target.value;
        onChapterChange(newBook, 1);
    };

    const handleChapterSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onChapterChange(book, Number(e.target.value));
    };
    
    const handleAddVerse = (verse: Verse) => {
        addVerseToSermon({
            id: crypto.randomUUID(),
            type: 'verse',
            content: verse.text,
            reference: `${verse.book_name} ${verse.chapter}:${verse.verse}`
        });
    };

    const handleHighlight = () => {
        if (!highlighterMode) return;
        const selection = window.getSelection()?.toString().trim();
        if (selection) {
            addVerseToSermon({
                id: crypto.randomUUID(),
                type: 'highlight',
                content: selection,
                source: `From ${book} ${chapter}`
            });
        }
    };

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;

        if (searchScope === 'chapter') {
            setLocalSearchTerm(searchQuery);
            setSearchResults([]);
        } else {
            setIsSearching(true);
            setLocalSearchTerm('');
            try {
                const results = await searchBible(searchQuery);
                setSearchResults(results);
                setIsSearchModalOpen(true);
            } catch (searchError) {
                setError('Bible search failed. Please try again.');
                console.error(searchError);
            } finally {
                setIsSearching(false);
            }
        }
    };

    const handleResultClick = (result: BibleSearchResult) => {
        onChapterChange(result.book, result.chapter);
        onVerseSelect({ book: result.book, chapter: result.chapter, verse: result.verse, text: result.text });
        setIsSearchModalOpen(false);
        setSearchQuery('');
        setSearchResults([]);
    };
    
    const highlightText = (text: string, highlight: string): React.ReactNode => {
        if (!highlight.trim()) {
            return text;
        }
        const regex = new RegExp(`(${highlight})`, 'gi');
        const parts = text.split(regex);
        return (
            <span>
                {parts.map((part, i) =>
                    regex.test(part) ? (
                        <mark key={i} className="bg-yellow-400 text-black rounded px-1 py-0.5">
                            {part}
                        </mark>
                    ) : (
                        part
                    )
                )}
            </span>
        );
    };

    const renderVersionOptions = () => BIBLE_VERSIONS.map(v => (
        <option
            key={v.id}
            value={v.id}
            disabled={v.disabled}
            title={v.disabled ? 'This version is not yet supported by the API.' : ''}
        >
            {v.name}{v.disabled ? ' (Coming Soon)' : ''}
        </option>
    ));

    return (
        <>
            <div className="bg-gray-900 rounded-lg shadow-lg p-4 h-full flex flex-col">
                <div className="grid grid-cols-2 gap-4 mb-4">
                    <select value={book} onChange={handleBookChange} className="bg-gray-700 border border-gray-600 rounded-md p-2 text-white w-full focus:outline-none focus:ring-2 focus:ring-red-500">
                        {BIBLE_BOOKS.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                    <select value={chapter} onChange={handleChapterSelect} className="bg-gray-700 border border-gray-600 rounded-md p-2 text-white w-full focus:outline-none focus:ring-2 focus:ring-red-500">
                        {chapters.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                    <select value={version1} onChange={e => setVersion1(e.target.value)} className="bg-gray-700 border border-gray-600 rounded-md p-2 text-white w-full focus:outline-none focus:ring-2 focus:ring-red-500">
                        {renderVersionOptions()}
                    </select>
                    <select value={version2} onChange={e => setVersion2(e.target.value)} className="bg-gray-700 border border-gray-600 rounded-md p-2 text-white w-full focus:outline-none focus:ring-2 focus:ring-red-500">
                        {renderVersionOptions()}
                    </select>
                </div>

                 <form onSubmit={handleSearch} className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Search keyword or phrase..."
                            className="flex-grow bg-gray-800 border border-gray-600 rounded-md p-2 text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                        <button type="submit" disabled={isSearching} className="bg-red-600 hover:bg-red-700 text-white font-bold p-2 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95 disabled:bg-gray-500">
                            {isSearching ? <LoadingSpinner/> : <SearchIcon className="h-5 w-5" />}
                        </button>
                    </div>
                    <div className="flex items-center justify-center gap-4 text-sm text-gray-400">
                        <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="scope" value="chapter" checked={searchScope === 'chapter'} onChange={() => setSearchScope('chapter')} className="accent-red-500"/> Current Chapter</label>
                        <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="scope" value="bible" checked={searchScope === 'bible'} onChange={() => setSearchScope('bible')} className="accent-red-500"/> Entire Bible</label>
                    </div>
                </form>

                <div className="flex justify-end items-center gap-2 mb-4 border-t border-gray-700 pt-4">
                    <span className="text-sm text-gray-400">Highlighter</span>
                    <button onClick={() => setHighlighterMode(!highlighterMode)} className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${highlighterMode ? 'bg-red-600' : 'bg-gray-600'}`}>
                        <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${highlighterMode ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </div>

                <div className="flex-grow overflow-y-auto pr-2 select-text" onMouseUp={handleHighlight}>
                    {loading && <div className="flex justify-center items-center h-full"><LoadingSpinner /></div>}
                    {error && <div className="text-red-400 text-center">{error}</div>}
                    {!loading && !error && (
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                {content1.map(v => (
                                    <p key={v.verse} className={`mb-2 transition-colors ${selectedVerse?.book === v.book_name && selectedVerse.chapter === v.chapter && selectedVerse.verse === v.verse ? 'text-red-500' : ''}`}>
                                        <sup onClick={!highlighterMode ? () => onVerseSelect({ book: v.book_name, chapter: v.chapter, verse: v.verse, text: v.text }) : undefined} className={`font-bold pr-2 transition-colors duration-200 ${!highlighterMode ? 'cursor-pointer hover:text-red-600' : 'cursor-default text-gray-500'}`}>{v.verse}</sup>
                                        {highlightText(v.text, localSearchTerm)}
                                    </p>
                                ))}
                            </div>
                            <div>
                                {content1.map(v1 => {
                                    const v2 = content2.find(v => v.verse === v1.verse);
                                    return (
                                        <div key={v1.verse} className="flex items-start">
                                            <p className="flex-grow mb-2">{v2?.text ? highlightText(v2.text, localSearchTerm) : ''}</p>
                                            <button onClick={() => handleAddVerse(v1)} title="Add Verse to Sermon" className="ml-2 text-gray-500 hover:text-red-600 transition-all duration-200 transform hover:scale-110 active:scale-95 flex-shrink-0">
                                                <AddIcon className="h-4 w-4" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Search Results Modal */}
            {isSearchModalOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeInUp" style={{ animationDuration: '0.2s' }}>
                    <div className="bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-2xl flex flex-col" style={{ height: '80vh' }}>
                        <h3 className="text-xl font-bold mb-4">Search Results for "{searchQuery}"</h3>
                        <div className="flex-grow overflow-y-auto bg-gray-900 p-4 rounded-md border border-gray-700">
                            {searchResults.length > 0 ? (
                                <ul className="space-y-4">
                                    {searchResults.map((result, index) => (
                                        <li key={index} className="border-b border-gray-700 pb-3 last:border-b-0">
                                            <button onClick={() => handleResultClick(result)} className="w-full text-left group">
                                                <p className="font-bold text-red-400 group-hover:text-red-300 transition-colors">{result.book} {result.chapter}:{result.verse}</p>
                                                <p className="text-gray-300 mt-1">"{result.text}"</p>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-gray-400 text-center">No results found.</p>
                            )}
                        </div>
                        <div className="text-right mt-6">
                            <button onClick={() => setIsSearchModalOpen(false)} className="text-sm bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-md transition-colors duration-200">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default BibleReader;