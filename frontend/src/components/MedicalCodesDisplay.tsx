import React, { useState } from 'react';
import { Copy, ClipboardList, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import { ExtractedCodes, MedicalCode } from '../lib/api/services/openai.service';
import CopyHelper from './CopyHelper';

interface MedicalCodesDisplayProps {
  extractedCodes: ExtractedCodes;
}

// Helper functions moved from codeExtractor
function getCodesForCopyHelper(extractedCodes: ExtractedCodes): MedicalCode[] {
  const allCodes: MedicalCode[] = [
    ...extractedCodes.icd10Codes,
    ...extractedCodes.cptCodes
  ];
  
  if (extractedCodes.emCode) {
    allCodes.push(extractedCodes.emCode);
  }
  
  return allCodes;
}

const MedicalCodesDisplay: React.FC<MedicalCodesDisplayProps> = ({ extractedCodes }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isCopyHelperOpen, setIsCopyHelperOpen] = useState(false);

  // Helper functions
  console.log('extracted Codes', extractedCodes);
  const getAllCodes = (codes: ExtractedCodes): MedicalCode[] => {
    const allCodes: MedicalCode[] = [
      ...codes.icd10Codes,
      ...codes.cptCodes
    ];
    
    if (codes.emCode) {
      allCodes.push(codes.emCode);
    }
    
    return allCodes;
  };

  const allCodes = getAllCodes(extractedCodes);
  const copyHelperCodes = getCodesForCopyHelper(extractedCodes);
  const hasAnyCodes = allCodes.length > 0;

  if (!hasAnyCodes) return null;

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const copyAllCodes = async () => {
    const allCodesText = allCodes.map(code => `${code.code} - ${code.description}`).join('\n');
    await copyToClipboard(allCodesText);
  };

  const CodeItem: React.FC<{ code: MedicalCode }> = ({ code }) => {
    const getCodeTypeColor = (type: MedicalCode['type']) => {
      switch (type) {
        case 'ICD-10':
          return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'CPT':
          return 'bg-green-100 text-green-800 border-green-200';
        case 'E/M':
          return 'bg-purple-100 text-purple-800 border-purple-200';
        default:
          return 'bg-gray-100 text-gray-800 border-gray-200';
      }
    };

    return (
      <div className="flex items-center justify-between p-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors group">
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <span className={`text-xs px-2 py-1 rounded-full font-medium border ${getCodeTypeColor(code.type)}`}>
            {code.type}
          </span>
          <div className="flex-1 min-w-0">
            <div className="font-mono text-sm font-bold text-gray-900">
              {code.code}
            </div>
            <div className="text-sm text-gray-600 truncate">
              {code.description}
            </div>
          </div>
        </div>
        <button
          onClick={() => copyToClipboard(code.code)}
          className="p-2 opacity-0 group-hover:opacity-100 hover:bg-white hover:shadow-sm rounded-lg transition-all"
          title="Copy code"
        >
          <Copy className="w-4 h-4 text-gray-500" />
        </button>
      </div>
    );
  };

  return (
    <>
      <div className="mt-6 p-4 bg-white border-2 border-blue-200 rounded-xl shadow-sm">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center space-x-2 text-blue-900 hover:text-blue-700 transition-colors"
          >
            <ClipboardList className="w-5 h-5" />
            <h3 className="text-lg font-semibold">Medical Codes ({allCodes.length})</h3>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
          
          {isExpanded && (
            <div className="flex space-x-2">
              <button
                onClick={() => setIsCopyHelperOpen(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Copy Next Tool</span>
              </button>
              
              <button
                onClick={copyAllCodes}
                className="flex items-center space-x-2 px-3 py-2 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Copy className="w-4 h-4" />
                <span>Copy All</span>
              </button>
            </div>
          )}
        </div>

        {isExpanded && (
          <div className="space-y-6">
            {/* ICD-10 Codes */}
            {extractedCodes.icd10Codes.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-blue-900 mb-3 flex items-center">
                  <span className="w-2 h-2 bg-blue-600 rounded-full mr-2"></span>
                  ICD-10 Diagnosis Codes ({extractedCodes.icd10Codes.length})
                </h4>
                <div className="space-y-2">
                  {extractedCodes.icd10Codes.map((code, index) => (
                    <CodeItem key={`icd10-${index}`} code={code} />
                  ))}
                </div>
              </div>
            )}

            {/* CPT Codes */}
            {extractedCodes.cptCodes.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-green-900 mb-3 flex items-center">
                  <span className="w-2 h-2 bg-green-600 rounded-full mr-2"></span>
                  CPT Procedure Codes ({extractedCodes.cptCodes.length})
                </h4>
                <div className="space-y-2">
                  {extractedCodes.cptCodes.map((code, index) => (
                    <CodeItem key={`cpt-${index}`} code={code} />
                  ))}
                </div>
              </div>
            )}

            {/* E/M Code */}
            {extractedCodes.emCode && (
              <div>
                <h4 className="text-sm font-semibold text-purple-900 mb-3 flex items-center">
                  <span className="w-2 h-2 bg-purple-600 rounded-full mr-2"></span>
                  E/M Billing Code
                </h4>
                <div className="space-y-2">
                  <CodeItem code={extractedCodes.emCode} />
                </div>
              </div>
            )}

            {/* Usage Instructions */}
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Copy Next Workflow:</strong> Click "Copy Next Tool" to open a helper that lets you copy codes one-by-one in the optimal order for EMR entry: 
                <span className="font-medium"> ICD-10 → CPT → E/M</span>. No more switching back and forth!
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Copy Helper Modal */}
      <CopyHelper
        codes={copyHelperCodes}
        isOpen={isCopyHelperOpen}
        onClose={() => setIsCopyHelperOpen(false)}
      />
    </>
  );
};

export default MedicalCodesDisplay; 