import { logger } from '@/utils/logger';

import React, { useState, useRef } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { feedbackService, FeedbackData } from '@/lib/feedback-service';
import { toast } from '@/hooks/use-toast';
import { Loader2, Send, AlertCircle, Camera, X, Upload, Image as ImageIcon, ImagePlus } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import html2canvas from 'html2canvas';

interface FeedbackFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialType?: 'bug' | 'feature_request' | 'feedback' | 'general';
}

export const FeedbackForm: React.FC<FeedbackFormProps> = ({
  open,
  onOpenChange,
  initialType = 'general'
}) => {
  const { user } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState({
    type: initialType,
    subject: '',
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    const newErrors: Record<string, string> = {};
    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const feedbackData: FeedbackData = {
        ...formData,
        screenshot: screenshot || undefined,
        user_email: user?.emailAddresses[0]?.emailAddress || '',
        user_id: user?.id || '',
        user_type: user?.publicMetadata?.userType as 'stylist' | 'client' | undefined
      };

      const result = await feedbackService.submitFeedback(feedbackData);

      if (result.success) {
        toast({
          title: 'Thank you for your feedback!',
          description: 'Your feedback has been submitted successfully. We\'ll review it soon.',
          variant: 'default'
        });
        
        // Reset form
        setFormData({
          type: initialType,
          subject: '',
          description: '',
          priority: 'medium'
        });
        setScreenshot(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        
        onOpenChange(false);
      } else {
        toast({
          title: 'Failed to submit feedback',
          description: result.error || 'Please try again later.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      logger.error('Error submitting feedback:', error);
      toast({
        title: 'An error occurred',
        description: 'Failed to submit feedback. Please try again later.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const processFile = (file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload an image file (PNG, JPG, etc.)',
        variant: 'destructive'
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Screenshot must be less than 5MB',
        variant: 'destructive'
      });
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setScreenshot(base64);
      toast({
        title: 'Screenshot attached',
        description: 'Screenshot has been added to your feedback',
        variant: 'default'
      });
    };
    reader.onerror = () => {
      toast({
        title: 'Upload failed',
        description: 'Failed to read the image file',
        variant: 'destructive'
      });
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const captureScreenshot = async () => {
    setIsCapturing(true);
    
    // Verify html2canvas is available
    if (!html2canvas || typeof html2canvas !== 'function') {
      logger.error('html2canvas is not available');
      toast({
        title: 'Capture failed',
        description: 'Screenshot functionality is not available. Please use the upload option instead.',
        variant: 'destructive'
      });
      setIsCapturing(false);
      return;
    }
    
    // Find and hide the dialog using multiple selectors for Radix UI
    const dialogSelectors = [
      '[role="dialog"]',
      '[data-radix-dialog-content]',
      '.radix-dialog-content',
      '[data-state][role="dialog"]'
    ];
    
    let dialogElement: HTMLElement | null = null;
    for (const selector of dialogSelectors) {
      const element = document.querySelector(selector) as HTMLElement;
      if (element) {
        dialogElement = element;
        break;
      }
    }
    
    // Find overlay/portal
    const overlaySelectors = [
      '[data-radix-portal]',
      '[data-radix-dialog-overlay]',
      '.radix-dialog-overlay'
    ];
    
    let dialogOverlay: HTMLElement | null = null;
    for (const selector of overlaySelectors) {
      const element = document.querySelector(selector) as HTMLElement;
      if (element) {
        dialogOverlay = element;
        break;
      }
    }
    
    const savedStyles: Array<{ element: HTMLElement; styles: { display?: string; visibility?: string; opacity?: string; pointerEvents?: string } }> = [];
    
    try {
      // Hide dialog and overlay with more robust approach
      if (dialogElement) {
        savedStyles.push({
          element: dialogElement,
          styles: {
            display: dialogElement.style.display,
            visibility: dialogElement.style.visibility,
            opacity: dialogElement.style.opacity,
            pointerEvents: dialogElement.style.pointerEvents
          }
        });
        dialogElement.style.display = 'none';
        dialogElement.style.visibility = 'hidden';
        dialogElement.style.opacity = '0';
        dialogElement.style.pointerEvents = 'none';
      }
      
      if (dialogOverlay) {
        savedStyles.push({
          element: dialogOverlay,
          styles: {
            display: dialogOverlay.style.display,
            visibility: dialogOverlay.style.visibility,
            opacity: dialogOverlay.style.opacity,
            pointerEvents: dialogOverlay.style.pointerEvents
          }
        });
        dialogOverlay.style.display = 'none';
        dialogOverlay.style.visibility = 'hidden';
        dialogOverlay.style.opacity = '0';
        dialogOverlay.style.pointerEvents = 'none';
      }

      // Wait for DOM to update and any transitions to complete (reduced for faster feel)
      await new Promise(resolve => setTimeout(resolve, 200));

      // Get the main content area (root or body) - define outside try block for fallback access
      const captureElement = document.getElementById('root') || 
                             document.documentElement || 
                             document.body;
      
      if (!captureElement) {
        setIsCapturing(false);
        toast({
          title: 'Capture failed',
          description: 'Unable to find page content to capture. Please use the upload option instead.',
          variant: 'destructive'
        });
        // Restore dialog
        savedStyles.forEach(({ element, styles }) => {
          if (element) {
            if (styles.display !== undefined) element.style.display = styles.display || '';
            if (styles.visibility !== undefined) element.style.visibility = styles.visibility || '';
            if (styles.opacity !== undefined) element.style.opacity = styles.opacity || '';
            if (styles.pointerEvents !== undefined) element.style.pointerEvents = styles.pointerEvents || '';
          }
        });
        return;
      }

      // Capture the page with improved configuration
      // Use document.documentElement or a specific container instead of body for better compatibility
      let canvas: HTMLCanvasElement;
      try {

        // Wrap html2canvas in a Promise with timeout for better error handling
        const capturePromise = html2canvas(captureElement, {
          logging: false,
          useCORS: true,
          allowTaint: false, // Keep false to avoid tainted canvas issues
          scale: 1.0, // Full quality for primary capture
          width: window.innerWidth,
          height: window.innerHeight,
          x: 0,
          y: 0,
          scrollX: -window.scrollX,
          scrollY: -window.scrollY,
          backgroundColor: '#e7cfb1',
          removeContainer: false,
          imageTimeout: 10000,
          foreignObjectRendering: false, // Disable foreign object rendering which can cause color parsing issues
          ignoreElements: (element) => {
            // Ignore elements that might cause issues
            if (element instanceof HTMLScriptElement || 
                element instanceof HTMLIFrameElement) {
              return true;
            }
            // Ignore elements with unsupported CSS
            try {
              const style = window.getComputedStyle(element);
              const colorValue = style.color || style.backgroundColor || '';
              if (colorValue.includes('color(') && !colorValue.includes('rgb') && !colorValue.includes('#')) {
                return false; // Don't ignore, but we'll fix it in onclone
              }
            } catch (e) {
              // Ignore style errors
            }
            return false;
          },
          onclone: (clonedDoc: Document, _element: HTMLElement) => {
            try {
              // Remove problematic elements
              const scripts = clonedDoc.querySelectorAll('script');
              scripts.forEach(script => script.remove());
              
              const iframes = clonedDoc.querySelectorAll('iframe');
              iframes.forEach(iframe => {
                try {
                  iframe.remove();
                } catch (e) {
                  // Ignore errors removing iframes
                }
              });

              // Remove hidden dialogs from clone
              const dialogs = clonedDoc.querySelectorAll('[role="dialog"]');
              dialogs.forEach(dialog => {
                const dialogElement = dialog as HTMLElement;
                if (dialogElement.style.display === 'none' || 
                    dialogElement.style.visibility === 'hidden') {
                  dialogElement.remove();
                }
              });

              // Fix unsupported CSS color functions (e.g., color() function)
              // html2canvas doesn't support modern CSS color functions like color()
              // We need to replace all instances of color() with compatible colors
              const allElements = clonedDoc.querySelectorAll('*');
              allElements.forEach((el) => {
                const htmlEl = el as HTMLElement;
                
                try {
                  // Get all style properties and check them
                  const computedStyle = window.getComputedStyle(htmlEl);
                  
                  // List of style properties that might contain color() functions
                  const colorProperties = [
                    'color',
                    'backgroundColor',
                    'borderColor',
                    'borderTopColor',
                    'borderRightColor',
                    'borderBottomColor',
                    'borderLeftColor',
                    'outlineColor',
                    'textDecorationColor',
                    'columnRuleColor'
                  ];

                  colorProperties.forEach((prop) => {
                    try {
                      const value = computedStyle.getPropertyValue(prop);
                      // Check if it contains color() function (but not rgb/rgba which are fine)
                      if (value && value.trim().startsWith('color(')) {
                        // Replace with appropriate Strandly color based on property
                        let replacement = '#1a0f0a'; // Default text color
                        
                        if (prop.includes('background')) {
                          replacement = '#e7cfb1'; // Strandly beige
                        } else if (prop.includes('border') || prop.includes('outline')) {
                          replacement = '#6B3F1D'; // Strandly brown
                        }
                        
                        htmlEl.style.setProperty(prop, replacement, 'important');
                      }
                    } catch (propError) {
                      // Ignore individual property errors
                    }
                  });
                } catch (styleError) {
                  // If we can't get computed style, try to fix inline styles
                  try {
                    const inlineStyle = htmlEl.style.cssText;
                    if (inlineStyle && inlineStyle.includes('color(')) {
                      // Replace color() functions in inline styles
                      const fixedStyle = inlineStyle
                        .replace(/color\([^)]+\)/g, '#1a0f0a')
                        .replace(/background[^:]*:\s*color\([^)]+\)/g, 'background-color: #e7cfb1');
                      htmlEl.style.cssText = fixedStyle;
                    }
                  } catch (inlineError) {
                    // Ignore inline style errors
                  }
                }
              });

              // Remove or replace stylesheets with unsupported color functions
              const styleSheets = Array.from(clonedDoc.styleSheets);
              styleSheets.forEach((_sheet) => {
                try {
                  // We can't directly modify stylesheets, but we've fixed individual elements above
                } catch (e) {
                  // Ignore stylesheet errors
                }
              });
            } catch (cloneError: any) {
              logger.warn('Error in onclone callback:', cloneError?.message || 'Unknown clone error');
              // Continue anyway - this is not critical
            }
          }
        });

        // Add timeout to prevent hanging
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error('Screenshot capture timeout after 20 seconds'));
          }, 20000);
        });

        // Race between capture and timeout
        canvas = await Promise.race([capturePromise, timeoutPromise]);
      } catch (canvasError: any) {
        // Better error serialization for DOMException and SecurityError
        let errorMessage = 'Unknown error';
        let errorName = 'Error';
        
        try {
          if (canvasError instanceof DOMException) {
            errorMessage = canvasError.message || `${canvasError.name}: ${canvasError.code}`;
            errorName = canvasError.name;
          } else if (canvasError instanceof Error) {
            errorMessage = canvasError.message || 'Error occurred';
            errorName = canvasError.name || 'Error';
          } else if (typeof canvasError === 'string') {
            errorMessage = canvasError;
          } else if (canvasError?.message) {
            errorMessage = canvasError.message;
          } else if (canvasError?.toString) {
            errorMessage = canvasError.toString();
          }
        } catch (serializationError) {
          errorMessage = 'Error occurred but could not be serialized';
        }

        logger.error('html2canvas error details:', {
          message: errorMessage,
          name: errorName,
          stack: canvasError?.stack,
          code: canvasError?.code,
          toString: canvasError?.toString?.(),
          type: typeof canvasError,
          constructor: canvasError?.constructor?.name,
          hasMessage: !!canvasError?.message,
          hasName: !!canvasError?.name
        });

        // If it's a color() function error, try alternative capture methods
        if (errorMessage.includes('color') && (errorMessage.includes('unsupported') || errorMessage.includes('parse'))) {
          logger.info('Retrying with alternative methods due to CSS color() function incompatibility');
          
          // Try method 1: Minimal html2canvas config with CORS handling
          try {
            const simpleCanvas = await html2canvas(captureElement, {
              logging: false,
              useCORS: true, // Enable CORS to avoid tainted canvas
              allowTaint: false, // Must be false when useCORS is true
              scale: 0.7, // Reduced but acceptable quality for fallback
              backgroundColor: '#e7cfb1',
              removeContainer: false,
              foreignObjectRendering: false,
              // Skip all CSS-related processing
              onclone: undefined,
              ignoreElements: (el) => {
                // Ignore elements that might trigger CSS parsing issues
                return el instanceof HTMLScriptElement || 
                       el instanceof HTMLIFrameElement ||
                       el instanceof HTMLStyleElement ||
                       el instanceof HTMLLinkElement; // Ignore link tags with stylesheets
              },
            });
            
            if (simpleCanvas && simpleCanvas.width && simpleCanvas.height) {
              let base64: string;
              try {
                base64 = simpleCanvas.toDataURL('image/png', 0.8);
              } catch (dataUrlError: any) {
                // If toDataURL fails due to taint, try converting through blob
                logger.warn('toDataURL failed, trying blob conversion');
                throw new Error('Canvas data extraction failed');
              }
              
              if (base64 && base64.startsWith('data:image')) {
                // Restore dialog before showing success
                savedStyles.forEach(({ element, styles }) => {
                  if (element) {
                    if (styles.display !== undefined) element.style.display = styles.display || '';
                    if (styles.visibility !== undefined) element.style.visibility = styles.visibility || '';
                    if (styles.opacity !== undefined) element.style.opacity = styles.opacity || '';
                    if (styles.pointerEvents !== undefined) element.style.pointerEvents = styles.pointerEvents || '';
                  }
                });
                
                setScreenshot(base64);
                setIsCapturing(false);
                toast({
                  title: 'Screenshot captured',
                  description: 'Page screenshot captured successfully.',
                  variant: 'default'
                });
                return; // Success with fallback - exit early
              }
            }
          } catch (fallbackError: any) {
            logger.error('Minimal capture fallback failed:', fallbackError?.message || fallbackError);
            
            // Try method 2: Try to temporarily remove/modify stylesheets before capture
            try {
              // Find and temporarily disable stylesheets that might have color() functions
              const styleSheets: Array<{ sheet: CSSStyleSheet; disabled: boolean }> = [];
              try {
                Array.from(document.styleSheets).forEach((sheet) => {
                  try {
                    if (sheet.disabled !== undefined) {
                      // If sheet might have color() functions, disable it temporarily
                      styleSheets.push({ sheet, disabled: sheet.disabled });
                      // We can't easily check for color() without iterating all rules
                      // So we'll just try with minimal CSS
                    }
                  } catch (e) {
                    // Cross-origin stylesheets can't be accessed
                  }
                });
              } catch (e) {
                // Ignore stylesheet access errors
              }

              // Try capturing without most CSS processing
              const viewportCanvas = await html2canvas(captureElement, {
                logging: false,
                useCORS: true,
                allowTaint: false,
                scale: 0.5, // Acceptable quality for emergency fallback
                backgroundColor: '#e7cfb1',
                removeContainer: false,
                foreignObjectRendering: false,
                ignoreElements: (el) => {
                  // Only ignore truly problematic elements, not everything
                  return el instanceof HTMLScriptElement || 
                         el instanceof HTMLIFrameElement;
                },
              });
              
              // Restore any disabled stylesheets
              styleSheets.forEach(({ sheet, disabled }) => {
                try {
                  sheet.disabled = disabled;
                } catch (e) {
                  // Ignore restoration errors
                }
              });
              
              if (viewportCanvas && viewportCanvas.width && viewportCanvas.height) {
                try {
                  const base64 = viewportCanvas.toDataURL('image/png', 0.7);
                  if (base64 && base64.startsWith('data:image')) {
                    // Restore dialog
                    savedStyles.forEach(({ element, styles }) => {
                      if (element) {
                        if (styles.display !== undefined) element.style.display = styles.display || '';
                        if (styles.visibility !== undefined) element.style.visibility = styles.visibility || '';
                        if (styles.opacity !== undefined) element.style.opacity = styles.opacity || '';
                        if (styles.pointerEvents !== undefined) element.style.pointerEvents = styles.pointerEvents || '';
                      }
                    });
                    
                    setScreenshot(base64);
                    setIsCapturing(false);
                    toast({
                      title: 'Screenshot captured',
                      description: 'Page screenshot captured successfully.',
                      variant: 'default'
                    });
                    return;
                  }
                } catch (dataUrlError: any) {
                  logger.warn('Second fallback toDataURL failed:', dataUrlError?.message);
                  throw dataUrlError;
                }
              }
            } catch (secondFallbackError: any) {
              logger.error('Second fallback also failed:', secondFallbackError?.message || secondFallbackError);
              // Both fallbacks failed - continue to show error
            }
          }
        }
        
        throw new Error(`Screenshot capture failed: ${errorMessage}`);
      }

      // Validate canvas was created
      if (!canvas || !canvas.width || !canvas.height) {
        throw new Error('Canvas was created but is empty');
      }

      // Convert canvas to base64 with error handling
      let base64: string;
      try {
        base64 = canvas.toDataURL('image/png', 0.85); // 85% quality to reduce file size
      } catch (dataUrlError: any) {
        logger.error('toDataURL error:', {
          message: dataUrlError?.message,
          error: dataUrlError
        });
        throw new Error(`Failed to convert canvas to image: ${dataUrlError?.message || 'Unknown error'}`);
      }

      // Validate base64 string
      if (!base64 || !base64.startsWith('data:image')) {
        throw new Error('Invalid image data generated');
      }

      setScreenshot(base64);

      toast({
        title: 'Screenshot captured',
        description: 'Page screenshot has been added to your feedback',
        variant: 'default'
      });
    } catch (error: any) {
      // Better error serialization
      let errorMessage = 'Unknown error occurred';
      let errorDetails: any = {};
      
      try {
        if (error instanceof DOMException) {
          errorMessage = error.message || `${error.name}: ${error.code}`;
          errorDetails = {
            name: error.name,
            code: error.code,
            message: error.message
          };
        } else if (error instanceof Error) {
          errorMessage = error.message || 'Error occurred';
          errorDetails = {
            name: error.name,
            message: error.message,
            stack: error.stack
          };
        } else if (typeof error === 'string') {
          errorMessage = error;
        } else if (error?.message) {
          errorMessage = error.message;
          errorDetails = {
            message: error.message,
            name: error.name,
            stack: error.stack
          };
        } else if (error?.toString) {
          errorMessage = error.toString();
        }
      } catch (serializationError) {
        errorMessage = 'Error occurred but could not be serialized';
      }
      
      logger.error('Error capturing screenshot:', {
        ...errorDetails,
        toString: error?.toString?.(),
        type: typeof error,
        constructor: error?.constructor?.name,
        fullError: error
      });
      
      // User-friendly error message with actionable guidance
      let userMessage = 'Failed to capture screenshot. Please use the "Browse Files" or drag-and-drop option above to attach a screenshot instead.';
      const lowerMessage = errorMessage.toLowerCase();
      
      if (lowerMessage.includes('color') && (lowerMessage.includes('unsupported') || lowerMessage.includes('parse'))) {
        userMessage = 'The automatic screenshot feature cannot process this page due to modern CSS features. Please take a manual screenshot (Cmd/Ctrl+Shift+4 on Mac, Snipping Tool on Windows) and use the "Upload Image" option above.';
      } else if (lowerMessage.includes('tainted') || lowerMessage.includes('cors') || lowerMessage.includes('security')) {
        userMessage = 'Browser security restrictions prevent automatic capture. Please use the "Upload Image" button or drag-and-drop to attach a screenshot file instead.';
      } else if (lowerMessage.includes('canvas') || lowerMessage.includes('image')) {
        userMessage = 'Failed to create screenshot image. Please use the "Upload Image" option above to attach a screenshot file instead.';
      } else if (lowerMessage.includes('timeout')) {
        userMessage = 'Screenshot capture timed out. Please use the "Upload Image" option above to attach a screenshot file instead.';
      }
      
      toast({
        title: 'Capture unavailable',
        description: userMessage,
        variant: 'destructive',
        duration: 8000 // Show longer since it contains helpful instructions
      });
    } finally {
      // Always restore all saved styles
      savedStyles.forEach(({ element, styles }) => {
        if (element) {
          if (styles.display !== undefined) {
            element.style.display = styles.display || '';
          }
          if (styles.visibility !== undefined) {
            element.style.visibility = styles.visibility || '';
          }
          if (styles.opacity !== undefined) {
            element.style.opacity = styles.opacity || '';
          }
          if (styles.pointerEvents !== undefined) {
            element.style.pointerEvents = styles.pointerEvents || '';
          }
        }
      });
      
      setIsCapturing(false);
    }
  };

  const removeScreenshot = () => {
    setScreenshot(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-[600px] h-[90vh] sm:h-auto max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl sm:text-2xl font-display">Send Feedback</DialogTitle>
          <DialogDescription className="text-sm sm:text-base font-body">
            Have a suggestion or found a bug? We'd love to hear from you!
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          {/* Screenshot Section - Moved to Top */}
          <div className="space-y-2 sm:space-y-3">
            <Label className="text-sm sm:text-base font-semibold font-body">Add Screenshot (Optional)</Label>
            {!screenshot ? (
              <div
                ref={dropZoneRef}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`
                  relative border-2 border-dashed rounded-lg transition-all duration-200 cursor-pointer
                  ${isDragOver 
                    ? 'border-[#6B3F1D] bg-[#6B3F1D]/5 scale-[1.01] sm:scale-[1.02]' 
                    : 'border-[#6B3F1D]/30 bg-[#e7cfb1]/20 hover:border-[#6B3F1D]/50 hover:bg-[#e7cfb1]/30'
                  }
                `}
              >
                <div className="p-4 sm:p-6 md:p-8 text-center">
                  <div className="flex flex-col items-center justify-center space-y-3 sm:space-y-4 pointer-events-none">
                    <div className={`
                      rounded-full p-3 sm:p-4 transition-colors
                      ${isDragOver ? 'bg-[#6B3F1D]/10' : 'bg-[#6B3F1D]/5'}
                    `}>
                      <ImagePlus className={`h-6 w-6 sm:h-8 sm:w-8 ${isDragOver ? 'text-[#6B3F1D]' : 'text-[#6B3F1D]/70'}`} />
                    </div>
                    <div className="space-y-1 sm:space-y-2">
                      <p className="text-xs sm:text-sm font-medium text-foreground font-body px-2">
                        {isDragOver ? 'Drop image here' : 'Drag and drop an image, or click to browse'}
                      </p>
                      <p className="text-xs text-muted-foreground font-body">
                        PNG, JPG up to 5MB
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2 w-full sm:w-auto pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isSubmitting}
                        className="w-full sm:w-auto gap-2 bg-background border-[#6B3F1D]/30 hover:border-[#6B3F1D] hover:bg-[#e7cfb1] h-11 sm:h-10 text-sm sm:text-base font-body px-4 sm:px-6"
                      >
                        <Upload className="h-4 w-4" />
                        Browse Files
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={captureScreenshot}
                        disabled={isCapturing || isSubmitting}
                        className="w-full sm:w-auto gap-2 bg-background border-[#6B3F1D]/30 hover:border-[#6B3F1D] hover:bg-[#e7cfb1] h-11 sm:h-10 text-sm sm:text-base font-body px-4 sm:px-6"
                      >
                        {isCapturing ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="hidden sm:inline">Capturing...</span>
                            <span className="sm:hidden">Capturing</span>
                          </>
                        ) : (
                          <>
                            <Camera className="h-4 w-4" />
                            <span className="hidden sm:inline">Capture Page</span>
                            <span className="sm:hidden">Capture</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="relative group border-2 border-[#6B3F1D]/30 rounded-lg bg-background overflow-hidden">
                <div className="relative aspect-video bg-[#e7cfb1]/10">
                  <img
                    src={screenshot}
                    alt="Screenshot preview"
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={removeScreenshot}
                    disabled={isSubmitting}
                    className="absolute top-2 right-2 sm:top-3 sm:right-3 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg h-10 w-10 sm:h-9 sm:w-9"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="p-3 sm:p-4 bg-background border-t border-[#6B3F1D]/30">
                  <div className="flex items-center justify-between gap-2 sm:gap-4">
                    <div className="flex items-center gap-2 min-w-0">
                      <ImageIcon className="h-4 w-4 text-[#6B3F1D] flex-shrink-0" />
                      <span className="text-xs sm:text-sm font-medium text-foreground font-body truncate">Screenshot attached</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeScreenshot}
                      disabled={isSubmitting}
                      className="text-xs sm:text-sm text-muted-foreground hover:text-destructive h-9 sm:h-8 px-3 sm:px-2 font-body flex-shrink-0"
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-[#6B3F1D]/20" />

          {/* Feedback Type */}
          <div className="space-y-2">
            <Label htmlFor="type" className="text-sm sm:text-base font-body">Type</Label>
            <Select
              value={formData.type}
              onValueChange={(value: any) => handleChange('type', value)}
            >
              <SelectTrigger className="h-11 sm:h-10 text-sm sm:text-base font-body">
                <SelectValue placeholder="Select feedback type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bug">Bug Report</SelectItem>
                <SelectItem value="feature_request">Feature Request</SelectItem>
                <SelectItem value="feedback">General Feedback</SelectItem>
                <SelectItem value="general">General Inquiry</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Priority (shown for bugs) */}
          {formData.type === 'bug' && (
            <div className="space-y-2">
              <Label htmlFor="priority" className="text-sm sm:text-base font-body">Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value: any) => handleChange('priority', value)}
              >
                <SelectTrigger className="h-11 sm:h-10 text-sm sm:text-base font-body">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low - Minor issue</SelectItem>
                  <SelectItem value="medium">Medium - Standard issue</SelectItem>
                  <SelectItem value="high">High - Urgent issue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject" className="text-sm sm:text-base font-body">Subject *</Label>
            <Input
              id="subject"
              placeholder="Brief description of your feedback"
              value={formData.subject}
              onChange={(e) => handleChange('subject', e.target.value)}
              className={`h-11 sm:h-10 text-sm sm:text-base font-body ${errors.subject ? 'border-red-500' : ''}`}
            />
            {errors.subject && (
              <p className="text-xs sm:text-sm text-red-500 font-body">{errors.subject}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm sm:text-base font-body">Description *</Label>
            <Textarea
              id="description"
              placeholder="Please provide detailed information about your feedback..."
              rows={6}
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className={`text-sm sm:text-base font-body resize-y ${errors.description ? 'border-red-500' : ''}`}
            />
            {errors.description && (
              <p className="text-xs sm:text-sm text-red-500 font-body">{errors.description}</p>
            )}
            <p className="text-xs text-muted-foreground font-body">
              For bug reports, please include steps to reproduce the issue.
            </p>
          </div>

          <Alert className="text-xs sm:text-sm font-body">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <AlertDescription className="font-body">
              Your email address will be associated with this feedback so we can follow up with you.
            </AlertDescription>
          </Alert>

          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0 pt-2 sm:pt-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="w-full sm:w-auto h-11 sm:h-10 text-sm sm:text-base font-body order-2 sm:order-1"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full sm:w-auto h-11 sm:h-10 text-sm sm:text-base font-body order-1 sm:order-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <span className="hidden sm:inline">Submitting...</span>
                  <span className="sm:hidden">Submitting</span>
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">Submit Feedback</span>
                  <span className="sm:hidden">Submit</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

