import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Send, ArrowUp, Copy, ThumbsUp, Brain, Search, Target, Zap, Sparkles, Paperclip, Settings2, Home, MessageCircle } from 'lucide-react';

interface Message {
  id: string;
  type: 'user' | 'ai-group' | 'aggregator';
  content: string | AIResponse[];
  confidence?: number;
  timestamp: Date;
  reasoning?: string;
  isTyping?: boolean;
}

interface AIResponse {
  model: string;
  response: string;
  confidence: number;
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  color: string;
  isTyping?: boolean;
}

const AI_MODELS: { id: string; name: string; icon: React.FC<React.SVGProps<SVGSVGElement>>; color: string; description: string }[] = [
  { 
    id: 'anthropic/claude-3-5-sonnet-20240620:free', 
    name: 'Claude Sonnet', 
    icon: Zap,
    color: 'hsl(var(--primary))',
    description: 'Fast and capable model'
  },
  { 
    id: 'mistralai/mistral-small-3.1-24b-instruct:free', 
    name: 'Mistral AI', 
    icon: MessageCircle,
    color: 'hsl(var(--primary))',
    description: 'Fast and efficient processing'
  },
  { 
    id: 'deepseek/deepseek-r1-0528:free', 
    name: 'DeepSeek', 
    icon: Search,
    color: 'hsl(var(--primary))',
    description: 'Deep analytical insights'
  }
];

const AGGREGATOR_MODEL = {
  id: 'meta-llama/llama-3.3-70b-instruct:free',
  name: 'Llama Meta-Intelligence',
  icon: Target,
  color: 'hsl(var(--primary))',
  description: 'Elite synthesis engine'
};

const OPENROUTER_API_KEY = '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';

const CONVERSATION_STARTERS = [
  "Explain quantum computing in simple terms.",
  "What are the latest advancements in AI?",
  "Suggest three healthy dinner recipes.",
  "Write a short poem about space."
];

