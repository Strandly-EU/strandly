import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

interface AccessibilityTestProps {
  children: React.ReactNode;
}

interface TestResult {
  id: string;
  name: string;
  status: 'pass' | 'fail' | 'warning';
  message: string;
}

const AccessibilityTest: React.FC<AccessibilityTestProps> = ({ children }) => {
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
      runAccessibilityTests();
    }
  }, []);

  const runAccessibilityTests = () => {
    const results: TestResult[] = [];

    // Test 1: Check for proper heading hierarchy
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    const headingLevels = Array.from(headings).map(h => parseInt(h.tagName.charAt(1)));
    let hasH1 = false;
    let headingOrderValid = true;

    for (let i = 0; i < headingLevels.length; i++) {
      if (headingLevels[i] === 1) hasH1 = true;
      if (i > 0 && headingLevels[i] > headingLevels[i - 1] + 1) {
        headingOrderValid = false;
        break;
      }
    }

    results.push({
      id: 'heading-hierarchy',
      name: 'Heading Hierarchy',
      status: hasH1 && headingOrderValid ? 'pass' : 'fail',
      message: hasH1 && headingOrderValid 
        ? 'Proper heading hierarchy found' 
        : 'Missing H1 or invalid heading order'
    });

    // Test 2: Check for proper color contrast
    const textElements = document.querySelectorAll('p, span, div, h1, h2, h3, h4, h5, h6');
    let contrastIssues = 0;

    textElements.forEach(element => {
      const styles = window.getComputedStyle(element);
      const color = styles.color;
      const backgroundColor = styles.backgroundColor;
      
      // This is a simplified check - in a real implementation, you'd use a proper contrast checker
      if (color === backgroundColor) {
        contrastIssues++;
      }
    });

    results.push({
      id: 'color-contrast',
      name: 'Color Contrast',
      status: contrastIssues === 0 ? 'pass' : 'warning',
      message: contrastIssues === 0 
        ? 'Color contrast appears adequate' 
        : `${contrastIssues} potential contrast issues found`
    });

    // Test 3: Check for keyboard navigation
    const interactiveElements = document.querySelectorAll('button, a, input, select, textarea');
    let keyboardIssues = 0;

    interactiveElements.forEach(element => {
      const tabIndex = element.getAttribute('tabindex');
      if (tabIndex === '-1' && element.getAttribute('role') !== 'presentation') {
        keyboardIssues++;
      }
    });

    results.push({
      id: 'keyboard-navigation',
      name: 'Keyboard Navigation',
      status: keyboardIssues === 0 ? 'pass' : 'warning',
      message: keyboardIssues === 0 
        ? 'All interactive elements are keyboard accessible' 
        : `${keyboardIssues} elements may not be keyboard accessible`
    });

    // Test 4: Check for proper ARIA labels
    const elementsNeedingLabels = document.querySelectorAll('button:not([aria-label]):not([aria-labelledby]), input:not([aria-label]):not([aria-labelledby])');
    let ariaIssues = 0;

    elementsNeedingLabels.forEach(element => {
      const hasTextContent = element.textContent?.trim() !== '';
      const hasTitle = element.getAttribute('title');
      if (!hasTextContent && !hasTitle) {
        ariaIssues++;
      }
    });

    results.push({
      id: 'aria-labels',
      name: 'ARIA Labels',
      status: ariaIssues === 0 ? 'pass' : 'warning',
      message: ariaIssues === 0 
        ? 'Proper ARIA labels found' 
        : `${ariaIssues} elements may need better labeling`
    });

    // Test 5: Check for proper focus management
    const focusableElements = document.querySelectorAll('button, a, input, select, textarea, [tabindex]:not([tabindex="-1"])');
    const hasFocusableElements = focusableElements.length > 0;

    results.push({
      id: 'focus-management',
      name: 'Focus Management',
      status: hasFocusableElements ? 'pass' : 'fail',
      message: hasFocusableElements 
        ? 'Focusable elements found' 
        : 'No focusable elements found'
    });

    setTestResults(results);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'fail':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'fail':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  if (process.env.NODE_ENV !== 'development') {
    return <>{children}</>;
  }

  return (
    <>
      {children}
      
      {/* Accessibility Test Panel */}
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsVisible(!isVisible)}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-lg shadow-lg hover:bg-primary/90 transition-colors duration-200"
          aria-label="Toggle accessibility test panel"
        >
          A11y Test
        </button>
        
        {isVisible && (
          <div className="absolute bottom-12 right-0 w-80 bg-white border border-gray-200 rounded-lg shadow-xl p-4 max-h-96 overflow-y-auto">
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900 mb-3">Accessibility Test Results</h3>
              
              {testResults.map((result) => (
                <div
                  key={result.id}
                  className={`p-3 rounded-lg border ${getStatusColor(result.status)}`}
                >
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(result.status)}
                    <span className="font-medium text-sm">{result.name}</span>
                  </div>
                  <p className="text-xs mt-1 ml-6">{result.message}</p>
                </div>
              ))}
              
              <div className="pt-2 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  This panel only appears in development mode.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default AccessibilityTest;

