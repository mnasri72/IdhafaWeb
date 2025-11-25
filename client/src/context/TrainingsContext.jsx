import { createContext, useContext, useState, useCallback } from 'react';

const TrainingsContext = createContext();

export const useTrainings = () => {
  const context = useContext(TrainingsContext);
  if (!context) {
    throw new Error('useTrainings must be used within TrainingsProvider');
  }
  return context;
};

export const TrainingsProvider = ({ children }) => {
  const [trainings, setTrainings] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Force refresh all trainings
  const refreshTrainings = useCallback(() => {
    setRefreshKey(prev => prev + 1);
  }, []);

  // Update a single training in the local state
  const updateTraining = useCallback((id, updatedData) => {
    setTrainings(prev => 
      prev.map(t => t.id === id ? { ...t, ...updatedData } : t)
    );
  }, []);

  // Add or update training
  const syncTraining = useCallback((training) => {
    setTrainings(prev => {
      const exists = prev.find(t => t.id === training.id);
      if (exists) {
        return prev.map(t => t.id === training.id ? { ...t, ...training } : t);
      } else {
        return [...prev, training];
      }
    });
  }, []);

  // Remove training
  const removeTraining = useCallback((id) => {
    setTrainings(prev => prev.filter(t => t.id !== id));
  }, []);

  const value = {
    trainings,
    setTrainings,
    refreshTrainings,
    updateTraining,
    syncTraining,
    removeTraining,
    refreshKey
  };

  return (
    <TrainingsContext.Provider value={value}>
      {children}
    </TrainingsContext.Provider>
  );
};
