import React, { useState } from 'react';
import { Persona } from '../types';
import { Check, Plus, X, UserPlus, Info } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface PersonaSelectorProps {
  personas: Persona[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onAddCustom?: (persona: Persona) => void;
  disabled: boolean;
}

export const PersonaSelector: React.FC<PersonaSelectorProps> = ({
  personas,
  selectedIds,
  onToggle,
  onAddCustom,
  disabled
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Custom Persona Form State
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [promptTone, setPromptTone] = useState('');

  const handleSave = () => {
    if (!name || !tag || !promptTone) return;

    // Random simple color
    const colors = [
        'bg-indigo-600', 'bg-rose-600', 'bg-emerald-600', 'bg-amber-600', 
        'bg-purple-600', 'bg-cyan-600', 'bg-fuchsia-600'
    ];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const newPersona: Persona = {
        id: uuidv4(),
        name,
        tag,
        description: description || '用户自定义人设',
        promptTone,
        avatarColor: randomColor
    };

    onAddCustom?.(newPersona);
    
    // Reset and close
    setName('');
    setTag('');
    setDescription('');
    setPromptTone('');
    setIsModalOpen(false);
  };

  return (
    <>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {personas.map((persona) => {
        const isSelected = selectedIds.includes(persona.id);
        
        return (
          <button
            key={persona.id}
            onClick={() => onToggle(persona.id)}
            disabled={disabled}
            className={`
              relative p-3 rounded-xl border text-left transition-all duration-200 group
              ${isSelected 
                ? 'bg-indigo-900/20 border-indigo-500 ring-1 ring-indigo-500' 
                : 'bg-gray-900 border-gray-800 hover:border-gray-600'}
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
          >
            <div className="flex items-start justify-between mb-2">
              <div className={`w-8 h-8 rounded-full ${persona.avatarColor} flex items-center justify-center text-xs font-bold text-white shadow-lg`}>
                {persona.name.charAt(0)}
              </div>
              {isSelected && (
                <div className="bg-indigo-500 rounded-full p-0.5 animate-in zoom-in duration-200">
                  <Check size={12} className="text-white" />
                </div>
              )}
            </div>
            
            <h3 className={`font-semibold text-sm ${isSelected ? 'text-indigo-200' : 'text-gray-200'}`}>
              {persona.name}
            </h3>
            <p className="text-xs text-gray-500 truncate mt-0.5">
              {persona.tag}
            </p>
          </button>
        );
      })}

      {/* CREATE NEW BUTTON */}
      {onAddCustom && (
        <button
            onClick={() => setIsModalOpen(true)}
            disabled={disabled}
            className={`
                relative p-3 rounded-xl border-2 border-dashed border-gray-700 hover:border-indigo-500 
                bg-gray-900/30 hover:bg-gray-900 text-gray-500 hover:text-indigo-400
                flex flex-col items-center justify-center gap-2 transition-all duration-200
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
        >
            <div className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center">
                <Plus size={16} />
            </div>
            <span className="text-xs font-medium">创建新角色</span>
        </button>
      )}
    </div>

    {/* CUSTOM PERSONA MODAL */}
    {isModalOpen && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
         <div className="w-full max-w-md bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between bg-gray-800/50">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <UserPlus size={20} className="text-indigo-400" />
                    创建自定义人设
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white">
                    <X size={20} />
                </button>
            </div>
            
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400">人设名称</label>
                        <input 
                            type="text" 
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="例如: 毒舌主编"
                            className="w-full bg-gray-950 border border-gray-700 rounded-lg p-2.5 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-white placeholder-gray-600"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400">标签</label>
                        <input 
                            type="text" 
                            value={tag}
                            onChange={e => setTag(e.target.value)}
                            placeholder="例如: 穿搭博主"
                            className="w-full bg-gray-950 border border-gray-700 rounded-lg p-2.5 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-white placeholder-gray-600"
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400">人设描述 (自己看)</label>
                    <input 
                        type="text" 
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        placeholder="简单的描述，用于列表展示"
                        className="w-full bg-gray-950 border border-gray-700 rounded-lg p-2.5 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-white placeholder-gray-600"
                    />
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 flex items-center gap-2">
                        语气指令 (Prompt) 
                        <span className="text-indigo-400" title="这部分直接告诉AI该怎么说话"><Info size={12}/></span>
                    </label>
                    <textarea 
                        value={promptTone}
                        onChange={e => setPromptTone(e.target.value)}
                        placeholder="核心指令。例如：说话要非常刻薄，喜欢用反问句。多用emoji 🙄。不要用任何赞美的词。"
                        className="w-full h-24 bg-gray-950 border border-gray-700 rounded-lg p-3 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-white placeholder-gray-600 resize-none"
                    />
                </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-800 bg-gray-800/30 flex justify-end gap-3">
                <button 
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                >
                    取消
                </button>
                <button 
                    onClick={handleSave}
                    disabled={!name || !tag || !promptTone}
                    className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg shadow-lg shadow-indigo-900/20 transition-all"
                >
                    保存人设
                </button>
            </div>
         </div>
      </div>
    )}
    </>
  );
};