
import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Send, ArrowUp, Copy, ThumbsUp, Brain, Search, Zap, Sparkles, Bot, type LucideProps, Briefcase, Lightbulb, FileText } from 'lucide-react';

interface Message {
  id: string;
  type: 'user' | 'ai-group';
  content: string | AIResponse[];
  confidence?: number;
  timestamp: Date;
  isTyping?: boolean;
}

interface AIResponse {
  model: string;
  response: string;
  confidence: number;
  icon: React.FC<LucideProps>;
  color: string;
  isTyping?: boolean;
}

// Updated AI_MODELS - now with Gemma
const AI_MODELS = [
  { 
    id: 'mistralai/mistral-small-3.1-24b-instruct:free', 
    name: 'Mistral Small', 
    icon: Zap,
    color: 'hsl(var(--primary))',
    description: 'Fast and efficient processing'
  },
  { 
    id: 'deepseek/deepseek-r1-0528:free', 
    name: 'DeepSeek', 
    icon: Search,
    color: 'hsl(200 75% 60%)',
    description: 'Deep analytical insights'
  },
  { 
    id: 'google/gemma-3n-e4b-it:free',
    name: 'Gemma', 
    icon: Sparkles,
    color: 'hsl(45 90% 55%)',
    description: 'Balanced and versatile'
  }
];

const OPENROUTER_API_KEY = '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';

