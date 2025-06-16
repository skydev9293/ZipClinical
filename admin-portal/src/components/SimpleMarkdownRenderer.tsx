import React, { JSX } from 'react';

interface SimpleMarkdownRendererProps {
  content: string;
}

const SimpleMarkdownRenderer: React.FC<SimpleMarkdownRendererProps> = ({ content }) => {
  const renderMarkdown = (text: string) => {
    const lines = text.split('\n');
    const elements: JSX.Element[] = [];
    let currentList: string[] = [];
    let currentListType: 'ul' | 'ol' | null = null;
    let lineIndex = 0;

    const flushList = () => {
      if (currentList.length > 0) {
        const ListComponent = currentListType === 'ol' ? 'ol' : 'ul';
        const listClass = currentListType === 'ol' 
          ? 'list-decimal list-inside text-gray-700 mb-3 space-y-1'
          : 'list-disc list-inside text-gray-700 mb-3 space-y-1';
        
        elements.push(
          <ListComponent key={`list-${lineIndex}`} className={listClass}>
            {currentList.map((item, idx) => (
              <li key={idx} className="text-gray-700">
                {formatInlineText(item)}
              </li>
            ))}
          </ListComponent>
        );
        currentList = [];
        currentListType = null;
      }
    };

    const formatInlineText = (text: string) => {
      text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      
      text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
      
      text = text.replace(/`(.*?)`/g, '<code>$1</code>');
      
      const parts = text.split(/(<[^>]+>.*?<\/[^>]+>|<[^>]+\/>)/);
      
      return parts.map((part, idx) => {
        if (part.startsWith('<strong>')) {
          const content = part.replace(/<\/?strong>/g, '');
          return <strong key={idx} className="font-semibold text-gray-900">{content}</strong>;
        } else if (part.startsWith('<em>')) {
          const content = part.replace(/<\/?em>/g, '');
          return <em key={idx} className="italic text-gray-700">{content}</em>;
        } else if (part.startsWith('<code>')) {
          const content = part.replace(/<\/?code>/g, '');
          return <code key={idx} className="bg-gray-100 text-gray-800 px-1 py-0.5 rounded text-sm font-mono">{content}</code>;
        } else {
          return part;
        }
      });
    };

    lines.forEach((line, index) => {
      lineIndex = index;
      const trimmedLine = line.trim();

      if (trimmedLine === '') {
        flushList();
        return;
      }

      if (trimmedLine.startsWith('### ')) {
        flushList();
        elements.push(
          <h3 key={index} className="text-base font-medium text-gray-900 mb-2">
            {formatInlineText(trimmedLine.substring(4))}
          </h3>
        );
      } else if (trimmedLine.startsWith('## ')) {
        flushList();
        elements.push(
          <h2 key={index} className="text-lg font-semibold text-gray-900 mb-3">
            {formatInlineText(trimmedLine.substring(3))}
          </h2>
        );
      } else if (trimmedLine.startsWith('# ')) {
        flushList();
        elements.push(
          <h1 key={index} className="text-xl font-bold text-gray-900 mb-4">
            {formatInlineText(trimmedLine.substring(2))}
          </h1>
        );
      }
      else if (/^\d+\.\s/.test(trimmedLine)) {
        if (currentListType !== 'ol') {
          flushList();
          currentListType = 'ol';
        }
        currentList.push(trimmedLine.replace(/^\d+\.\s/, ''));
      }
      else if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
        if (currentListType !== 'ul') {
          flushList();
          currentListType = 'ul';
        }
        currentList.push(trimmedLine.substring(2));
      }
      else if (trimmedLine.startsWith('```')) {
        flushList();
        let codeContent = '';
        let endIndex = index + 1;
        
        while (endIndex < lines.length && !lines[endIndex].trim().startsWith('```')) {
          codeContent += lines[endIndex] + '\n';
          endIndex++;
        }
        
        elements.push(
          <pre key={index} className="bg-gray-100 p-3 rounded-lg overflow-x-auto mb-3">
            <code className="text-sm font-mono text-gray-800 whitespace-pre">
              {codeContent.trim()}
            </code>
          </pre>
        );
        
        lineIndex = endIndex;
      }
      else {
        flushList();
        elements.push(
          <p key={index} className="text-gray-700 mb-3 leading-relaxed">
            {formatInlineText(trimmedLine)}
          </p>
        );
      }
    });

    flushList();

    return elements;
  };

  return (
    <div className="prose prose-sm max-w-none text-left">
      {renderMarkdown(content)}
    </div>
  );
};

export default SimpleMarkdownRenderer;