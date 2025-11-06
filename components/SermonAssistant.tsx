import React, { useState } from 'react';
import { SermonAssistantTool, SermonNote } from '../types';
import { getSermonAssistantResult } from '../services/geminiService';
import { AddIcon } from './icons';
import LoadingSpinner from './LoadingSpinner';

interface SermonAssistantProps {
    addNoteToSermon: (note: SermonNote) => void;
}

const SermonAssistant: React.FC<SermonAssistantProps> = ({ addNoteToSermon }) => {
    const [tool, setTool] = useState<SermonAssistantTool>(SermonAssistantTool.SermonTopic);
    const [query, setQuery] = useState('');
    const [result, setResult] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerate = async () => {
        if (!query.trim()) return;
        
        setLoading(true);
        setError(null);
        setResult('');

        try {
            const res = await getSermonAssistantResult(query, tool);
            setResult(res);
        } catch (err) {
            setError(`Failed to get results. Please try again.`);
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    
    const handleAddNote = () => {
        if (!result) return;
        addNoteToSermon({
            id: crypto.randomUUID(),
            type: 'assistant',
            content: result,
            source: `${tool} for "${query}"`
        });
        setResult('');
        setQuery('');
    };

    return (
        <div className="bg-gray-900 rounded-lg shadow-lg p-4 h-full flex flex-col">
            <h2 className="text-xl font-bold mb-4">Sermon Assistant</h2>
            
            <div className="mb-4">
                <label htmlFor="assistant-tool-select" className="block text-sm font-medium text-gray-400 mb-1">I need help with...</label>
                <select 
                    id="assistant-tool-select"
                    value={tool} 
                    onChange={e => setTool(e.target.value as SermonAssistantTool)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                    {Object.values(SermonAssistantTool).map(t => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                </select>
            </div>

            <div className="mb-4">
                 <label htmlFor="assistant-query" className="block text-sm font-medium text-gray-400 mb-1">Theme or Scripture</label>
                <textarea
                    id="assistant-query"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="e.g., 'forgiveness' or 'John 3:16'"
                    className="w-full bg-gray-800 border border-gray-600 rounded-md p-2 text-white h-20 resize-none focus:outline-none focus:ring-2 focus:ring-red-500"
                />
            </div>

            <button 
                onClick={handleGenerate} 
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95 disabled:bg-gray-500 disabled:scale-100"
                disabled={loading || !query.trim()}
            >
                {loading ? <LoadingSpinner /> : 'Generate Ideas'}
            </button>

            <div className="flex-grow overflow-y-auto pr-2 mt-4">
                {error && <p className="text-red-400">{error}</p>}
                {result && (
                    <div className="whitespace-pre-wrap text-gray-300 bg-gray-800 p-3 rounded-md animate-fadeInUp">{result}</div>
                )}
            </div>

            {result && !loading && (
                <div className="mt-auto border-t border-gray-700 pt-4 flex justify-end">
                    <button onClick={handleAddNote} className="flex items-center space-x-2 text-sm bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-3 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95">
                        <AddIcon className="h-4 w-4" />
                        <span>Add to Sermon</span>
                    </button>
                </div>
            )}
        </div>
    );
};

export default SermonAssistant;