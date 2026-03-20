import React, { useState, useEffect, useMemo, createContext, useContext } from 'react';
import { 
  Terminal, 
  User, 
  Bot, 
  Settings, 
  Code, 
  Clipboard, 
  Check, 
  Trash2, 
  AlertCircle,
  BrainCircuit,
  Wrench,
  Search,
  Moon,
  Sun,
  Maximize2,
  Minimize2,
  Copy
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- Utility Functions ---

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Recursively parse nested JSON strings
const deepParseJSON = (value) => {
  if (typeof value === 'string') {
    // Only attempt to parse if it looks like JSON (starts with { or [)
    const trimmed = value.trim();
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || 
        (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        const parsed = JSON.parse(value);
        // Recursively parse the result if it's an object/array
        if (typeof parsed === 'object' && parsed !== null) {
          return deepParseJSON(parsed);
        }
        return parsed; 
      } catch (e) {
        return value; // Not valid JSON, return original string
      }
    }
    return value;
  }
  
  if (Array.isArray(value)) {
    return value.map(deepParseJSON);
  }
  
  if (typeof value === 'object' && value !== null) {
    const newObj = {};
    for (const key in value) {
      newObj[key] = deepParseJSON(value[key]);
    }
    return newObj;
  }
  
  return value;
};

// --- Theme Context ---

const ThemeContext = createContext();

const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') || 'system';
    }
    return 'system';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

const useTheme = () => useContext(ThemeContext);


// --- Components ---

const JsonViewer = ({ data, level = 0 }) => {
  // Simple recursive JSON tree viewer if we don't want just a code block
  // For now, let's stick to SyntaxHighlighter for cleanliness, but unstringified
  const { theme } = useTheme();
  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  
  return (
    <SyntaxHighlighter 
      language="json" 
      style={isDark ? oneDark : oneLight}
      customStyle={{ margin: 0, borderRadius: '0.5rem', fontSize: '0.85rem' }}
      wrapLongLines={true}
    >
      {JSON.stringify(data, null, 2)}
    </SyntaxHighlighter>
  );
};

const Header = ({ loadSample, clearAll }) => {
  const { theme, toggleTheme } = useTheme();
  
  return (
    <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Terminal className="text-indigo-600 dark:text-indigo-400" />
          AI JSON Viewer
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
          Beautify API responses with Markdown, JSON detection, and Deep Parsing.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button 
          onClick={toggleTheme}
          className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          title="Toggle Theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button 
          onClick={loadSample} 
          className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
        >
          Try Sample
        </button>
        <button 
          onClick={clearAll} 
          className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 rounded-lg text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors shadow-sm flex items-center gap-2"
        >
          <Trash2 size={16} />
          Clear
        </button>
      </div>
    </header>
  );
};

