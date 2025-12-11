import React, { useState, useMemo } from 'react';
import { GeneratedContent, Persona } from '../types';
import { Copy, Check, RefreshCw, Share2 } from 'lucide-react';

interface ResultCardProps {
  content: GeneratedContent;
  persona: Persona;
  onRetry: () => void;
}

export const ResultCard: React.FC<ResultCardProps> = ({ content, persona, onRetry }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Parsing logic to split Title, Content, and Tags
  const parsedContent = useMemo(() => {
    const text = content.text;
    if (!text) return { title: '', body: '', tags: '' };

    // Regex to match the markers defined in the prompt
    // ### TITLE [text] ### CONTENT [text] ### TAGS [text]
    const titleMatch = text.match(/### TITLE\s*([\s\S]*?)(?=### CONTENT|$)/);
    const bodyMatch = text.match(/### CONTENT\s*([\s\S]*?)(?=### TAGS|$)/);
    const tagsMatch = text.match(/### TAGS\s*([\s\S]*?)$/);

    const title = titleMatch ? titleMatch[1].trim() : '';
    const body = bodyMatch ? bodyMatch[1].trim() : '';
    const tags = tagsMatch ? tagsMatch[1].trim() : '';

    // Fallback for streaming state where markers might not be fully formed yet
    // If we have no matches but we have text, and it's not just markers, treat as body or raw stream
    const isRaw = !title && !body && !tags && text.length > 0;

    return { title, body, tags, isRaw };
  }, [content.text]);


  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 p-5 flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 hover:border-gray-700 transition-colors">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-full ${persona.avatarColor} flex items-center justify-center text-sm font-bold text-white shadow-lg shrink-0`}>
          {persona.name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-gray-200 truncate">{persona.name}</h4>
          <span className="text-xs text-indigo-400 bg-indigo-900/30 px-2 py-0.5 rounded-full">
            {persona.tag}
          </span>
        </div>
        
        {content.status !== 'loading' && content.status !== 'streaming' && (
          <button 
            onClick={onRetry}
            className="p-2 text-gray-500 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
            title="重新生成"
          >
            <RefreshCw size={16} />
          </button>
        )}
      </div>

      <div className="min-h-[80px] relative">
        {content.status === 'loading' ? (
          <div className="flex items-center gap-2 text-gray-500 h-full py-4">
             <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
             <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
             <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
             <span className="text-sm ml-2">思考中...</span>
          </div>
        ) : (
          <div className="space-y-3">
            {/* ERROR STATE */}
            {content.status === 'error' && (
               <div className="p-3 bg-red-900/20 border border-red-900/50 rounded-lg text-red-400 text-sm">
                  {content.text || '生成出错，请重试。'}
               </div>
            )}

            {/* TITLE SECTION */}
            {(parsedContent.title || (parsedContent.isRaw && content.text.includes('TITLE'))) && (
                <h3 className="text-gray-100 font-bold text-lg leading-tight">
                    {parsedContent.title}
                </h3>
            )}

            {/* BODY SECTION */}
            <p className="text-gray-300 text-base leading-relaxed whitespace-pre-wrap font-normal">
              {parsedContent.body || (parsedContent.isRaw ? content.text : '')}
              {content.status === 'streaming' && (
                <span className="inline-block w-2 h-4 bg-indigo-400 ml-1 animate-pulse align-middle" />
              )}
            </p>

            {/* TAGS SECTION */}
            {parsedContent.tags && (
                <div className="text-indigo-400 text-sm font-medium leading-relaxed">
                    {parsedContent.tags}
                </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-800">
        <div className="text-xs text-gray-600 font-mono">
            {content.status === 'completed' ? `${parsedContent.body.length} 字` : ''}
        </div>
        <div className="flex gap-2">
            <button 
                className="p-2 text-gray-400 hover:text-white transition-colors"
                disabled={content.status !== 'completed'}
            >
                <Share2 size={18} />
            </button>
            <button 
                onClick={handleCopy}
                disabled={content.status !== 'completed'}
                className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
                    ${copied 
                        ? 'bg-green-900/30 text-green-400' 
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/20'
                    }
                    disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none
                `}
            >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? '已复制' : '复制'}
            </button>
        </div>
      </div>
    </div>
  );
};