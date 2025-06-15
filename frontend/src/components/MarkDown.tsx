import React from "react";

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const renderMarkdown = (text: string) => {
    if (!text) return '';

    let html = text
      .replace(/^### (.*$)/gm, '<h3 class="text-lg font-semibold text-slate-800 mt-6 mb-3">$1</h3>')
      .replace(/^## (.*$)/gm, '<h2 class="text-xl font-bold text-slate-900 mt-8 mb-4">$1</h2>')
      .replace(/^# (.*$)/gm, '<h1 class="text-2xl font-bold text-slate-900 mt-8 mb-6">$1</h1>')

      .replace(/\*\*\*(.*?)\*\*\*/g, '<strong class="font-bold"><em class="italic">$1</em></strong>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic text-slate-700">$1</em>')

      .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre class="bg-slate-100 border border-slate-200 rounded-lg p-4 my-4 overflow-x-auto"><code class="text-sm text-slate-800 font-mono">$2</code></pre>')
      .replace(/`([^`]+)`/g, '<code class="bg-slate-100 text-slate-800 px-2 py-1 rounded text-sm font-mono">$1</code>')

      .replace(/^\* (.*$)/gm, '<li class="ml-4 mb-2">• $1</li>')
      .replace(/^- (.*$)/gm, '<li class="ml-4 mb-2">• $1</li>')
      .replace(/^\d+\. (.*$)/gm, '<li class="ml-4 mb-2 list-decimal">$1</li>')

      .replace(/^> (.*$)/gm, '<blockquote class="border-l-4 border-blue-400 pl-4 py-2 my-4 bg-blue-50 italic text-slate-700">$1</blockquote>')

      .replace(/\n\n/g, '</p><p class="mb-4">')
      .replace(/\n/g, '<br>');

    html = '<p class="mb-4">' + html + '</p>';

    html = html
      .replace(/<p class="mb-4"><\/p>/g, '')
      .replace(/<p class="mb-4">(<li.*?<\/li>)<\/p>/g, '<ul class="mb-4">$1</ul>')
      .replace(/(<li.*?<\/li>)\s*(<li.*?<\/li>)/g, '$1$2');

    return html;
  };

  return (
    <div
      className="prose prose-slate max-w-none"
      dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
    />
  );
};
