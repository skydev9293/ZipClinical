import React, { ReactNode, useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  content: string;
  children: ReactNode;
  delay?: number;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

const Tooltip: React.FC<TooltipProps> = ({ 
  content, 
  children, 
  delay = 0, 
  position = 'top',
  className = ''
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const [actualPosition, setActualPosition] = useState(position);
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const showTooltip = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    if (delay > 0) {
      const id = setTimeout(() => setIsVisible(true), delay);
      setTimeoutId(id);
    } else {
      setIsVisible(true);
    }
  };

  const hideTooltip = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      setTimeoutId(null);
    }
    setIsVisible(false);
  };

  // Calculate tooltip position when it becomes visible
  useEffect(() => {
    if (isVisible && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
      
      let top = 0;
      let left = 0;
      let finalPosition = position;

      // Calculate position based on preferred position
      switch (position) {
        case 'top':
          top = rect.top + scrollTop - 8;
          left = rect.left + scrollLeft + rect.width / 2;
          // Check if tooltip would go off screen
          if (rect.top < 40) {
            finalPosition = 'bottom';
            top = rect.bottom + scrollTop + 8;
          }
          break;
        case 'bottom':
          top = rect.bottom + scrollTop + 8;
          left = rect.left + scrollLeft + rect.width / 2;
          if (window.innerHeight - rect.bottom < 40) {
            finalPosition = 'top';
            top = rect.top + scrollTop - 8;
          }
          break;
        case 'left':
          top = rect.top + scrollTop + rect.height / 2;
          left = rect.left + scrollLeft - 8;
          if (rect.left < 150) {
            finalPosition = 'right';
            left = rect.right + scrollLeft + 8;
          }
          break;
        case 'right':
          top = rect.top + scrollTop + rect.height / 2;
          left = rect.right + scrollLeft + 8;
          if (window.innerWidth - rect.right < 150) {
            finalPosition = 'left';
            left = rect.left + scrollLeft - 8;
          }
          break;
      }

      setTooltipPosition({ top, left });
      setActualPosition(finalPosition);
    }
  }, [isVisible, position]);

  const getTooltipStyle = () => {
    let transform = '';
    
    switch (actualPosition) {
      case 'top':
        transform = 'translate(-50%, -100%)';
        break;
      case 'bottom':
        transform = 'translate(-50%, 0)';
        break;
      case 'left':
        transform = 'translate(-100%, -50%)';
        break;
      case 'right':
        transform = 'translate(0, -50%)';
        break;
    }

    return {
      position: 'absolute' as const,
      top: tooltipPosition.top,
      left: tooltipPosition.left,
      transform,
      zIndex: 9999
    };
  };

     const tooltip = isVisible && content ? (
     <div style={getTooltipStyle()} className="pointer-events-none">
       <div className="bg-gray-800 text-white text-xs rounded-md px-2 py-1 shadow-lg max-w-xs break-words">
         {content}
       </div>
     </div>
   ) : null;

  return (
    <>
      <div 
        ref={containerRef}
        className={`relative inline-block ${className}`}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
      >
        {children}
      </div>
      {tooltip && createPortal(tooltip, document.body)}
    </>
  );
};

export default Tooltip; 