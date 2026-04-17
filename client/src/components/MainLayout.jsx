import React from 'react';
import { useLayout } from '../context/LayoutContext';
import Layout from './Layout';
import ClassicLayout from './ClassicLayout';
import LayoutSelectionModal from './LayoutSelectionModal';
import SocialSidebar from './SocialSidebar';

const MainLayout = () => {
    const { layoutType } = useLayout();

    // If no layout is selected, we still render the Modern Layout (Layout) 
    // in the background while the Selection Modal is open.
    const SelectedLayout = layoutType === 'classic' ? ClassicLayout : Layout;

    return (
        <>
            <LayoutSelectionModal />
            <SelectedLayout />
            <SocialSidebar />
        </>
    );
};

export default MainLayout;
