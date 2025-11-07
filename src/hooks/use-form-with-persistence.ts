/**
 * Custom hook for form handling with persistence and error handling
 */

import { useState, useEffect, useCallback } from 'react';
import { saveFormData, loadFormData, clearFormData, createFormBackup } from '@/utils/form-persistence';
import { validateForm, sanitizeFormData, ValidationRules } from '@/utils/form-validation';
import { parseApiError, getUserFriendlyError, logFormError, isRetryableError } from '@/utils/form-error-handler';
import { toast } from '@/hooks/use-toast';

export interface UseFormWithPersistenceOptions<T> {
  storageKey: string;
  validationRules?: ValidationRules;
  initialData?: T;
  onSuccess?: (data: T) => void | Promise<void>;
  onError?: (error: string) => void;
  autoSave?: boolean;
  autoSaveDelay?: number;
}

export interface UseFormWithPersistenceReturn<T> {
  formData: T;
  errors: Record<string, string>;
  warnings: Record<string, string>;
  isSubmitting: boolean;
  isValid: boolean;
  setFormData: (data: T | ((prev: T) => T)) => void;
  setFieldValue: (field: keyof T, value: any) => void;
  setFieldError: (field: keyof T, error: string) => void;
  clearFieldError: (field: keyof T) => void;
  validate: (step?: number) => boolean;
  submit: (submitFn: (data: T) => Promise<any>, options?: { showSuccess?: boolean; successMessage?: string }) => Promise<boolean>;
  reset: () => void;
  loadSavedData: () => void;
}

export function useFormWithPersistence<T extends Record<string, any>>(
  options: UseFormWithPersistenceOptions<T>
): UseFormWithPersistenceReturn<T> {
  const {
    storageKey,
    validationRules = {},
    initialData = {} as T,
    onSuccess,
    onError,
    autoSave = true,
    autoSaveDelay = 2000
  } = options;

  const [formData, setFormDataState] = useState<T>(() => {
    const saved = loadFormData(storageKey);
    return saved || initialData;
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [warnings, setWarnings] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [autoSaveTimer, setAutoSaveTimer] = useState<NodeJS.Timeout | null>(null);

  // Auto-save functionality
  useEffect(() => {
    if (!autoSave) return;

    if (autoSaveTimer) {
      clearTimeout(autoSaveTimer);
    }

    const timer = setTimeout(() => {
      saveFormData(storageKey, formData);
    }, autoSaveDelay);

    setAutoSaveTimer(timer);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [formData, storageKey, autoSave, autoSaveDelay]);

  // Load saved data on mount
  useEffect(() => {
    const saved = loadFormData(storageKey);
    if (saved) {
      setFormDataState(saved);
    }
  }, [storageKey]);

  const setFormData = useCallback((data: T | ((prev: T) => T)) => {
    setFormDataState(prev => {
      const newData = typeof data === 'function' ? data(prev) : data;
      return newData;
    });
  }, []);

  const setFieldValue = useCallback((field: keyof T, value: any) => {
    setFormDataState(prev => ({ ...prev, [field]: value }));
    // Clear error for this field
    if (errors[field as string]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field as string];
        return newErrors;
      });
    }
  }, [errors]);

  const setFieldError = useCallback((field: keyof T, error: string) => {
    setErrors(prev => ({ ...prev, [field as string]: error }));
  }, []);

  const clearFieldError = useCallback((field: keyof T) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[field as string];
      return newErrors;
    });
  }, []);

  const validate = useCallback((step?: number): boolean => {
    const sanitized = sanitizeFormData(formData);
    const result = validateForm(sanitized, validationRules, step);
    
    setErrors(result.errors);
    setWarnings(result.warnings);
    
    return result.valid;
  }, [formData, validationRules]);

  const submit = useCallback(async (
    submitFn: (data: T) => Promise<any>,
    options: { showSuccess?: boolean; successMessage?: string } = {}
  ): Promise<boolean> => {
    const { showSuccess = true, successMessage = 'Saved successfully!' } = options;

    // Validate before submit
    if (!validate()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form before submitting.',
        variant: 'destructive'
      });
      return false;
    }

    setIsSubmitting(true);
    const sanitized = sanitizeFormData(formData);
    
    // Create backup before submission
    const backupId = createFormBackup(storageKey, sanitized);

    try {
      const result = await submitFn(sanitized);

      // Clear saved data on success
      clearFormData(storageKey);

      if (showSuccess) {
        toast({
          title: 'Success',
          description: successMessage,
          variant: 'default'
        });
      }

      if (onSuccess) {
        await onSuccess(sanitized);
      }

      return true;
    } catch (error: any) {
      const parsedError = parseApiError(error);
      const userMessage = getUserFriendlyError(parsedError);

      logFormError('form submission', error, { storageKey, backupId });

      // Show error toast
      toast({
        title: 'Error',
        description: userMessage,
        variant: 'destructive'
      });

      if (onError) {
        onError(userMessage);
      }

      // If retryable, offer to retry
      if (isRetryableError(error)) {
        // Could add retry logic here
      }

      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, validate, storageKey, onSuccess, onError]);

  const reset = useCallback(() => {
    setFormDataState(initialData);
    setErrors({});
    setWarnings({});
    clearFormData(storageKey);
  }, [initialData, storageKey]);

  const loadSavedData = useCallback(() => {
    const saved = loadFormData(storageKey);
    if (saved) {
      setFormDataState(saved);
      toast({
        title: 'Form data restored',
        description: 'Your previous form data has been restored.',
        variant: 'default'
      });
    }
  }, [storageKey]);

  const isValid = Object.keys(errors).length === 0;

  return {
    formData,
    errors,
    warnings,
    isSubmitting,
    isValid,
    setFormData,
    setFieldValue,
    setFieldError,
    clearFieldError,
    validate,
    submit,
    reset,
    loadSavedData
  };
}