const ChatMessage = ({ message }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  
  const isAssistant = message.role === 'assistant' || message.role === 'model';
  const isSystem = ['system', 'developer'].includes(message.role);
  
  // Process content: Auto-detect if the WHOLE content is JSON, or handle mixed Markdown
  const processedContent = useMemo(() => {
    let content = message.content;
    if (!content) return null;

    if (Array.isArray(content)) {
      content = content.map(part => typeof part === 'string' ? part : (part.text || JSON.stringify(part))).join('\n');
    }

    // Attempt to parse the entire message as JSON first
    if (typeof content === 'string') {
      const trimmed = content.trim();
      if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
        try {
          const obj = JSON.parse(content);
          return { type: 'json', data: deepParseJSON(obj) };
        } catch (e) {}
      }
    }

    // Otherwise treat as Markdown (which might contain code blocks we need to parse)
    return { type: 'markdown', data: content };
  }, [message.content]);

  return (
    <div className={cn("flex flex-col", isAssistant ? "items-start" : isSystem ? "items-center" : "items-end")}>
      <div className="flex items-center gap-2 mb-2 px-1">
        <div className={cn(
          "p-1 rounded",
          isAssistant ? "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300" : 
          isSystem ? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400" : 
          "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-300"
        )}>
          {isAssistant ? <Bot size={14} /> : isSystem ? <Settings size={14} /> : <User size={14} />}
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
          {message.role}
        </span>
      </div>

      <div className={cn(
        "w-full md:max-w-[95%] rounded-2xl p-5 shadow-sm border transition-all overflow-hidden",
        isAssistant 
          ? "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-tl-none" 
          : isSystem 
            ? "bg-slate-50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400 italic text-sm text-center border-dashed"
            : "bg-indigo-600 dark:bg-indigo-700 border-indigo-700 dark:border-indigo-600 text-white rounded-tr-none shadow-indigo-100 dark:shadow-none"
      )}>
        
        {message.reasoning_content && (
          <div className="mb-4 border-l-4 border-amber-400 bg-amber-50/50 dark:bg-amber-900/20 p-3 rounded-r-lg text-slate-600 dark:text-slate-300 text-sm">
            <div className="flex items-center gap-2 mb-2 font-bold text-amber-700 dark:text-amber-500 text-[10px] uppercase tracking-widest">
              <BrainCircuit size={14} />
              Reasoning Trace
            </div>
            <div className="prose prose-sm max-w-none prose-amber dark:prose-invert opacity-90 italic">
              <ReactMarkdown>{message.reasoning_content}</ReactMarkdown>
            </div>
          </div>
        )}

        <div className={cn(
          "prose prose-sm max-w-none",
          !isAssistant && !isSystem ? "prose-invert" : "prose-slate dark:prose-invert"
        )}>
          {processedContent?.type === 'json' ? (
            <div className="not-prose relative">
               <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2 border-b border-slate-200 dark:border-slate-700 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Detected JSON Object</span>
                <Code size={14} />
              </div>
              <JsonViewer data={processedContent.data} />
            </div>
          ) : (
            <ReactMarkdown
              components={{
                code({ node, inline, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const contentString = String(children).replace(/\n$/, '');
                  const language = match ? match[1] : null;

                  // Try to parse JSON inside code blocks regardless of language tag
                  // (Sometimes it's just marked as 'text' or nothing)
                  let displayData = contentString;
                  let isJson = language === 'json';
                  let parsedObj = null;

                  if (!inline) {
                    try {
                      const potentialJson = JSON.parse(contentString);
                      // If successful, deep parse it
                      parsedObj = deepParseJSON(potentialJson);
                      displayData = JSON.stringify(parsedObj, null, 2);
                      isJson = true; 
                    } catch (e) {
                      // Not JSON
                    }
                  }

                  if (!inline && isJson) {
                    return (
                       <div className="not-prose my-4">
                          <div className="relative group">
                            <div className="absolute right-2 top-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded">JSON</span>
                            </div>
                            <SyntaxHighlighter
                              {...props}
                              style={isDark ? oneDark : oneLight}
                              language="json"
                              PreTag="div"
                              customStyle={{ margin: 0, borderRadius: '0.5rem' }}
                              wrapLongLines={true}
                            >
                              {displayData}
                            </SyntaxHighlighter>
                          </div>
                       </div>
                    );
                  }

                  return !inline ? (
                    <div className="not-prose my-4 relative group">
                        <div className="absolute right-2 top-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded">{language || 'text'}</span>
                        </div>
                        <SyntaxHighlighter
                          {...props}
                          style={isDark ? oneDark : oneLight}
                          language={language || 'text'}
                          PreTag="div"
                          customStyle={{ margin: 0, borderRadius: '0.5rem' }}
                          wrapLongLines={true}
                        >
                          {contentString}
                        </SyntaxHighlighter>
                    </div>
                  ) : (
                    <code className="bg-slate-100 dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 px-1 py-0.5 rounded font-mono text-[0.9em] border border-slate-200 dark:border-slate-600" {...props}>
                      {children}
                    </code>
                  );
                }
              }}
            >
              {processedContent?.data || ""}
            </ReactMarkdown>
          )}
        </div>

        {message.tool_calls && (
          <div className="mt-4 space-y-3 pt-4 border-t border-slate-100 dark:border-slate-700">
            {message.tool_calls.map((tc, i) => (
              <div key={i} className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden shadow-sm">
                <div className="bg-slate-100 dark:bg-slate-800 px-3 py-1.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-bold text-[10px] uppercase tracking-wider">
                    <Wrench size={12} />
                    Tool Call: {tc.function?.name || tc.type}
                  </div>
                </div>
                <div className="p-0">
                  <SyntaxHighlighter
                      language="json"
                      style={isDark ? oneDark : oneLight}
                      customStyle={{ margin: 0, padding: '0.75rem', fontSize: '0.75rem', background: 'transparent' }}
                      wrapLongLines={true}
                  >
                  {(() => {
                    let displayArgs = tc.function?.arguments || tc;
                    if (typeof displayArgs === 'string') {
                      try {
                        // Deep parse arguments too
                        displayArgs = deepParseJSON(JSON.parse(displayArgs));
                      } catch(e) {}
                    } else {
                        displayArgs = deepParseJSON(displayArgs);
                    }
                    return JSON.stringify(displayArgs, null, 2);
                  })()}
                  </SyntaxHighlighter>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const MainApp = () => {
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState(null);
  const [parsedData, setParsedData] = useState(null);
  const [isCopied, setIsCopied] = useState(false);

  const handleParse = (input) => {
    try {
      if (!input.trim()) {
        setParsedData(null);
        setError(null);
        return;
      }
      const data = JSON.parse(input);
      setParsedData(data);
      setError(null);
    } catch (err) {
      setError("Invalid JSON: " + err.message);
    }
  };

  const loadSample = () => {
    const sample = {
      "id": "chatcmpl-987",
      "model": "gpt-4o",
      "choices": [{
        "message": {
          "role": "assistant",
          "reasoning_content": "The user wants to see how I handle markdown and nested JSON strings.",
          "content": "# Analysis Report\n\nHere is a structured object returned as a string:\n\n```json\n{\n  \"status\": \"active\",\n  \"data\": \"{\\\"id\\\": 101, \\\"meta\\\": {\\\"source\\\": \\\"db\\\"}}\"\n}\n```\n\nI can also return a plain string that *is* just a JSON object, and the viewer should detect it.\n\nAlso, check out this nested stringified object directly in text:\n{\"embedded\": \"{\\\"nested\\\": true}\"}",
          "tool_calls": [{
            "function": {
              "name": "generate_report",
              "arguments": "{\"type\": \"markdown\", \"priority\": \"high\", \"advanced_config\": \"{\\\"deeply_nested\\\": true, \\\"items\\\": [1, 2, 3]}\"}"
            }
          }]
        }
      }],
      "usage": {"total_tokens": 120}
    };
    const str = JSON.stringify(sample, null, 2);
    setJsonInput(str);
    handleParse(str);
  };

  const clearAll = () => {
    setJsonInput('');
    setParsedData(null);
    setError(null);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(jsonInput).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const messages = useMemo(() => {
    if (!parsedData) return [];
    
    // Normalize various API formats (OpenAI, Anthropic, Gemini)
    if (parsedData.choices) return parsedData.choices.map(c => c.message || c.delta);
    if (parsedData.candidates) return parsedData.candidates.map(c => ({
      role: c.content?.role === 'model' ? 'assistant' : 'user',
      content: c.content?.parts?.map(p => p.text).join('\n')
    }));
    if (parsedData.content && Array.isArray(parsedData.content)) return [{ 
      role: parsedData.role || 'assistant', 
      content: parsedData.content.map(c => typeof c === 'string' ? c : (c.text || JSON.stringify(c))).join('\n') 
    }];
    if (Array.isArray(parsedData)) return parsedData;
    
    // Fallback for single object that might be a message
    if (parsedData.role && parsedData.content) return [parsedData];

    return [];
  }, [parsedData]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans p-4 md:p-8 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        <Header loadSample={loadSample} clearAll={clearAll} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Input Section */}
          <section className="sticky top-8">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[75vh] transition-colors">
              <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest text-nowrap">Input Raw JSON</span>
                <button onClick={copyToClipboard} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors ml-2 text-slate-500 dark:text-slate-400">
                  {isCopied ? <Check size={14} className="text-green-600 dark:text-green-400" /> : <Clipboard size={14} />}
                </button>
              </div>
              <textarea
                value={jsonInput}
                onChange={(e) => {
                  setJsonInput(e.target.value);
                  handleParse(e.target.value);
                }}
                className="flex-1 p-4 font-mono text-xs resize-none focus:outline-none bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 leading-relaxed placeholder:text-slate-300 dark:placeholder:text-slate-700"
                placeholder='Paste your API response here (OpenAI, Anthropic, Gemini format)...'
                spellCheck={false}
              />
            </div>
            {error && (
              <div className="mt-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 p-3 rounded-lg flex items-center gap-2 text-xs font-medium">
                <AlertCircle size={14} /> {error}
              </div>
            )}
          </section>

          {/* Output Section */}
          <section className="space-y-4">
            {!parsedData ? (
              <div className="h-[75vh] bg-white dark:bg-slate-900 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 p-8 text-center transition-colors">
                <Search size={40} className="mb-4 opacity-20" />
                <p className="font-medium text-lg text-slate-500 dark:text-slate-400">Waiting for JSON</p>
                <p className="text-sm">Parsed messages will appear here.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <span className="px-2 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded text-[10px] font-bold uppercase tracking-tight border border-indigo-200 dark:border-indigo-800">
                    {parsedData.model || "Unknown Model"}
                  </span>
                  {parsedData.usage && (
                    <span className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded text-[10px] font-bold uppercase tracking-tight border border-slate-200 dark:border-slate-700">
                      {parsedData.usage.total_tokens} Tokens
                    </span>
                  )}
                </div>
                
                <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-4 space-y-8 min-h-[60vh] transition-colors">
                  {messages.length > 0 ? (
                    messages.map((msg, idx) => (
                      <ChatMessage key={idx} message={msg} />
                    ))
                  ) : (
                    <div className="text-center text-slate-400 py-10">
                      No chat messages found in this JSON.
                      <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800 rounded text-left overflow-auto max-h-60">
                         <JsonViewer data={parsedData} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

const App = () => (
  <ThemeProvider>
    <MainApp />
  </ThemeProvider>
);

export default App;
