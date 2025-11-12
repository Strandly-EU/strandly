/**
 * Form validation utilities for stylist onboarding and profile editing
 */

export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any) => string | null;
  message?: string;
}

export interface ValidationRules {
  [key: string]: ValidationRule;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  warnings: Record<string, string>;
}

/**
 * Stylist onboarding validation rules
 */
export const stylistOnboardingRules: ValidationRules = {
  head_line: {
    required: true,
    minLength: 5,
    maxLength: 100,
    message: 'Headline must be between 5 and 100 characters'
  },
  bio: {
    required: true,
    minLength: 50,
    maxLength: 1000,
    message: 'Bio must be between 50 and 1000 characters'
  },
  phone_number: {
    required: true,
    pattern: /^\+?[1-9]\d{1,14}$/,
    message: 'Please enter a valid phone number'
  },
  social_instagram: {
    pattern: /^[a-zA-Z0-9._]+$/,
    message: 'Instagram handle is invalid (letters, numbers, dots, underscores only)'
  },
  social_website: {
    pattern: /^https?:\/\/.+/,
    message: 'Website must be a valid URL starting with http:// or https://'
  },
  booking_url: {
    pattern: /^https?:\/\/.+/,
    message: 'Booking URL must be a valid URL starting with http:// or https://'
  },
  skills: {
    required: true,
    custom: (value: number[]) => {
      if (!value || value.length === 0) {
        return 'Please select at least one skill/service';
      }
      return null;
    }
  }
};

/**
 * Validate a single field
 */
export function validateField(
  fieldName: string,
  value: any,
  rules: ValidationRule
): string | null {
  if (!rules) return null;

  // Required check
  if (rules.required) {
    if (value === null || value === undefined || value === '') {
      return rules.message || `${fieldName} is required`;
    }
    if (Array.isArray(value) && value.length === 0) {
      return rules.message || `${fieldName} is required`;
    }
  }

  // Skip other validations if value is empty and not required
  if (!value || (Array.isArray(value) && value.length === 0)) {
    return null;
  }

  // Min length check
  if (rules.minLength && typeof value === 'string') {
    if (value.length < rules.minLength) {
      return rules.message || `${fieldName} must be at least ${rules.minLength} characters`;
    }
  }

  // Max length check
  if (rules.maxLength && typeof value === 'string') {
    if (value.length > rules.maxLength) {
      return rules.message || `${fieldName} must be no more than ${rules.maxLength} characters`;
    }
  }

  // Pattern check
  if (rules.pattern && typeof value === 'string') {
    if (!rules.pattern.test(value)) {
      return rules.message || `${fieldName} format is invalid`;
    }
  }

  // Custom validation
  if (rules.custom) {
    const customError = rules.custom(value);
    if (customError) {
      return customError;
    }
  }

  return null;
}

/**
 * Validate form data against rules
 */
export function validateForm(
  data: Record<string, any>,
  rules: ValidationRules,
  step?: number
): ValidationResult {
  const errors: Record<string, string> = {};
  const warnings: Record<string, string> = {};

  // Step-specific validation
  const stepRules: Record<number, string[]> = {
    1: ['head_line', 'bio', 'phone_number'], // Profile Details
    2: [], // Business Details (all optional)
    3: ['skills'], // Skills
    4: [], // Availability (optional)
    5: [] // Images (optional)
  };

  const fieldsToValidate = step ? stepRules[step] || Object.keys(rules) : Object.keys(rules);

  fieldsToValidate.forEach(fieldName => {
    const rule = rules[fieldName];
    if (!rule) return;

    const value = data[fieldName];
    const error = validateField(fieldName, value, rule);

    if (error) {
      if (rule.required) {
        errors[fieldName] = error;
      } else {
        warnings[fieldName] = error;
      }
    }
  });

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings
  };
}

/**
 * Validate availability data
 */
export function validateAvailability(availability: Record<string, any>): ValidationResult {
  const errors: Record<string, string> = {};
  const warnings: Record<string, string> = {};

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  days.forEach(day => {
    const dayData = availability[day];
    if (!dayData) return;

    if (!dayData.closed) {
      if (!dayData.start || !dayData.end) {
        warnings[day] = `${day} is open but missing start or end time`;
      } else {
        // Validate time format
        const timePattern = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
        if (!timePattern.test(dayData.start) || !timePattern.test(dayData.end)) {
          errors[day] = `${day} has invalid time format (use HH:MM)`;
        } else {
          // Validate start < end
          const [startHour, startMin] = dayData.start.split(':').map(Number);
          const [endHour, endMin] = dayData.end.split(':').map(Number);
          const startMinutes = startHour * 60 + startMin;
          const endMinutes = endHour * 60 + endMin;

          if (startMinutes >= endMinutes) {
            errors[day] = `${day} start time must be before end time`;
          }
        }
      }
    }
  });

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings
  };
}

/**
 * Sanitize form data
 */
export function sanitizeFormData(data: Record<string, any>): Record<string, any> {
  const sanitized: Record<string, any> = {};

  Object.keys(data).forEach(key => {
    const value = data[key];

    if (typeof value === 'string') {
      // Trim whitespace
      sanitized[key] = value.trim();
    } else if (Array.isArray(value)) {
      // Filter out empty values
      sanitized[key] = value.filter(v => v !== null && v !== undefined && v !== '');
    } else {
      sanitized[key] = value;
    }
  });

  return sanitized;
}



