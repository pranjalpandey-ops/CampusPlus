import React, { createContext, useContext, useState } from 'react';

const DrawerContext = createContext();

export const DrawerProvider = ({ children }) => {
  const [isControlDrawerOpen, setIsControlDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('reservation'); // 'reservation' | 'dispatch'
  const [podModalOpen, setPodModalOpen] = useState(false);

  const toggleControlDrawer = () => setIsControlDrawerOpen((prev) => !prev);
  const openControlDrawer = () => setIsControlDrawerOpen(true);
  const closeControlDrawer = () => setIsControlDrawerOpen(false);

  return (
    <DrawerContext.Provider
      value={{
        isControlDrawerOpen,
        toggleControlDrawer,
        openControlDrawer,
        closeControlDrawer,
        activeTab,
        setActiveTab,
        podModalOpen,
        setPodModalOpen,
      }}
    >
      {children}
    </DrawerContext.Provider>
  );
};

export const useDrawer = () => useContext(DrawerContext);
