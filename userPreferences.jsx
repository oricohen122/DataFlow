// Local storage utilities for user preferences

const PREFERENCES_KEY = 'dataflow_user_preferences';

const defaultPreferences = {
  excludedEmails: "ori.cohen@glossai.co, vilie.bautista@glossai.co",
  f1Threshold: 90,
  defaultDepartment: "",
  defaultOwner: "",
  googleFolderId: "", // NEW: Default Google Drive folder/Shared Drive ID
  hasSeenOnboarding: false,
};

export const getUserPreferences = () => {
  try {
    const stored = localStorage.getItem(PREFERENCES_KEY);
    if (stored) {
      return { ...defaultPreferences, ...JSON.parse(stored) };
    }
  } catch (error) {
    console.warn('Failed to load user preferences:', error);
  }
  return defaultPreferences;
};

export const saveUserPreferences = (preferences) => {
  try {
    const current = getUserPreferences();
    const updated = { ...current, ...preferences };
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(updated));
    
    // Also save googleFolderId to the specific key for backward compatibility
    if (updated.googleFolderId) {
      localStorage.setItem('b44_targetFolderId', updated.googleFolderId);
    }
    
    return updated;
  } catch (error) {
    console.error('Failed to save user preferences:', error);
    return preferences;
  }
};

export const resetUserPreferences = () => {
  try {
    localStorage.removeItem(PREFERENCES_KEY);
    localStorage.removeItem('b44_targetFolderId'); // Also clear the specific key
    return defaultPreferences;
  } catch (error) {
    console.error('Failed to reset preferences:', error);
    return defaultPreferences;
  }
};