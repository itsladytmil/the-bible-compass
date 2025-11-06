
import React from 'react';
import { CompassIcon } from './icons';

const Header: React.FC = () => {
    return (
        <header className="bg-gray-900/80 backdrop-blur-sm shadow-md sticky top-0 z-10">
            <div className="container mx-auto px-4 py-3">
                <div className="flex items-center space-x-3">
                    <CompassIcon className="h-8 w-8 text-red-600" />
                    <div>
                        <h1 className="text-xl font-bold text-white tracking-tight">The Bible Compass</h1>
                        <p className="text-xs text-gray-400">by The Ministry GPS</p>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
