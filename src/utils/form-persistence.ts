/**
 * Form data persistence utilities
 * Saves form data to localStorage for recovery
 */

const STORAGE_PREFIX = 'stylist_form_';

/**
 * Save form data to localStorage
 */
export function saveFormData(key: string, data: any): void {
  try {
    const storageKey = `${STORAGE_PREFIX}${key}`;
    const serialized = JSON.stringify({
      data,
      timestamp: new Date().toISOString()
    });
    localStorage.setItem(storageKey, serialized);
  } catch (error) {
    console.warn('Failed to save form data to localStorage:', error);
  }
}

/**
 * Load form data from localStorage
 */
export function loadFormData(key: string): any | null {
  try {
    const storageKey = `${STORAGE_PREFIX}${key}`;
    const item = localStorage.getItem(storageKey);
    if (!item) return null;

    const parsed = JSON.parse(item);
    
    // Check if data is older than 7 days
    const timestamp = new Date(parsed.timestamp);
    const daysSince = (Date.now() - timestamp.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince > 7) {
      localStorage.removeItem(storageKey);
      return null;
    }

    return parsed.data;
  } catch (error) {
    console.warn('Failed to load form data from localStorage:', error);
    return null;
  }
}

/**
 * Clear form data from localStorage
 */
export function clearFormData(key: string): void {
  try {
    const storageKey = `${STORAGE_PREFIX}${key}`;
    localStorage.removeItem(storageKey);
  } catch (error) {
    console.warn('Failed to clear form data from localStorage:', error);
  }
}

/**
 * Create a backup of form data before submission
 */
export function createFormBackup(key: string, data: any): string {
  const backupId = `${key}_${Date.now()}`;
  saveFormData(backupId, data);
  return backupId;
}

/**
 * Restore form data from backup
 */
export function restoreFormBackup(backupId: string): any | null {
  return loadFormData(backupId);
}