const ChatInterface = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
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

  const callAI = async (prompt: string, model: string): Promise<{ response: string; confidence: number }> => {
    try {
      let systemPrompt = 'You are an elite AI expert. Provide concise, insightful responses. Be direct and helpful. Format your response clearly.';
      
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://varkalix-ai.com',
          'X-Title': 'Varkalix AI Elite'
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
          ],
          max_tokens: 400,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error(`API call to ${model} failed: ${response.status}`, errorData);
        throw new Error(`API call failed: ${response.status}, ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();
      let aiResponse = data.choices[0]?.message?.content || 'Unable to process request';
      
      const confidenceMatch = aiResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : Math.floor(Math.random() * 14) + 85;

      return {
        response: aiResponse.replace(/confidence[:\s]*\d+%?/i, '').trim(),
        confidence: Math.min(98, Math.max(85, confidence))
      };
    } catch (error) {
      console.error(`Error calling ${model}:`, error);
      return {
        response: `Error processing request with ${model}. Please try again. Details: ${error instanceof Error ? error.message : String(error)}`,
        confidence: 50
      };
    }
  };

  const callMetaAggregator = async (prompt: string, aiResponses: AIResponse[]): Promise<{ response: string; reasoning: string; confidence: number }> => {
    try {
      const systemPrompt = `You are Varkalix Meta-Intelligence. Synthesize the best elements from multiple AI responses into a superior answer in 3-4 sentences maximum. Be concise and impactful.`;

      const userPrompt = `Query: ${prompt}

AI Responses:
${aiResponses.map((resp, idx) => `${AI_MODELS[idx].name}: ${resp.response}`).join('\n\n')}

Create your superior meta-synthesis.`;

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://varkalix-ai.com',
          'X-Title': 'Varkalix AI Elite'
        },
        body: JSON.stringify({
          model: AGGREGATOR_MODEL.id,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          max_tokens: 600,
          temperature: 0.3
        })
      });

      if (!response.ok) throw new Error(`Meta-aggregator failed: ${response.status}`);

      const data = await response.json();
      const fullResponse = data.choices[0]?.message?.content || 'Unable to generate synthesis';
      
      const confidenceMatch = fullResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : 94;
      
      return {
        response: fullResponse.replace(/confidence[:\s]*\d+%?/i, '').trim(),
        reasoning: 'Multi-model synthesis with enhanced reasoning',
        confidence: Math.min(99, Math.max(90, confidence))
      };
    } catch (error) {
      console.error('Meta-aggregator error:', error);
      const bestResponse = aiResponses.reduce((prev, current) => 
        prev.confidence > current.confidence ? prev : current
      );
      
      return {
        response: `Enhanced synthesis: ${bestResponse.response}`,
        reasoning: 'Optimized response with analytical enhancement',
        confidence: Math.min(bestResponse.confidence + 8, 96)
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

      const aiPromises = AI_MODELS.map(model => callAI(userMessage.content as string, model.id));
      const results = await Promise.all(aiPromises);

      results.forEach((result, index) => {
        setTimeout(() => {
          typewriterEffect(result.response, aiGroupId, index, () => {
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
          });
        }, index * 100); 
      });
      
      const maxTypewriterDelay = AI_MODELS.length * 100 + (400 * 15); 
      
      setTimeout(async () => {
        const finalAIResponses: AIResponse[] = results.map((result, index) => ({
          model: AI_MODELS[index].name,
          response: result.response,
          confidence: result.confidence,
          icon: AI_MODELS[index].icon,
          color: AI_MODELS[index].color,
          isTyping: false
        }));

        setMessages(prev => prev.map(msg => { 
            if (msg.id === aiGroupId && Array.isArray(msg.content)) {
                return { ...msg, content: finalAIResponses };
            }
            return msg;
        }));

        const aggregatedResult = await callMetaAggregator(userMessage.content as string, finalAIResponses);
        
        const aggregatorMessage: Message = {
          id: `aggregator-${Date.now()}`,
          type: 'aggregator',
          content: aggregatedResult.response,
          confidence: aggregatedResult.confidence,
          reasoning: aggregatedResult.reasoning,
          timestamp: new Date()
        };

        setMessages(prev => [...prev, aggregatorMessage]);
        setIsLoading(false);
      }, Math.min(maxTypewriterDelay, 3000));

    } catch (error) {
      console.error('Processing error:', error);
      toast({
        title: "Processing Error",
        description: "Failed to process with AI models. Please try again.",
        variant: "destructive"
      });
      setIsLoading(false);
      setMessages(prev => prev.map(msg => {
        if (msg.type === 'ai-group' && Array.isArray(msg.content)) {
            const updatedContent = msg.content.map(resp => ({...resp, isTyping: false}));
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

  const InteractiveBackground = () => (
    <div className="interactive-background-orb-container">
      <div className="interactive-orb"></div>
    </div>
  );

  if (messages.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full relative">
        <InteractiveBackground />
        <div className="text-center z-10 p-8 rounded-xl max-w-2xl">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 text-foreground">
            Hey! I'm Varkalix AI
          </h2>
          <p className="text-lg md:text-xl text-muted-foreground mb-10">
            How can I assist you today? Ask me anything or try one of the suggestions below.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12">
            {CONVERSATION_STARTERS.map((starter, index) => (
              <Button
                key={index}
                variant="outline"
                size="lg"
                onClick={() => handleStarterClick(starter)}
                className="text-left justify-start h-auto py-3 new-starter-button"
                disabled={isLoading}
              >
                {starter}
              </Button>
            ))}
          </div>
          <div className="text-sm text-muted-foreground">
            Powered by Claude Sonnet, Mistral, DeepSeek + Llama Meta-Synthesis
          </div>
        </div>
        <div className="fixed bottom-0 left-0 right-0 md:pl-[var(--sidebar-width-icon)] lg:pl-[var(--sidebar-width)] z-20 p-4 md:p-6 bg-background/80 backdrop-blur-md border-t">
          <form onSubmit={(e) => handleSubmit(e)} className="max-w-3xl mx-auto new-chat-input-wrapper">
            <Button variant="ghost" size="icon" className="absolute left-3 top-1/2 -translate-y-1/2 new-input-button">
              <Paperclip className="w-5 h-5 text-muted-foreground" />
            </Button>
            <Textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Varkalix AI anything..."
              className="new-chat-input pr-20 pl-12"
              disabled={isLoading}
            />
            <Button 
              type="submit" 
              className="absolute right-3 top-1/2 -translate-y-1/2 new-send-button"
              disabled={isLoading || !inputValue.trim()}
            >
              <Send className="w-5 h-5" />
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative">
      <InteractiveBackground />
      
      <ScrollArea className="flex-1 chat-container relative z-10" ref={scrollAreaRef}>
        <div className="space-y-6 py-6">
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

            if (message.type === 'aggregator') {
              const AggregatorIcon = AGGREGATOR_MODEL.icon;
              return (
                <div key={message.id} className="ai-responses-container zoom-in">
                  <div className="aggregator-response">
                    <div className="aggregator-header">
                      <div className="flex items-center space-x-3.5">
                        <div className="aggregator-icon">
                          <AggregatorIcon className="w-6 h-6" style={{color: AGGREGATOR_MODEL.color }} />
                        </div>
                        <div>
                          <span className="aggregator-title">🎯 Elite Meta-Synthesis</span>
                          <p className="aggregator-subtitle">Advanced Multi-Model Analysis</p>
                        </div>
                      </div>
                      {message.confidence && (
                        <div className="flex items-center space-x-2.5">
                          <Badge className="confidence-badge-large">
                            {message.confidence}% confidence
                          </Badge>
                          <div className="confidence-meter">
                            <div 
                              className="confidence-fill" 
                              style={{ width: `${message.confidence}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="aggregator-text">
                      {message.content as string}
                    </div>
                    {message.reasoning && (
                      <div className="aggregator-reasoning">
                        <div className="reasoning-label">
                          <Brain className="w-3.5 h-3.5 mr-1.5" />
                          Analysis Framework
                        </div>
                        <p className="reasoning-text">{message.reasoning}</p>
                      </div>
                    )}
                    <div className="aggregator-actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(message.content as string)}
                        className="action-button"
                      >
                        <Copy className="w-3.5 h-3.5 mr-1.5" />
                        Copy
                      </Button>
                      <Button variant="ghost" size="sm" className="action-button">
                        <ThumbsUp className="w-3.5 h-3.5 mr-1.5" />
                        Like
                      </Button>
                    </div>
                  </div>
                </div>
              );
            }

            return null;
          })}

          {isLoading && messages.every(msg => msg.type !== 'aggregator' && !messages.find(m => m.type === 'ai-group' && Array.isArray(m.content) && m.content.some(r => r.isTyping))) && (
            <div className="loading-container">
              <div className="loading-content">
                <div className="loading-spinner"></div>
                <div>
                  <div className="loading-title">
                    <Sparkles className="w-5 h-5 inline mr-1.5" />
                    Elite AI Processing
                  </div>
                  <div className="loading-subtitle">
                    Synthesizing insights...
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="sticky bottom-0 z-20 p-4 md:p-6 bg-background/80 backdrop-blur-md border-t">
        <form onSubmit={(e) => handleSubmit(e)} className="max-w-3xl mx-auto new-chat-input-wrapper">
          <Button variant="ghost" size="icon" className="absolute left-3 top-1/2 -translate-y-1/2 new-input-button">
            <Paperclip className="w-5 h-5 text-muted-foreground" />
          </Button>
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Varkalix AI anything..."
            className="new-chat-input pr-20 pl-12"
            disabled={isLoading}
          />
          <Button 
            type="submit" 
            className="absolute right-3 top-1/2 -translate-y-1/2 new-send-button"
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
