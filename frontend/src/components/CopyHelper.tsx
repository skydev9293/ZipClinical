import React, { useState, useRef, useEffect } from 'react';
import { X, Copy, RotateCcw, CheckCircle, ClipboardList } from 'lucide-react';
import { MedicalCode } from '../lib/api/services/openai.service';

interface CopyHelperProps {
  codes: MedicalCode[];
  isOpen: boolean;
  onClose: () => void;
}

const CopyHelper: React.FC<CopyHelperProps> = ({ codes, isOpen, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [copiedStates, setCopiedStates] = useState<boolean[]>(new Array(codes.length).fill(false));
  const [lastCopiedText, setLastCopiedText] = useState<string>('');
  const [showCopyFeedback, setShowCopyFeedback] = useState(false);
  const [copyFeedbackText, setCopyFeedbackText] = useState('');
  const [isPopupFocused, setIsPopupFocused] = useState(true);
  const [buttonJustClicked, setButtonJustClicked] = useState(false);
  const [buttonPulse, setButtonPulse] = useState(false);
  
  const codeListRef = useRef<HTMLDivElement>(null);
  const activeCodeRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setCopiedStates(new Array(codes.length).fill(false));
      setLastCopiedText('');
      setShowCopyFeedback(false);
      setCopyFeedbackText('');
      setButtonJustClicked(false);
      setButtonPulse(false);
      setIsPopupFocused(true);
    }
  }, [codes.length, isOpen]);

  useEffect(() => {
    if (activeCodeRef.current && codeListRef.current) {
      activeCodeRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest'
      });
    }
  }, [currentIndex]);

  useEffect(() => {
    if (!isOpen) return;

    const handleFocus = () => {
      setIsPopupFocused(true);
      if (buttonJustClicked) {
        setButtonJustClicked(false);
      }
      
      // If current code is already copied, advance to next uncopied code
      if (copiedStates[currentIndex] && !allCopied) {
        let nextIndex = currentIndex;
        
        // Look for next uncopied code after current
        for (let i = currentIndex + 1; i < codes.length; i++) {
          if (!copiedStates[i]) {
            nextIndex = i;
            break;
          }
        }
        
        // If no uncopied code found after current, look from beginning
        if (nextIndex === currentIndex) {
          for (let i = 0; i < currentIndex; i++) {
            if (!copiedStates[i]) {
              nextIndex = i;
              break;
            }
          }
        }
        
        setCurrentIndex(nextIndex);
      }
    };

    const handleBlur = (e: FocusEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.relatedTarget as Node)) {
        setIsPopupFocused(false);
      }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && codes.length > 0) {
        setIsPopupFocused(true);
        if (buttonJustClicked) {
          setButtonJustClicked(false);
        }
        
        // If current code is already copied, advance to next uncopied code
        if (copiedStates[currentIndex] && !allCopied) {
          let nextIndex = currentIndex;
          
          // Look for next uncopied code after current
          for (let i = currentIndex + 1; i < codes.length; i++) {
            if (!copiedStates[i]) {
              nextIndex = i;
              break;
            }
          }
          
          // If no uncopied code found after current, look from beginning
          if (nextIndex === currentIndex) {
            for (let i = 0; i < currentIndex; i++) {
              if (!copiedStates[i]) {
                nextIndex = i;
                break;
              }
            }
          }
          
          setCurrentIndex(nextIndex);
        }
        
        const currentCode = codes[currentIndex];
        if (currentCode && !copiedStates[currentIndex]) {
          setCopyFeedbackText(`Ready to copy: ${currentCode.code}`);
          setShowCopyFeedback(true);
          setTimeout(() => {
            setShowCopyFeedback(false);
          }, 1500);
        }
      }
    };

    if (popupRef.current) {
      popupRef.current.addEventListener('focusin', handleFocus);
      popupRef.current.addEventListener('focusout', handleBlur);
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      if (popupRef.current) {
        popupRef.current.removeEventListener('focusin', handleFocus);
        popupRef.current.removeEventListener('focusout', handleBlur);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isOpen, currentIndex, codes, copiedStates, buttonJustClicked]);

  // Show immediate copy feedback
  const showImmediateFeedback = (text: string) => {
    setCopyFeedbackText(text);
    setShowCopyFeedback(true);
    setTimeout(() => {
      setShowCopyFeedback(false);
    }, 2000);
  };

  if (!isOpen || codes.length === 0) return null;

  const currentCode = codes[currentIndex];
  const isLastCode = currentIndex === codes.length - 1;
  const allCopied = copiedStates.every(state => state);

  const copyCurrentCode = async () => {
    if (!currentCode) return;

    try {
      await navigator.clipboard.writeText(currentCode.code);
      setLastCopiedText(currentCode.code);
      
      const newCopiedStates = [...copiedStates];
      newCopiedStates[currentIndex] = true;
      setCopiedStates(newCopiedStates);

      // Don't auto-advance - stay on current code until user returns

      showImmediateFeedback(currentCode.code);
    } catch (error) {
      console.error('Failed to copy code:', error);
    }
  };

  const copyNext = async () => {
    setButtonJustClicked(true);
    setButtonPulse(true);
    
    setTimeout(() => {
      setButtonPulse(false);
    }, 600);

    if (!copiedStates[currentIndex]) {
      await copyCurrentCode();
      return;
    }
    
    // If current code is already copied, find next uncopied code and copy it
    let nextIndex = currentIndex;
    
    for (let i = currentIndex + 1; i < codes.length; i++) {
      if (!copiedStates[i]) {
        nextIndex = i;
        break;
      }
    }
    
    if (nextIndex === currentIndex && !allCopied) {
      for (let i = 0; i < currentIndex; i++) {
        if (!copiedStates[i]) {
          nextIndex = i;
          break;
        }
      }
    }
    
    setCurrentIndex(nextIndex);
    
    // Copy the code at the new index
    const codeToRemove = codes[nextIndex];
    try {
      await navigator.clipboard.writeText(codeToRemove.code);
      setLastCopiedText(codeToRemove.code);
      
      const newCopiedStates = [...copiedStates];
      newCopiedStates[nextIndex] = true;
      setCopiedStates(newCopiedStates);

      showImmediateFeedback(codeToRemove.code);
    } catch (error) {
      console.error('Failed to copy code:', error);
    }
  };

  const copyAllCodes = async () => {
    const allCodesText = codes.map(code => `${code.code} - ${code.description}`).join('\n');
    try {
      await navigator.clipboard.writeText(allCodesText);
      setLastCopiedText('All codes');
      setCopiedStates(new Array(codes.length).fill(true));

      showImmediateFeedback('All codes');
    } catch (error) {
      console.error('Failed to copy all codes:', error);
    }
  };

  const reset = () => {
    setCurrentIndex(0);
    setCopiedStates(new Array(codes.length).fill(false));
    setLastCopiedText('');
    setShowCopyFeedback(false);
    setCopyFeedbackText('');
    setButtonJustClicked(false);
    setButtonPulse(false);
  };

  const goToCode = (index: number) => {
    setCurrentIndex(index);
  };

  const getCodeTypeColor = (type: MedicalCode['type']) => {
    switch (type) {
      case 'ICD-10':
        return 'bg-blue-100 text-blue-800';
      case 'CPT':
        return 'bg-green-100 text-green-800';
      case 'E/M':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="fixed inset-0 z-50 p-4 pointer-events-none flex items-center justify-center">
      {/* Subtle backdrop that doesn't block scrolling */}
      <div className="absolute inset-0 bg-blue-900 bg-opacity-10 pointer-events-none" />
      <div 
        ref={popupRef}
        className={`bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[95vh] flex flex-col transition-all duration-200 pointer-events-auto relative ${
          isPopupFocused 
            ? 'shadow-blue-100' 
            : 'shadow-gray-300'
        }`}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <ClipboardList className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Copy Next Tool</h3>
              <p className="text-xs text-gray-500">Sequential code copying for EMR entry</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Progress */}
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
            <span>Progress: {copiedStates.filter(Boolean).length} of {codes.length}</span>
            <span className="font-medium">{Math.round((copiedStates.filter(Boolean).length / codes.length) * 100)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${(copiedStates.filter(Boolean).length / codes.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Current Code Display */}
        <div className="p-4 flex-1">
          <div className="text-center mb-4">
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mb-2 ${getCodeTypeColor(currentCode.type)}`}>
              {currentCode.type}
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-2 font-mono">
              {currentCode.code}
            </div>
            <p className="text-gray-600 text-sm leading-relaxed mb-3">
              {currentCode.description}
            </p>
            {!allCopied && (
              <div className="text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-lg">
                💡 Click "Copy Next" → paste in EMR → repeat for next code
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={copyNext}
              disabled={allCopied}
              className={`w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-medium transition-all active:scale-95 ${
                buttonPulse ? 'animate-pulse' : ''
              } ${
                allCopied
                  ? 'bg-green-100 text-green-800 cursor-not-allowed'
                  : buttonJustClicked
                  ? 'bg-green-500 text-white hover:bg-green-600'
                  : isPopupFocused
                  ? 'bg-blue-600 text-white hover:bg-blue-700 transform hover:scale-[1.02] active:bg-blue-800'
                  : 'bg-blue-500 text-white hover:bg-blue-600'
              }`}
            >
              {allCopied ? (
                <>
                  <CheckCircle className="w-5 h-5" />
                  <span>All Copied!</span>
                </>
              ) : buttonJustClicked ? (
                <>
                  <CheckCircle className="w-5 h-5" />
                  <span>Copied ✓</span>
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5" />
                  <span>Copy Next</span>
                </>
              )}
            </button>

            <div className="flex space-x-2">
              <button
                onClick={copyAllCodes}
                className="flex-1 flex items-center justify-center space-x-2 py-2 px-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
              >
                <Copy className="w-4 h-4" />
                <span>Copy All</span>
              </button>
              
              <button
                onClick={reset}
                className="flex-1 flex items-center justify-center space-x-2 py-2 px-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {showCopyFeedback && (
            <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg animate-pulse">
              <div className="flex items-center justify-center space-x-2">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <p className="text-sm text-green-800 text-center">
                  {copyFeedbackText.startsWith('Ready') ? (
                    <>
                      <span className="font-medium">{copyFeedbackText}</span>
                    </>
                  ) : (
                    <>
                      Copied: <span className="font-mono font-medium">{copyFeedbackText}</span>
                    </>
                  )}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Code List */}
        <div className="px-4 pb-4">
          <div 
            ref={codeListRef}
            className="max-h-48 overflow-y-auto space-y-1 scroll-smooth"
          >
            {codes.map((code, index) => (
              <button
                key={`${code.type}-${code.code}`}
                onClick={() => goToCode(index)}
                className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-all duration-200 ${
                  index === currentIndex
                    ? 'bg-blue-100 border border-blue-300 shadow-sm'
                    : copiedStates[index]
                    ? 'bg-green-50 hover:bg-green-100 border border-green-200'
                    : 'bg-gray-50 hover:bg-gray-100 border border-transparent'
                }`}
                ref={index === currentIndex ? activeCodeRef : null}
              >
                <div className="flex items-center space-x-2 flex-1 min-w-0">
                  <span className={`text-xs px-2 py-1 rounded font-medium ${getCodeTypeColor(code.type)}`}>
                    {code.type}
                  </span>
                  <span className="font-mono text-sm font-medium text-gray-900">
                    {code.code}
                  </span>
                </div>
                {copiedStates[index] && (
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 font-bold" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CopyHelper;