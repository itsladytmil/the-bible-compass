import React from 'react';
import type { HistoryEntry } from '../types';
import { HistoryIcon, TrashIcon } from './icons';

interface ReadingHistoryProps {
    history: HistoryEntry[];
    onSelect: (book: string, chapter: number) => void;
    onClear: () => void;
}

const ReadingHistory: React.FC<ReadingHistoryProps> = ({ history, onSelect, onClear }) => {
    return (
        <div className="bg-gray-900 rounded-lg shadow-lg p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                    <HistoryIcon className="h-5 w-5 text-red-500" />
                    <h3 className="text-lg font-bold">Reading History</h3>
                </div>
                {history.length > 0 && (
                    <button
                        onClick={onClear}
                        title="Clear History"
                        className="text-gray-500 hover:text-red-600 transition-all duration-200 transform hover:scale-110 active:scale-95"
                    >
                        <TrashIcon className="h-4 w-4" />
                    </button>
                )}
            </div>
            {history.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">Your recently viewed chapters will appear here.</p>
            ) : (
                <div className="overflow-y-auto max-h-48 pr-2">
                    <ul className="space-y-1">
                        {history.map((item, index) => (
                            <li key={`${item.book}-${item.chapter}-${index}`}>
                                <button
                                    onClick={() => onSelect(item.book, item.chapter)}
                                    className="w-full text-left text-gray-300 hover:bg-gray-800 hover:text-white rounded-md px-3 py-1.5 transition-colors duration-200 text-sm"
                                >
                                    {item.book} {item.chapter}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default ReadingHistory;