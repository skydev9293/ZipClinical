import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Zap, Brain } from 'lucide-react';

interface AIService {
  id: number;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
}

interface AIServiceSelectProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

const aiServices: AIService[] = [
  {
    id: 1,
    name: 'Advanced AI',
    description: 'High-performance AI conversations',
    icon: <Brain className="w-4 h-4" />,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200'
  },
  {
    id: 0,
    name: 'Smart AI',
    description: 'Intelligent AI-powered conversations',
    icon: <Zap className="w-4 h-4" />,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200'
  }
];

const AIServiceSelect: React.FC<AIServiceSelectProps> = ({
  value,
  onChange,
  disabled = false,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedService = aiServices.find(service => service.id === value) || aiServices[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (serviceId: number) => {
    onChange(serviceId);
    setIsOpen(false);
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-all duration-200
          ${disabled
            ? 'bg-slate-100 border-slate-200 cursor-not-allowed opacity-50'
            : `bg-white hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${selectedService.borderColor}`
          }
          ${isOpen ? 'ring-2 ring-blue-500 border-transparent' : 'border-slate-200'}
        `}
      >
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-lg ${selectedService.bgColor}`}>
            <span className={selectedService.color}>
              {selectedService.icon}
            </span>
          </div>
          <div className="text-left">
            <p className="font-medium text-slate-900">{selectedService.name}</p>
          </div>
        </div>
        <ChevronDown
          className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
            }`}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
          <div className="py-2">
            {aiServices.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => handleSelect(service.id)}
                className={`
                  w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors
                  ${value === service.id ? 'bg-blue-50' : ''}
                `}
              >
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${service.bgColor}`}>
                    <span className={service.color}>
                      {service.icon}
                    </span>
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-slate-900">{service.name}</p>
                    <p className="text-sm text-slate-500">{service.description}</p>
                  </div>
                </div>
                {value === service.id && (
                  <Check className="w-5 h-5 text-blue-600" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AIServiceSelect;