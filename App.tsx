import React, { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Sparkles, Zap, LayoutGrid, AlertCircle, Trash2, MessageSquarePlus, RefreshCw, Key, ScanEye } from 'lucide-react';
import { ImageUploader } from './components/ImageUploader';
import { PersonaSelector } from './components/PersonaSelector';
import { StrategySelector } from './components/StrategySelector';
import { ResultCard } from './components/ResultCard';
import { PERSONAS } from './constants';
import { AppState, GeneratedContent, Persona } from './types';
import { fileToGenerativePart, generatePersonaContentStream, generateVibeStrategies } from './services/geminiService';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    selectedFile: null,
    previewUrl: null,
    selectedPersonaIds: [],
    results: [],
    isGlobalGenerating: false,
    
    generatedStrategies: [],
    isAnalyzingImage: false,
    selectedStrategyId: null
  });

  const [userContextInput, setUserContextInput] = useState('');
  
  // Initialize API Key from Environment if available (for BYOK platforms), but allow override
  const [apiKey, setApiKey] = useState(() => {
    // Safe check for process.env
    if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
      return process.env.API_KEY;
    }
    return '';
  });
  
  // Custom Persona State
  const [customPersonas, setCustomPersonas] = useState<Persona[]>([]);

  // Handle file selection (PREVIEW ONLY - NO API CALL)
  const handleFileSelect = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    
    setState(prev => ({
      ...prev,
      selectedFile: file,
      previewUrl: url,
      results: [],
      // Reset strategy state
      generatedStrategies: [],
      selectedStrategyId: null,
      isAnalyzingImage: false 
    }));
    setUserContextInput(''); // Reset context on new file
  }, []);

  // NEW: Manual Trigger for Strategy Analysis
  const handleAnalyzeImage = useCallback(async () => {
    if (!state.selectedFile || !apiKey) return;

    setState(prev => ({
      ...prev,
      isAnalyzingImage: true,
      selectedStrategyId: null,
      generatedStrategies: [] 
    }));

    try {
      const { data, mimeType } = await fileToGenerativePart(state.selectedFile);
      const strategies = await generateVibeStrategies(
          data, 
          mimeType,
          apiKey,
          userContextInput // Pass optional user context
      );
      
      setState(prev => ({
        ...prev,
        generatedStrategies: strategies,
        isAnalyzingImage: false
      }));
    } catch (e) {
      console.error("Strategy generation failed", e);
      setState(prev => ({ ...prev, isAnalyzingImage: false }));
    }
  }, [state.selectedFile, apiKey, userContextInput]);


  // Handle file clear
  const handleFileClear = useCallback(() => {
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
    }
    setState(prev => ({
      ...prev,
      selectedFile: null,
      previewUrl: null,
      results: [],
      isGlobalGenerating: false,
      generatedStrategies: [],
      selectedStrategyId: null,
      isAnalyzingImage: false
    }));
    setUserContextInput('');
  }, [state.previewUrl]);

  // Handle persona toggle
  const handlePersonaToggle = useCallback((id: string) => {
    setState(prev => {
      const isSelected = prev.selectedPersonaIds.includes(id);
      return {
        ...prev,
        selectedPersonaIds: isSelected
          ? prev.selectedPersonaIds.filter(pid => pid !== id)
          : [...prev.selectedPersonaIds, id]
      };
    });
  }, []);

  // Handle Adding Custom Persona
  const handleAddCustomPersona = useCallback((newPersona: Persona) => {
    setCustomPersonas(prev => [...prev, newPersona]);
    // Optionally auto-select the new persona
    setState(prev => ({
        ...prev,
        selectedPersonaIds: [...prev.selectedPersonaIds, newPersona.id]
    }));
  }, []);

  // Handle Strategy Selection
  const handleStrategySelect = useCallback((id: string) => {
    setState(prev => ({ ...prev, selectedStrategyId: id }));
  }, []);

  // Handle User Input Context as Strategy Selection (Legacy support, now mainly used for input to Analyze)
  const handleContextChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setUserContextInput(val);
    // We no longer auto-select 'custom_context' here, we wait for analysis or manual selection
  }, []);

  // Single Card Retry Logic
  const handleRetryCard = useCallback(async (resultId: string) => {
    if (!apiKey) return;

    const resultToRetry = state.results.find(r => r.id === resultId);
    if (!resultToRetry) return;

    // Reset status to loading
    setState(prev => ({
        ...prev,
        results: prev.results.map(r => r.id === resultId ? { ...r, status: 'loading', text: '' } : r)
    }));

    const allPersonas = [...PERSONAS, ...customPersonas];
    const persona = allPersonas.find(p => p.id === resultToRetry.personaId);
    
    // For retry, we find the currently selected strategy
    let selectedStrategy = state.generatedStrategies.find(s => s.id === state.selectedStrategyId);
    
    // Fallback if strategies were cleared or custom context used directly
    if (!selectedStrategy && userContextInput) {
         selectedStrategy = {
            id: 'custom_context',
            title: '自定义场景',
            description: userContextInput,
            emoji: '💭'
        };
    }

    if (!persona || !selectedStrategy || !state.selectedFile) {
         setState(prev => ({
            ...prev,
            results: prev.results.map(r => r.id === resultId ? { ...r, status: 'error', text: '无法重试：缺少必要信息' } : r)
        }));
        return;
    }

    try {
        const { data, mimeType } = await fileToGenerativePart(state.selectedFile);
        const stream = generatePersonaContentStream(data, mimeType, persona, selectedStrategy, apiKey);
        
        let isFirstChunk = true;
        for await (const chunk of stream) {
            if (isFirstChunk) {
                setState(prev => ({
                    ...prev,
                    results: prev.results.map(r => r.id === resultId ? { ...r, status: 'streaming' } : r)
                }));
                isFirstChunk = false;
            }
            setState(prev => ({
                ...prev,
                results: prev.results.map(r => r.id === resultId ? { ...r, text: r.text + chunk } : r)
            }));
        }
         setState(prev => ({
            ...prev,
            results: prev.results.map(r => r.id === resultId ? { ...r, status: 'completed' } : r)
        }));

    } catch (e) {
         setState(prev => ({
            ...prev,
            results: prev.results.map(r => r.id === resultId ? { ...r, status: 'error', text: '重试失败' } : r)
        }));
    }

  }, [state.results, state.selectedFile, state.selectedStrategyId, state.generatedStrategies, userContextInput, apiKey, customPersonas]);


  // Core Generation Logic
  const handleGenerate = useCallback(async () => {
    if (!state.selectedFile || state.selectedPersonaIds.length === 0 || !state.selectedStrategyId || !apiKey) return;

    let selectedStrategy = state.generatedStrategies.find(s => s.id === state.selectedStrategyId);
    
    // Fallback logic
    if (!selectedStrategy) return;

    const newResults: GeneratedContent[] = state.selectedPersonaIds.map(pId => ({
      id: uuidv4(),
      personaId: pId,
      text: '',
      status: 'loading',
      timestamp: Date.now()
    }));

    setState(prev => ({
      ...prev,
      isGlobalGenerating: true,
      results: [...newResults, ...prev.results] // Add new results to top
    }));

    try {
      const { data, mimeType } = await fileToGenerativePart(state.selectedFile);
      const allPersonas = [...PERSONAS, ...customPersonas];

      const tasks = state.selectedPersonaIds.map(async (personaId) => {
        const persona = allPersonas.find(p => p.id === personaId);
        if (!persona || !selectedStrategy) return;

        try {
          const stream = generatePersonaContentStream(data, mimeType, persona, selectedStrategy, apiKey);
          let isFirstChunk = true;

          for await (const chunk of stream) {
            if (isFirstChunk) {
              setState(prev => ({
                ...prev,
                results: prev.results.map(r => 
                  r.personaId === personaId && r.status === 'loading' ? { ...r, status: 'streaming' } : r
                )
              }));
              isFirstChunk = false;
            }

            setState(prev => ({
              ...prev,
              results: prev.results.map(r => 
                r.personaId === personaId && r.status !== 'completed' ? { ...r, text: r.text + chunk } : r
              )
            }));
          }

          setState(prev => ({
            ...prev,
            results: prev.results.map(r => 
              r.personaId === personaId ? { ...r, status: 'completed' } : r
            )
          }));

        } catch (error) {
          console.error(`Error generating for ${personaId}`, error);
          setState(prev => ({
            ...prev,
            results: prev.results.map(r => 
              r.personaId === personaId ? { ...r, status: 'error', text: '生成失败，请检查API Key或重试。' } : r
            )
          }));
        }
      });

      await Promise.all(tasks);

    } catch (error) {
      console.error("Global generation error", error);
    } finally {
      setState(prev => ({ ...prev, isGlobalGenerating: false }));
    }
  }, [state.selectedFile, state.selectedPersonaIds, state.selectedStrategyId, state.generatedStrategies, customPersonas, apiKey]);

  useEffect(() => {
    return () => {
      if (state.previewUrl) {
        URL.revokeObjectURL(state.previewUrl);
      }
    };
  }, []);

  const getButtonState = () => {
    if (!apiKey) return { text: "请输入 API Key", disabled: true, icon: "key" };
    if (state.isGlobalGenerating) return { text: "正在生成文案...", disabled: true, icon: "spinner" };
    if (!state.selectedFile) return { text: "请先上传图片", disabled: true, icon: "alert" };
    // Removed isAnalyzingImage check here because the final button is distinct now
    if (!state.selectedStrategyId) return { text: "请选择一个灵感方向", disabled: true, icon: "alert" };
    if (state.selectedPersonaIds.length === 0) return { text: "请选择人设", disabled: true, icon: "alert" };
    return { text: "开始生成", disabled: false, icon: "sparkles" };
  };

  const buttonState = getButtonState();
  const displayPersonas = [...PERSONAS, ...customPersonas];

  return (
    <div className="h-screen bg-gray-950 text-slate-200 selection:bg-indigo-500/30 flex flex-col overflow-hidden">
      
      {/* Fixed Header with High Z-Index */}
      <header className="flex-none h-16 bg-gray-950/80 backdrop-blur-md border-b border-gray-800 z-[999] px-6 flex items-center justify-between relative">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Zap className="text-white" size={20} fill="currentColor" />
          </div>
          <h1 className="font-bold text-xl tracking-tight text-white">
            AI文案大师 <span className="text-indigo-400 font-mono text-sm ml-2">v2.1</span>
          </h1>
        </div>
        
        {/* API KEY INPUT - FORCED VISIBLE */}
        <div className="flex items-center gap-4">
           <div className="relative group">
               <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                   <Key size={14} className={apiKey ? "text-emerald-500" : "text-gray-500"} />
               </div>
               <input 
                   type="password"
                   value={apiKey}
                   onChange={(e) => setApiKey(e.target.value)}
                   placeholder="输入 Gemini API Key"
                   className={`
                       pl-9 pr-4 py-1.5 rounded-full text-xs font-mono bg-gray-900 border transition-all w-48 focus:w-64 outline-none
                       ${apiKey ? 'border-emerald-900 text-emerald-400 focus:border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.1)]' : 'border-gray-700 text-gray-300 focus:border-indigo-500'}
                   `}
               />
               {!apiKey && (
                   <div className="absolute top-10 right-0 w-64 p-3 bg-gray-800 border border-gray-700 rounded-xl shadow-xl text-xs text-gray-400 z-50 hidden group-focus-within:block animate-in fade-in slide-in-from-top-2">
                       需要 Google AI Studio API Key 才能运行。<br/>
                       <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">点击这里免费获取</a>
                   </div>
               )}
           </div>
        </div>
      </header>

      {/* Main Layout - Grid with Independent Scrolling Columns */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 lg:p-6 overflow-hidden relative z-0">
        <div className="grid lg:grid-cols-12 gap-6 h-full">
          
          {/* LEFT COLUMN: Controls */}
          <div className="lg:col-span-4 xl:col-span-3 h-full flex flex-col bg-gray-900/30 border border-gray-800 rounded-2xl overflow-hidden backdrop-blur-sm shadow-xl">
             
             {/* Scrollable Content Area */}
             <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6">
                
                {/* 1. Image Upload */}
                <section>
                    <div className="flex items-center justify-between mb-3">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                             1. 上传图片
                        </label>
                        {state.selectedFile && (
                          <button 
                            onClick={handleFileClear} 
                            className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors"
                          >
                            <Trash2 size={12} /> 清除
                          </button>
                        )}
                    </div>
                    <ImageUploader 
                        selectedFile={state.selectedFile}
                        previewUrl={state.previewUrl}
                        onFileSelect={handleFileSelect}
                        onClear={handleFileClear}
                    />
                </section>

                {/* 2. Smart Context Input + Analyze Button */}
                <section className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                                2. 添加背景 (可选)
                        </label>
                    </div>
                    
                    <textarea
                    value={userContextInput}
                    onChange={handleContextChange}
                    placeholder="输入自定义场景 (例如：送给男朋友的礼物)..."
                    className={`
                        w-full bg-gray-900 border border-gray-800 rounded-xl p-3 text-sm text-gray-200 placeholder-gray-600 
                        focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all resize-none h-20 mb-3
                    `}
                    disabled={state.isAnalyzingImage}
                    />

                    {/* NEW: Explicit Analyze Button */}
                    <button
                        onClick={handleAnalyzeImage}
                        disabled={!state.selectedFile || state.isAnalyzingImage || !apiKey}
                        className={`
                            w-full py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2
                            ${!state.selectedFile || !apiKey
                                ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                                : 'bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30'
                            }
                        `}
                    >
                        {state.isAnalyzingImage ? (
                            <><RefreshCw className="animate-spin" size={16}/> 正在构思...</>
                        ) : (
                            <><ScanEye size={16}/> ✨ 智能分析图片 & 构思剧情</>
                        )}
                    </button>
                </section>

                {/* 3. Strategy Selector */}
                {(state.isAnalyzingImage || state.generatedStrategies.length > 0) && (
                  <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <div className="flex items-center justify-between mb-3">
                          <label className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                               3. 选择创作灵感
                          </label>
                      </div>
                      <StrategySelector 
                          strategies={state.generatedStrategies}
                          selectedId={state.selectedStrategyId}
                          onSelect={handleStrategySelect}
                          isLoading={state.isAnalyzingImage}
                      />
                  </section>
                )}

                {/* 4. Persona Selection */}
                <section>
                    <div className="flex items-center justify-between mb-3">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                             4. 选择人设
                        </label>
                        <span className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded-full font-mono">
                          {state.selectedPersonaIds.length}
                        </span>
                    </div>
                    <PersonaSelector 
                        personas={displayPersonas}
                        selectedIds={state.selectedPersonaIds}
                        onToggle={handlePersonaToggle}
                        onAddCustom={handleAddCustomPersona}
                        disabled={state.isGlobalGenerating}
                    />
                </section>
             </div>

             {/* Fixed Footer with Button */}
             <div className="flex-none p-5 border-t border-gray-800 bg-gray-900/80 backdrop-blur-md z-10">
                <button
                    onClick={handleGenerate}
                    disabled={buttonState.disabled}
                    className={`
                        group relative w-full py-4 rounded-xl font-bold text-lg tracking-wide transition-all duration-300 border
                        ${buttonState.disabled 
                            ? 'bg-gray-800 border-gray-700 text-gray-500 cursor-not-allowed opacity-70' 
                            : 'bg-indigo-600 border-indigo-500 hover:bg-indigo-500 hover:border-indigo-400 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] active:scale-[0.98]'
                        }
                    `}
                >
                    <span className="flex items-center justify-center gap-2">
                        {buttonState.icon === 'spinner' && (
                            <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                        )}
                        {buttonState.icon === 'alert' && (
                            <AlertCircle size={20} className="text-gray-500" />
                        )}
                        {buttonState.icon === 'key' && (
                            <Key size={20} className="text-gray-500" />
                        )}
                        {buttonState.icon === 'sparkles' && (
                            <Sparkles className="group-hover:text-yellow-300 transition-colors" size={20} />
                        )}
                        
                        {buttonState.text}
                    </span>
                </button>
             </div>
          </div>

          {/* RIGHT COLUMN: Results Stream */}
          <div className="lg:col-span-8 xl:col-span-9 h-full flex flex-col bg-gray-900/10 border border-gray-800/50 rounded-2xl overflow-hidden">
             
             {/* Header for Stream */}
             <div className="flex-none h-16 flex items-center justify-between px-6 border-b border-gray-800 bg-gray-950/50 backdrop-blur-md">
                 <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <LayoutGrid size={20} className="text-indigo-500" />
                    灵感瀑布流
                 </h2>
                 {state.results.length > 0 && (
                     <button 
                        onClick={() => setState(prev => ({...prev, results: []}))}
                        className="text-xs font-medium text-gray-500 hover:text-white transition-colors bg-gray-900 px-3 py-1.5 rounded-lg border border-gray-800 hover:border-gray-600"
                     >
                        清空历史
                     </button>
                 )}
             </div>

             {/* Scrollable Results Area */}
             <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                <div className="max-w-4xl mx-auto flex flex-col gap-6">
                    {state.results.length === 0 ? (
                        <div className="h-[60vh] flex flex-col items-center justify-center text-gray-600 border-2 border-dashed border-gray-800/50 rounded-3xl bg-gray-900/20">
                            <div className="p-4 bg-gray-900 rounded-full mb-4">
                                <Sparkles size={32} className="text-gray-700" />
                            </div>
                            <p className="text-lg font-medium text-gray-500">准备创作</p>
                            <p className="text-sm">输入 Key -> 上传图片 -> 分析图片 -> 选择灵感 -> 生成</p>
                        </div>
                    ) : (
                        state.results.map((result) => {
                            const persona = displayPersonas.find(p => p.id === result.personaId);
                            if (!persona) return null;
                            return (
                                <ResultCard 
                                    key={result.id}
                                    content={result}
                                    persona={persona}
                                    onRetry={() => handleRetryCard(result.id)}
                                />
                            );
                        })
                    )}
                </div>
             </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;