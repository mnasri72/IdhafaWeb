import React from 'react';
import { useLayout } from '../context/LayoutContext';

const LayoutSelectionModal = () => {
    const { layoutType, updateLayout } = useLayout();

    if (layoutType) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden max-w-lg w-full">
                <div className="p-8 text-center">
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">
                        Choisissez votre interface
                    </h2>
                    <p className="text-sm text-gray-500 mb-8">
                        Vous pourrez changer ce choix à tout moment.
                    </p>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Simple */}
                        <button
                            onClick={() => updateLayout('classic')}
                            className="flex flex-col items-center p-6 border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50/50 transition-all group cursor-pointer"
                        >
                            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mb-4 text-xl group-hover:bg-blue-100">
                                🖥️
                            </div>
                            <h3 className="text-sm font-semibold text-gray-900 mb-1">Simple</h3>
                            <p className="text-xs text-gray-500 leading-relaxed">
                                Propre et professionnel
                            </p>
                        </button>

                        {/* Moderne */}
                        <button
                            onClick={() => updateLayout('modern')}
                            className="flex flex-col items-center p-6 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50/50 transition-all group cursor-pointer"
                        >
                            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mb-4 text-xl group-hover:bg-purple-100">
                                ✨
                            </div>
                            <h3 className="text-sm font-semibold text-gray-900 mb-1">Moderne</h3>
                            <p className="text-xs text-gray-500 leading-relaxed">
                                Dynamique et visuel
                            </p>
                        </button>
                    </div>
                </div>
                <div className="bg-gray-50 px-8 py-3 text-center border-t border-gray-100">
                    <p className="text-[11px] text-gray-400">
                        Ce choix sera enregistré dans votre navigateur.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default LayoutSelectionModal;
