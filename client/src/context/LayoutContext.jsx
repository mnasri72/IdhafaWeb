import React, { createContext, useContext, useState, useEffect } from 'react';

const LayoutContext = createContext();

export const LayoutProvider = ({ children }) => {
    const [layoutType, setLayoutType] = useState(() => {
        return localStorage.getItem('layoutType') || null; // null means not chosen yet
    });

    const updateLayout = (type) => {
        setLayoutType(type);
        localStorage.setItem('layoutType', type);
    };

    return (
        <LayoutContext.Provider value={{ layoutType, updateLayout }}>
            {children}
        </LayoutContext.Provider>
    );
};

export const useLayout = () => {
    const context = useContext(LayoutContext);
    if (!context) {
        throw new Error('useLayout must be used within a LayoutProvider');
    }
    return context;
};