// Adjusted Conversation Starters based on the image in previous interactions
const CONVERSATION_STARTERS = [
  { text: "Help me create a Presentation", category: "Content Help", icon: FileText },
  { text: "Suggest some innovative ideas for a tech startup", category: "Suggestions", icon: Lightbulb },
  { text: "Help me apply for a job application", category: "Job Application", icon: Briefcase },
  { text: "Explain the basics of blockchain", category: "Explain", icon: Brain },
];

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isStarted, setIsStarted] = useState(false); // This might need to be always true now or managed by Layout
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  };

  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(scrollToBottom, 100);
      return () => clearTimeout(timer);
    }
  }, [messages, isLoading]);

  // Ensure isStarted is true if there are messages or if the component mounts
  // as part of the main interface
  useEffect(() => {
    setIsStarted(true); 
  }, []);

  const typewriterEffect = (text: string, messageId: string, responseIndex: number, callback: () => void) => {
    let currentText = '';
    let index = 0;
    
    setMessages(prev => prev.map(msg => {
      if (msg.id === messageId && Array.isArray(msg.content)) {
        const updatedContent = [...msg.content];
        updatedContent[responseIndex] = { ...updatedContent[responseIndex], isTyping: true, response: '' };
        return { ...msg, content: updatedContent };
      }
      return msg;
    }));
    
    const typeInterval = setInterval(() => {
      if (index < text.length) {
        currentText += text[index];
        setMessages(prev => prev.map(msg => {
          if (msg.id === messageId && Array.isArray(msg.content)) {
            const updatedContent = [...msg.content];
            if (updatedContent[responseIndex]) {
                updatedContent[responseIndex] = { ...updatedContent[responseIndex], response: currentText };
            }
            return { ...msg, content: updatedContent };
          }
          return msg;
        }));
        index++;
      } else {
        clearInterval(typeInterval);
        setMessages(prev => prev.map(msg => {
            if (msg.id === messageId && Array.isArray(msg.content)) {
                const updatedContent = [...msg.content];
                if (updatedContent[responseIndex]) {
                    updatedContent[responseIndex] = { ...updatedContent[responseIndex], isTyping: false };
                }
                return { ...msg, content: updatedContent };
            }
            return msg;
        }));
        callback();
      }
    }, 15);
  };

  const filterPhiResponse = (response: string): string => {
    // Remove reasoning patterns from Phi-4 responses
    const reasoningPatterns = [
      /^.*?(?:The user|User|I need to|I should|Let me|I'll|I will).*?(?:\.|:)\s*/i,
      /^.*?(?:reasoning|analysis|thinking|approach).*?:\s*/i,
      /^.*?(?:step by step|first|initially|to answer).*?[:.]\s*/i,
      /^\s*(?:Here's|This is|The answer is|My response is).*?[:.]\s*/i
    ];
    
    let cleanResponse = response;
    reasoningPatterns.forEach(pattern => {
      cleanResponse = cleanResponse.replace(pattern, '');
    });
    
    return cleanResponse.trim();
  };

  const callAI = async (prompt: string, modelIdentifier: string): Promise<{ response: string; confidence: number; isRateLimitError?: boolean }> => {
    try {
      let systemPrompt = 'You are an elite AI expert. Provide concise, insightful responses in 2-3 sentences maximum. Be direct and helpful.';
      
      // Note: phi-4 is no longer in AI_MODELS, this specific check might be less relevant
      // or needs to be generalized if similar filtering is needed for other models.
      if (modelIdentifier.includes('phi-4')) { 
        systemPrompt = 'You are an expert AI. Think through the problem carefully but only output your final answer directly to the user. Do not show your reasoning process or internal thoughts. Provide only the clear, helpful answer in 2-3 sentences maximum.';
      }

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          // Removed 'HTTP-Referer' and 'X-Title' headers
        },
        body: JSON.stringify({
          model: modelIdentifier,
          messages: [
            {
              role: 'system',
              content: systemPrompt
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 400,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        if (response.status === 429) {
          console.error(`Rate limit exceeded for ${modelIdentifier}`);
          return {
            response: `Rate limit hit for ${modelIdentifier}. Please try again later.`,
            confidence: 0,
            isRateLimitError: true,
          };
        }
        const errorBody = await response.text();
        console.error(`API call failed for ${modelIdentifier}: ${response.status} ${response.statusText}`, errorBody);
        throw new Error(`API call to ${modelIdentifier} failed: ${response.status} ${response.statusText}. Body: ${errorBody}`);
      }

      const data = await response.json();
      let aiResponse = data.choices[0]?.message?.content || 'Unable to process request';
      
      if (modelIdentifier.includes('phi-4')) { // Keep for safety, though phi-4 is not in current list
        aiResponse = filterPhiResponse(aiResponse);
      }
      
      const confidenceMatch = aiResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : Math.floor(Math.random() * 14) + 85;

      return {
        response: aiResponse.replace(/confidence[:\s]*\d+%?/i, '').trim(),
        confidence: Math.min(98, Math.max(85, confidence)),
        isRateLimitError: false,
      };
    } catch (error) {
      console.error(`Error calling ${modelIdentifier}:`, error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        response: `Error processing request with ${modelIdentifier}. ${errorMessage}`,
        confidence: 50,
        isRateLimitError: false,
      };
    }
  };

  const handleSubmit = async (e: React.FormEvent | null, starterQuery?: string) => {
    if (e) e.preventDefault();
    const query = starterQuery || inputValue;
    if (!query.trim() || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: query.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    if (!starterQuery) setInputValue('');
    setIsLoading(true);

    try {
      const aiGroupId = `ai-group-${Date.now()}`;
      const initialAIResponses: AIResponse[] = AI_MODELS.map(model => ({
        model: model.name,
        response: '',
        confidence: 0,
        icon: model.icon,
        color: model.color,
        isTyping: true
      }));

      const aiGroupMessage: Message = {
        id: aiGroupId,
        type: 'ai-group',
        content: initialAIResponses,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiGroupMessage]);

      // Stagger API calls to avoid rate limits
      const aiPromises = AI_MODELS.map((model, index) => 
        new Promise<Awaited<ReturnType<typeof callAI>>>(resolve => 
          setTimeout(async () => {
            const result = await callAI(userMessage.content as string, model.id);
            resolve(result);
          }, index * 350) // 350ms stagger between requests
        )
      );

      const results = await Promise.all(aiPromises);

      // Check if any model hit a rate limit
      const rateLimitError = results.find(r => r.isRateLimitError);
      if (rateLimitError) {
        toast({
          title: "API Rate Limit Reached",
          description: "You've used the free quota for today. Please wait or try again later.",
          variant: "destructive",
        });
      }

      // We will set isLoading to false once all typewriter effects complete
      let completedCount = 0;

      // Start typewriter for each AI response
      results.forEach((result, index) => {
        typewriterEffect(result.response, aiGroupId, index, () => {
          // This callback runs when a single typewriter finishes
          setMessages(prev => prev.map(msg => {
            if (msg.id === aiGroupId && Array.isArray(msg.content)) {
              const updatedContent = [...msg.content];
              if (updatedContent[index]) {
                  updatedContent[index] = { 
                      ...updatedContent[index], 
                      confidence: result.confidence,
                      isTyping: false
                  };
              }
              return { ...msg, content: updatedContent };
            }
            return msg;
          }));

          completedCount++;
          if (completedCount === results.length) {
            setIsLoading(false); // All models are done, turn off loading
          }
        });
      });

    } catch (error) {
      console.error('Processing error in handleSubmit:', error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred during processing.";
      toast({
        title: "Processing Error",
        description: `Failed to process with AI models. ${errorMessage}`,
        variant: "destructive"
      });
      setIsLoading(false);
      setMessages(prev => prev.map(msg => {
        if (msg.type === 'ai-group' && Array.isArray(msg.content)) {
            const updatedContent = msg.content.map(resp => ({...resp, isTyping: false, response: resp.response || "Error"}));
            return {...msg, content: updatedContent};
        }
        return msg;
      }));
    }
  };

  const handleStarterClick = (query: string) => {
    setInputValue(query); 
    handleSubmit(null, query);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Response copied to clipboard",
    });
  };

  const FloatingOrbs = () => (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <div className="floating-orb"></div>
      <div className="floating-orb"></div>
      <div className="floating-orb"></div>
    </div>
  );

  // The initial "landing page" state (if !isStarted) is now less relevant
  // as ChatInterface is part of a larger layout.
  // We can show a "select a chat or start new" message if messages array is empty.
  if (!isStarted || (isStarted && messages.length === 0 && !isLoading)) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <FloatingOrbs />
        <div className="hero-container relative z-10">
            <div className="text-center mb-16">
              <h1 className="hero-title">Varkalix AI</h1>
              <p className="hero-subtitle">Elite Multi-AI Intelligence Platform</p>
              <p className="hero-description">
                Select a chat from the sidebar or start a new conversation.
              </p>
            </div>

            <div className="glass-input-container">
              <form onSubmit={(e) => handleSubmit(e)} className="glass-input-wrapper">
                <Textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask Varkalix AI anything..."
                  className="glass-input"
                  disabled={isLoading}
                />
                <Button 
                  type="submit" 
                  className="glass-send-button"
                  disabled={isLoading || !inputValue.trim()}
                >
                  <ArrowUp className="w-6 h-6" />
                </Button>
              </form>
              <div className="conversation-starter-container grid grid-cols-1 md:grid-cols-2 gap-3 mt-8 mb-4 max-w-3xl mx-auto">
                {CONVERSATION_STARTERS.map((starter, index) => {
                  const StarterIcon = starter.icon;
                  return (
                    <button 
                      key={index} 
                      onClick={() => handleStarterClick(starter.text)}
                      className="conversation-starter-button flex flex-col items-center justify-center p-4 text-center"
                      disabled={isLoading}
                    >
                      <div className="mb-2 p-3 rounded-full bg-primary/10">
                        <StarterIcon className="w-6 h-6 text-primary" />
                      </div>
                      <span className="font-semibold text-sm text-foreground mb-1">{starter.category}</span>
                      <span className="text-xs text-muted-foreground">{starter.text.substring(0,40)}{starter.text.length > 40 ? '...' : ''}</span>
                    </button>
                  );
                })}
            </div>
            <div className="text-center mt-4 text-sm text-gray-400 font-medium">
              Powered by {AI_MODELS.map(m => m.name).join(' & ')}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative">
      <FloatingOrbs />
      
      <ScrollArea className="flex-1 chat-container relative z-10 p-6" ref={scrollAreaRef}>
        <div className="space-y-6">
          {messages.map((message) => {
            if (message.type === 'user') {
              return (
                <div key={message.id} className="user-message-group slide-up">
                  <div className="user-message-content">
                    <div className="user-message-bubble">
                      <p>{message.content as string}</p>
                    </div>
                  </div>
                </div>
              );
            }

            if (message.type === 'ai-group' && Array.isArray(message.content)) {
              return (
                <div key={message.id} className="ai-responses-container slide-in-left">
                  <div className="ai-responses-grid">
                    {message.content.map((aiResponse, index) => {
                      const IconComponent = aiResponse.icon;
                      return (
                        <div key={index} className="ai-response-card">
                          <div className="ai-response-header">
                            <div className="flex items-center space-x-2.5">
                              <IconComponent className="w-4 h-4" style={{ color: aiResponse.color }} />
                              <span className="ai-model-name">{aiResponse.model}</span>
                            </div>
                            {aiResponse.confidence > 0 && !aiResponse.isTyping && (
                              <Badge className="confidence-badge">
                                {aiResponse.confidence}%
                              </Badge>
                            )}
                          </div>
                          <div className="ai-response-text">
                            {aiResponse.isTyping ? (
                              <div className="typing-indicator flex items-center h-full">
                                <span></span><span></span><span></span>
                              </div>
                            ) : (
                              aiResponse.response || '...'
                            )}
                          </div>
                          {!aiResponse.isTyping && aiResponse.response && (
                            <div className="flex justify-end space-x-1.5 mt-3 pt-2.5 border-t border-gray-600/15">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard(aiResponse.response)}
                                className="h-7 w-7 p-0 hover:bg-gray-700/30"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            return null;
          })}

          {/* REMOVED generic loading spinner, as per-card typing indicators provide better UX */}
        </div>
      </ScrollArea>

      <div className="chat-input-container p-6 border-t border-border relative z-10 bg-background/80 backdrop-blur-md">
        <form onSubmit={(e) => handleSubmit(e)} className="chat-input-wrapper">
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Continue the conversation..."
            className="chat-input"
            disabled={isLoading}
          />
          <Button 
            type="submit" 
            className="glass-send-button"
            disabled={isLoading || !inputValue.trim()}
          >
            <Send className="w-5 h-5" />
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
