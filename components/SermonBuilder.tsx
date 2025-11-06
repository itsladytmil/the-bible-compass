import React, { useState, useRef, useEffect } from 'react';
import type { SermonNote, OutlineFormat } from '../types';
import { PresentationIcon, ExitPresentationIcon, TrashIcon, HeadingIcon, TextIcon, AddIcon, LightbulbIcon, EditIcon, OutlineIcon, CopyIcon, CheckIcon } from './icons';
import { generateSermonOutline } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';


interface SermonBuilderProps {
    notes: SermonNote[];
    setNotes: (notes: SermonNote[]) => void;
    isPresentationMode: boolean;
    setPresentationMode: (isPresenting: boolean) => void;
    onClearSermon: () => void;
}

const SermonBuilder: React.FC<SermonBuilderProps> = ({ notes, setNotes, isPresentationMode, setPresentationMode, onClearSermon }) => {
    const [newNoteText, setNewNoteText] = useState('');
    const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
    const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
    const [editedContent, setEditedContent] = useState('');
    const addMenuRef = useRef<HTMLDivElement>(null);
    const editInputRef = useRef<HTMLTextAreaElement | HTMLInputElement>(null);

    // State for outline generation
    const [isGeneratingOutline, setIsGeneratingOutline] = useState(false);
    const [isFormatSelectorOpen, setIsFormatSelectorOpen] = useState(false);
    const [isOutlineModalOpen, setIsOutlineModalOpen] = useState(false);
    const [generatedOutline, setGeneratedOutline] = useState('');
    const [isOutlineCopied, setIsOutlineCopied] = useState(false);


    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (addMenuRef.current && !addMenuRef.current.contains(event.target as Node)) {
                setIsAddMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [addMenuRef]);

    useEffect(() => {
        if (editingNoteId && editInputRef.current) {
            editInputRef.current.focus();
            // Move cursor to end
            const el = editInputRef.current;
            if (el.setSelectionRange) {
              const len = el.value.length * 2;
              setTimeout(() => {
                el.setSelectionRange(len, len);
              }, 1);
            }
        }
    }, [editingNoteId]);

    const addNote = (type: 'text' | 'heading') => {
        if (!newNoteText.trim()) return;
        const newNote: SermonNote = {
            id: crypto.randomUUID(),
            type,
            content: newNoteText,
        };
        setNotes([...notes, newNote]);
        setNewNoteText('');
    };
    
    const deleteNote = (id: string) => {
        setNotes(notes.map(note => note.id === id ? { ...note, isDeleting: true } : note));
        setTimeout(() => {
            setNotes(prevNotes => prevNotes.filter(note => note.id !== id));
        }, 300);
    };

    const handleStartEdit = (note: SermonNote) => {
        setEditingNoteId(note.id);
        setEditedContent(note.content);
    };

    const handleCancelEdit = () => {
        setEditingNoteId(null);
        setEditedContent('');
    };

    const handleSaveEdit = (id: string) => {
        const updatedNotes = notes.map(n => n.id === id ? { ...n, content: editedContent } : n);
        setNotes(updatedNotes);
        setEditingNoteId(null);
        setEditedContent('');
    };
    
    const handleGenerateOutline = async (format: OutlineFormat) => {
        setIsFormatSelectorOpen(false);
        setIsGeneratingOutline(true);
        setGeneratedOutline('');
        try {
            const outline = await generateSermonOutline(notes, format);
            setGeneratedOutline(outline);
            setIsOutlineModalOpen(true);
        } catch (error) {
            console.error("Failed to generate outline:", error);
            alert("Sorry, there was an error generating the sermon outline. Please try again.");
        } finally {
            setIsGeneratingOutline(false);
        }
    };

    const handleCopyOutline = () => {
        navigator.clipboard.writeText(generatedOutline).then(() => {
            setIsOutlineCopied(true);
            setTimeout(() => setIsOutlineCopied(false), 2000);
        }).catch(err => {
            console.error('Failed to copy outline: ', err);
        });
    };
    
    const handleAddOutlineToSermon = () => {
        if (window.confirm('This will replace your current sermon notes with the generated outline. Are you sure?')) {
            const newNote: SermonNote = {
                id: crypto.randomUUID(),
                type: 'assistant',
                content: generatedOutline,
                source: 'Generated Outline'
            };
            setNotes([newNote]);
            setIsOutlineModalOpen(false);
        }
    };

    const renderEditableContent = (note: SermonNote) => {
        const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
            if (e.key === 'Enter' && !e.shiftKey && note.type !== 'text') {
                e.preventDefault();
                handleSaveEdit(note.id);
            }
            if (e.key === 'Escape') {
                handleCancelEdit();
            }
        };

        const commonProps = {
            ref: editInputRef as any,
            value: editedContent,
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setEditedContent(e.target.value),
            onKeyDown: handleKeyDown,
            className: "w-full bg-gray-700 border border-gray-500 rounded-md p-2 text-white resize-none focus:outline-none focus:ring-2 focus:ring-red-500"
        };
        
        return (
             <div className="my-2">
                {note.type === 'heading' ? (
                    <input {...commonProps} type="text" />
                ) : (
                    <textarea {...commonProps} rows={4} />
                )}
                <div className="flex justify-end space-x-2 mt-2">
                    <button onClick={handleCancelEdit} className="text-sm bg-gray-600 hover:bg-gray-700 text-white font-semibold py-1 px-3 rounded-md transition-colors duration-200">Cancel</button>
                    <button onClick={() => handleSaveEdit(note.id)} className="text-sm bg-red-600 hover:bg-red-700 text-white font-semibold py-1 px-3 rounded-md transition-colors duration-200">Save</button>
                </div>
            </div>
        )
    };

    const renderNote = (note: SermonNote) => {
        if (editingNoteId === note.id) {
            return renderEditableContent(note);
        }

        switch (note.type) {
            case 'verse':
                return (
                    <div className="p-3 bg-red-900/50 rounded-md">
                        <p className="italic text-red-200">"{note.content}"</p>
                        <p className="text-right font-semibold text-sm text-red-300 mt-1">{note.reference}</p>
                    </div>
                );
            case 'illustration':
                return (
                    <div className="p-3 bg-purple-900/50 rounded-md">
                        <p className="text-purple-200">{note.content}</p>
                        <p className="text-right font-semibold text-sm text-purple-300 mt-1">Illustration for {note.reference}</p>
                    </div>
                );
            case 'highlight':
                 return (
                    <div className="p-3 bg-yellow-900/40 border-l-4 border-yellow-500 rounded-md">
                        <p className="italic text-yellow-200">"{note.content}"</p>
                        {note.source && <p className="text-right font-semibold text-xs text-yellow-400 mt-1">{note.source}</p>}
                    </div>
                );
            case 'assistant':
                return (
                    <div className="p-3 bg-blue-900/50 rounded-md">
                        <div className="flex items-start space-x-3">
                            <LightbulbIcon className="h-5 w-5 text-blue-300 mt-1 flex-shrink-0" />
                            <div className="flex-grow">
                                <p className="text-blue-200 whitespace-pre-wrap">{note.content}</p>
                                {note.source && <p className="text-right font-semibold text-xs text-blue-400 mt-2">Generated: {note.source}</p>}
                            </div>
                        </div>
                    </div>
                );
            case 'heading':
                 return <h2 className={`font-bold mt-4 mb-2 pb-1 border-b border-gray-600 ${isPresentationMode ? 'text-4xl' : 'text-2xl'}`}>{note.content}</h2>
            case 'text':
                return <p className={`${isPresentationMode ? 'text-2xl my-4' : 'my-2'}`}>{note.content}</p>;
        }
    };
    
    if (isPresentationMode) {
        return (
            <div className="h-screen bg-gray-900 text-gray-100 p-8 flex flex-col">
                <div className="flex-grow overflow-y-auto pr-4">
                    {notes.map(note => <div key={note.id} className="animate-fadeInUp">{renderNote(note)}</div>)}
                </div>
                <button onClick={() => setPresentationMode(false)} className="fixed top-4 right-4 bg-gray-700 hover:bg-gray-600 text-white p-3 rounded-full shadow-lg transition-all duration-200 transform hover:scale-110 active:scale-95">
                    <ExitPresentationIcon className="h-6 w-6" />
                </button>
            </div>
        )
    }

    return (
        <>
            <div className="bg-gray-900 rounded-lg shadow-lg p-4 h-full flex flex-col">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-3">
                        <h2 className="text-xl font-bold">Sermon Builder</h2>
                        {notes.length > 0 && !editingNoteId && (
                             <button
                                onClick={onClearSermon}
                                title="Clear Sermon"
                                className="text-gray-500 hover:text-red-600 transition-all duration-200 transform hover:scale-110 active:scale-95"
                            >
                                <TrashIcon className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                    <div className="flex items-center space-x-2">
                         {notes.length > 0 && !editingNoteId && (
                            <button
                                onClick={() => setIsFormatSelectorOpen(true)}
                                className="flex items-center space-x-2 text-sm bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95 disabled:bg-gray-500 disabled:cursor-not-allowed"
                                title="Generate Sermon Outline"
                                disabled={isGeneratingOutline}
                            >
                                {isGeneratingOutline ? <LoadingSpinner /> : <OutlineIcon className="h-5 w-5" />}
                                <span>{isGeneratingOutline ? 'Generating...' : 'Outline'}</span>
                            </button>
                        )}
                         <button onClick={() => setPresentationMode(true)} className="flex items-center space-x-2 text-sm bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-3 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95">
                            <PresentationIcon className="h-5 w-5" />
                            <span>Present</span>
                        </button>
                    </div>
                </div>
                <div className="flex-grow overflow-y-auto mb-4 pr-2 space-y-3">
                    {notes.length === 0 && <p className="text-gray-500 text-center mt-8">Add verses and notes to build your sermon.</p>}
                    {notes.map(note => (
                         <div key={note.id} className={`relative group ${note.isDeleting ? 'animate-fadeOut' : 'animate-fadeInUp'}`}>
                             {renderNote(note)}
                             {editingNoteId !== note.id && (
                                 <div className="absolute -top-2 -right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                    <button onClick={() => handleStartEdit(note)} className="bg-blue-600/80 hover:bg-blue-500 text-white p-1.5 rounded-full transition-all duration-200 transform hover:scale-110 active:scale-95">
                                        <EditIcon className="h-3 w-3" />
                                    </button>
                                    <button onClick={() => deleteNote(note.id)} className="bg-red-600/80 hover:bg-red-500 text-white p-1.5 rounded-full transition-all duration-200 transform hover:scale-110 active:scale-95">
                                        <TrashIcon className="h-3 w-3" />
                                    </button>
                                 </div>
                             )}
                         </div>
                    ))}
                </div>
                <div className="mt-auto border-t border-gray-700 pt-4">
                    <textarea
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                        placeholder="Type your notes here..."
                        className="w-full bg-gray-800 border border-gray-600 rounded-md p-2 text-white h-24 resize-none focus:outline-none focus:ring-2 focus:ring-red-500"
                        disabled={!!editingNoteId}
                    />
                    <div className="flex justify-end mt-2">
                        <div className="relative" ref={addMenuRef}>
                            <button 
                                onClick={() => setIsAddMenuOpen(!isAddMenuOpen)} 
                                className="flex items-center space-x-2 text-sm bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-3 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95 disabled:bg-gray-500 disabled:scale-100"
                                disabled={!!editingNoteId}
                            >
                                <AddIcon className="h-4 w-4" />
                                <span>Add</span>
                            </button>
                            {isAddMenuOpen && (
                                <div className="absolute bottom-full right-0 mb-2 w-40 bg-gray-700 rounded-md shadow-lg z-10 border border-gray-600 origin-bottom-right animate-fadeInUp">
                                    <button onClick={() => { addNote('heading'); setIsAddMenuOpen(false); }} className="w-full text-left flex items-center space-x-2 px-3 py-2 text-sm text-gray-200 hover:bg-gray-600 rounded-t-md transition-colors duration-200">
                                        <HeadingIcon className="h-4 w-4" />
                                        <span>Add Heading</span>
                                    </button>
                                    <button onClick={() => { addNote('text'); setIsAddMenuOpen(false); }} className="w-full text-left flex items-center space-x-2 px-3 py-2 text-sm text-gray-200 hover:bg-gray-600 rounded-b-md transition-colors duration-200">
                                        <TextIcon className="h-4 w-4" />
                                        <span>Add Text Note</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Format Selector Modal */}
            {isFormatSelectorOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeInUp" style={{ animationDuration: '0.2s' }}>
                    <div className="bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-sm">
                        <h3 className="text-xl font-bold mb-4">Choose Outline Format</h3>
                        <div className="space-y-3">
                            <button onClick={() => handleGenerateOutline('Roman Numeral')} className="w-full text-center bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-md transition-all duration-200">
                                Roman Numeral (I, A, 1, a)
                            </button>
                            <button onClick={() => handleGenerateOutline('Bullet Points')} className="w-full text-center bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-md transition-all duration-200">
                                Bullet Points (•, -, *)
                            </button>
                        </div>
                        <div className="text-right mt-6">
                            <button onClick={() => setIsFormatSelectorOpen(false)} className="text-sm bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-md transition-colors duration-200">
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            {/* Outline Display Modal */}
            {isOutlineModalOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fadeInUp" style={{ animationDuration: '0.2s' }}>
                    <div className="bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-2xl flex flex-col" style={{ height: '80vh' }}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold">Generated Sermon Outline</h3>
                             <button
                                onClick={handleCopyOutline}
                                className="text-gray-400 hover:text-white p-1.5 bg-gray-700 hover:bg-gray-600 rounded-md transition-all duration-200 transform hover:scale-110 active:scale-95 flex items-center space-x-1.5"
                                title="Copy outline to clipboard"
                            >
                                {isOutlineCopied ? (
                                    <span className="flex items-center space-x-1 text-green-400">
                                        <CheckIcon className="h-4 w-4" />
                                        <span className="text-xs">Copied!</span>
                                    </span>
                                ) : (
                                    <>
                                        <CopyIcon className="h-4 w-4" />
                                        <span className="text-xs">Copy</span>
                                    </>
                                )}
                            </button>
                        </div>
                        <div className="flex-grow overflow-y-auto bg-gray-900 p-4 rounded-md border border-gray-700">
                            <pre className="whitespace-pre-wrap text-gray-300 font-sans">{generatedOutline}</pre>
                        </div>
                        <div className="flex justify-end items-center mt-6 space-x-2">
                            <button
                                onClick={handleAddOutlineToSermon}
                                className="text-sm bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-md transition-all duration-200 transform hover:scale-105 active:scale-95"
                            >
                                Add to Sermon
                            </button>
                            <button onClick={() => setIsOutlineModalOpen(false)} className="text-sm bg-gray-600 hover:bg-gray-700 text-white font-semibold py-2 px-4 rounded-md transition-colors duration-200">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default SermonBuilder;