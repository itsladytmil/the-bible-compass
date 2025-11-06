import React, { useState, useEffect, useCallback } from 'react';
import type { SelectedVerse, SermonNote } from '../types';
import { StudyTool } from '../types';
import { getCommentary, getCrossReferences, getWordStudy, getIllustration } from '../services/geminiService';
import { AddIcon, CopyIcon, CheckIcon } from './icons';
import LoadingSpinner from './LoadingSpinner';
import { COMMENTARY_TYPES } from '../constants';

interface StudyToolsProps {
    selectedVerse: SelectedVerse | null;
    addIllustrationToSermon: (note: SermonNote) => void;
}

const StudyTools: React.FC<StudyToolsProps> = ({ selectedVerse, addIllustrationToSermon }) => {
    const [activeTool, setActiveTool] = useState<StudyTool>(StudyTool.Commentary);
    const [result, setResult] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [wordStudyTerm, setWordStudyTerm] = useState('');
    const [selectedCommentary, setSelectedCommentary] = useState<string>(COMMENTARY_TYPES[0]);
    const [isCopied, setIsCopied] = useState(false);


    const generateResult = useCallback(async () => {
        if (!selectedVerse) return;

        setLoading(true);
        setError(null);
        setResult('');

        try {
            let res = '';
            const verseRef = `${selectedVerse.book} ${selectedVerse.chapter}:${selectedVerse.verse}`;
            switch (activeTool) {
                case StudyTool.Commentary:
                    res = await getCommentary(verseRef, selectedCommentary);
                    break;
                case StudyTool.CrossReference:
                    res = await getCrossReferences(verseRef);
                    break;
                case StudyTool.WordStudy:
                    if (wordStudyTerm) res = await getWordStudy(wordStudyTerm, verseRef);
                    break;
                case StudyTool.Illustrations:
                    res = await getIllustration(verseRef);
                    break;
            }
            setResult(res);
        } catch (err) {
            setError(`Failed to load ${activeTool}. Please try again.`);
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [activeTool, selectedVerse, wordStudyTerm, selectedCommentary]);

    useEffect(() => {
        if (selectedVerse) {
             if (activeTool === StudyTool.WordStudy && !wordStudyTerm) {
                setResult(''); // Clear result if no term is entered for word study
                return;
            }
            generateResult();
        }
    }, [selectedVerse, activeTool, generateResult, selectedCommentary]);
    
    const handleAddIllustration = () => {
        if (!result || !selectedVerse) return;
        addIllustrationToSermon({
            id: crypto.randomUUID(),
            type: 'illustration',
            content: result,
            reference: `${selectedVerse.book} ${selectedVerse.chapter}:${selectedVerse.verse}`
        });
        setResult('');
    };

    const handleHighlight = () => {
        const selection = window.getSelection()?.toString().trim();
        if (selection && selectedVerse) {
            addIllustrationToSermon({
                id: crypto.randomUUID(),
                type: 'highlight',
                content: selection,
                source: `From ${activeTool} on ${selectedVerse.book} ${selectedVerse.chapter}:${selectedVerse.verse}`
            });
        }
    };

    const handleCopy = () => {
        if (!result) return;
        
        // Strip HTML from the result before copying
        const plainText = new DOMParser().parseFromString(result, 'text/html').body.textContent || "";

        navigator.clipboard.writeText(plainText).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000); // Reset after 2 seconds
        }).catch(err => {
            console.error('Failed to copy text: ', err);
        });
    };

    return (
        <div className="bg-gray-900 rounded-lg shadow-lg p-4 h-full flex flex-col">
            <div className="flex items-center justify-between mb-4">
                 <h2 className="text-xl font-bold">Study Tools</h2>
                 <select 
                    value={activeTool} 
                    onChange={e => setActiveTool(e.target.value as StudyTool)}
                    className="bg-gray-700 border border-gray-600 rounded-md p-2 text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                 >
                    {Object.values(StudyTool).map(tool => (
                        <option key={tool} value={tool}>{tool}</option>
                    ))}
                 </select>
            </div>
            
            {activeTool === StudyTool.Commentary && (
                <div className="mb-4">
                    <select
                        id="commentary-select"
                        value={selectedCommentary}
                        onChange={e => setSelectedCommentary(e.target.value)}
                        className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                        {COMMENTARY_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            )}

            {activeTool === StudyTool.WordStudy && (
                <div className="flex gap-2 mb-4">
                    <input 
                        type="text"
                        value={wordStudyTerm}
                        onChange={(e) => setWordStudyTerm(e.target.value)}
                        placeholder="Enter a word to study"
                        className="flex-grow bg-gray-800 border border-gray-600 rounded-md p-2 text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <button onClick={generateResult} className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95">
                        Study
                    </button>
                </div>
            )}
            
            <div className="flex-grow overflow-y-auto pr-2 select-text" onMouseUp={handleHighlight}>
                {!selectedVerse ? (
                    <p className="text-gray-500 text-center mt-8">Select a verse to begin your study.</p>
                ) : loading ? (
                    <div className="flex justify-center items-center h-full"><LoadingSpinner /></div>
                ) : error ? (
                    <p className="text-red-400">{error}</p>
                ) : (
                     result && (
                        <div className="relative">
                            {activeTool === StudyTool.Commentary && !loading && (
                                <button
                                    onClick={handleCopy}
                                    className="absolute top-0 right-2 z-10 text-gray-400 hover:text-white p-1.5 bg-gray-800 hover:bg-gray-700 rounded-md transition-all duration-200 transform hover:scale-110 active:scale-95 flex items-center space-x-1.5"
                                    title="Copy commentary to clipboard"
                                >
                                    {isCopied ? (
                                        <span className="flex items-center space-x-1 text-green-400">
                                            <CheckIcon className="h-4 w-4" />
                                            <span className="text-xs">Copied!</span>
                                        </span>
                                    ) : (
                                        <CopyIcon className="h-4 w-4" />
                                    )}
                                </button>
                            )}
                            <div className="whitespace-pre-wrap text-gray-300" dangerouslySetInnerHTML={{ __html: result }}></div>
                        </div>
                    )
                )}
            </div>

            {activeTool === StudyTool.Illustrations && result && !loading && (
                <div className="mt-auto border-t border-gray-700 pt-4 flex justify-end gap-2">
                    <button onClick={generateResult} className="text-sm bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-3 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95">
                        Regenerate
                    </button>
                    <button onClick={handleAddIllustration} className="flex items-center space-x-2 text-sm bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-3 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95">
                        <AddIcon className="h-4 w-4" />
                        <span>Add to Sermon</span>
                    </button>
                </div>
            )}
        </div>
    );
};

export default StudyTools;