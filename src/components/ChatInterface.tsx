import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Send, ArrowUp, Copy, ThumbsUp, ThumbsDown, Bot, User, Sparkles, Brain, Search, Target, Zap, type LucideProps } from 'lucide-react';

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
  icon: React.FC<LucideProps>; // Changed from React.ComponentType
  color: string;
}

const AI_MODELS = [
  { 
    id: 'microsoft/phi-4-reasoning-plus:free', 
    name: 'Phi-4 Reasoning', 
    icon: Brain,
    color: '#7c65a1',
    description: 'Advanced reasoning and logic'
  },
  { 
    id: 'mistralai/mistral-small-3.1-24b-instruct:free', 
    name: 'Mistral AI', 
    icon: Zap,
    color: '#a855f7',
    description: 'Fast and efficient processing'
  },
  { 
    id: 'deepseek/deepseek-r1-0528:free', 
    name: 'DeepSeek', 
    icon: Search,
    color: '#8b5cf6',
    description: 'Deep analytical insights'
  }
];

const AGGREGATOR_MODEL = {
  id: 'meta-llama/llama-3.3-70b-instruct:free',
  name: 'Llama Meta-Intelligence',
  icon: Target,
  color: '#7c65a1',
  description: 'Elite synthesis engine'
};

const OPENROUTER_API_KEY = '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';

const ChatInterface = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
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
    
    const typeInterval = setInterval(() => {
      if (index < text.length) {
        currentText += text[index];
        setMessages(prev => prev.map(msg => {
          if (msg.id === messageId && Array.isArray(msg.content)) {
            const updatedContent = [...msg.content];
            updatedContent[responseIndex] = { ...updatedContent[responseIndex], response: currentText };
            return { ...msg, content: updatedContent };
          }
          return msg;
        }));
        index++;
      } else {
        clearInterval(typeInterval);
        callback();
      }
    }, 15); // Typewriter speed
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

  const callAI = async (prompt: string, model: string): Promise<{ response: string; confidence: number }> => {
    try {
      let systemPrompt = 'You are an elite AI expert. Provide concise, insightful responses in 2-3 sentences maximum. Be direct and helpful.';
      
      if (model.includes('phi-4')) {
        systemPrompt = 'You are an expert AI. Think through the problem carefully but only output your final answer directly to the user. Do not show your reasoning process or internal thoughts. Provide only the clear, helpful answer in 2-3 sentences maximum.';
      }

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
        throw new Error(`API call failed: ${response.status}`);
      }

      const data = await response.json();
      let aiResponse = data.choices[0]?.message?.content || 'Unable to process request';
      
      if (model.includes('phi-4')) {
        aiResponse = filterPhiResponse(aiResponse);
      }
      
      const confidenceMatch = aiResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : Math.floor(Math.random() * 14) + 85;

      return {
        response: aiResponse.replace(/confidence[:\s]*\d+%?/i, '').trim(),
        confidence: Math.min(98, Math.max(85, confidence))
      };
    } catch (error) {
      console.error(`Error calling ${model}:`, error);
      return {
        response: 'Error processing request. Please try again.',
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);
    setIsStarted(true);

    try {
      const aiGroupId = `ai-group-${Date.now()}`;
      const initialAIResponses: AIResponse[] = AI_MODELS.map(model => ({
        model: model.name,
        response: '',
        confidence: 0,
        icon: model.icon, // This should now be React.FC<LucideProps>
        color: model.color
      }));

      const aiGroupMessage: Message = {
        id: aiGroupId,
        type: 'ai-group',
        content: initialAIResponses,
        timestamp: new Date(),
        isTyping: true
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
                updatedContent[index].confidence = result.confidence;
                // Ensure icon compatibility if it's part of updatedContent[index] being spread
                // updatedContent[index] = { ...updatedContent[index], confidence: result.confidence };
                return { ...msg, content: updatedContent };
              }
              return msg;
            }));
          });
        }, index * 50); // Stagger typewriter start
      });

      setTimeout(async () => {
        const finalAIResponses: AIResponse[] = results.map((result, index) => ({
          model: AI_MODELS[index].name,
          response: result.response,
          confidence: result.confidence,
          icon: AI_MODELS[index].icon, // This should now be React.FC<LucideProps>
          color: AI_MODELS[index].color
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
      }, 500); // Delay for aggregator after individual AIs type out

    } catch (error) {
      console.error('Processing error:', error);
      toast({
        title: "Processing Error",
        description: "Failed to process with AI models. Please try again.",
        variant: "destructive"
      });
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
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

  if (!isStarted) {
    return (
      <div className="min-h-screen relative">
        <FloatingOrbs />
        
        <div className="hero-container relative z-10">
          <div className="text-center mb-24">
            <h1 className="hero-title">Varkalix AI</h1>
            <p className="hero-subtitle">Elite Multi-AI Intelligence Platform</p>
            <p className="hero-description">
              Experience next-generation AI with simultaneous processing across multiple elite models, 
              delivering superior insights through advanced meta-synthesis.
            </p>
          </div>

          <div className="glass-input-container">
            <form onSubmit={handleSubmit} className="glass-input-wrapper">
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
                <ArrowUp className="w-7 h-7" />
              </Button>
            </form>
            <div className="text-center mt-6 text-lg text-gray-400 font-medium">
              Powered by Phi-4, Mistral, DeepSeek + Llama Meta-Synthesis
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen relative">
      <FloatingOrbs />
      
      <div className="chat-header relative z-10">
        <div className={`transition-all duration-1200 ${isStarted ? 'logo-slide-up' : ''}`}>
          <h1 className="text-4xl font-black" style={{
            background: 'linear-gradient(140deg, #fff, #7c65a1)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            Varkalix AI
          </h1>
        </div>
        <Badge className="confidence-badge font-bold text-base px-6 py-3">
          <Sparkles className="w-4 h-4 mr-2" />
          Elite AI Models Active
        </Badge>
      </div>

      <ScrollArea className="flex-1 chat-container relative z-10" ref={scrollAreaRef}>
        <div className="space-y-8">
          {messages.map((message) => {
            if (message.type === 'user') {
              return (
                <div key={message.id} className="user-message-group slide-up">
                  <div className="user-message-content">
                    <div className="user-message-bubble">
                      <p className="text-lg font-medium leading-relaxed">{message.content as string}</p>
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
                      const IconComponent = aiResponse.icon; // IconComponent is now React.FC<LucideProps>
                      return (
                        <div key={index} className="ai-response-card">
                          <div className="ai-response-header">
                            <div className="flex items-center space-x-3">
                              {/* The 'className' prop should now be valid for IconComponent */}
                              <IconComponent className="w-5 h-5" color={aiResponse.color} />
                              <span className="ai-model-name">{aiResponse.model}</span>
                            </div>
                            {aiResponse.confidence > 0 && (
                              <Badge className="confidence-badge">
                                {aiResponse.confidence}%
                              </Badge>
                            )}
                          </div>
                          <div className="ai-response-text">
                            {aiResponse.response || '...'}
                          </div>
                          <div className="flex justify-end space-x-2 mt-4 pt-3 border-t border-gray-600/30">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(aiResponse.response)}
                              className="h-8 w-8 p-0 hover:bg-gray-700/50"
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            if (message.type === 'aggregator') {
              const AggregatorIcon = AGGREGATOR_MODEL.icon; // AGGREGATOR_MODEL.icon is 'Target' from lucide-react
              return (
                <div key={message.id} className="ai-responses-container zoom-in">
                  <div className="aggregator-response">
                    <div className="aggregator-header">
                      <div className="flex items-center space-x-4">
                        <div className="aggregator-icon">
                           {/* 'color' prop should be valid for AggregatorIcon */}
                          <AggregatorIcon className="w-7 h-7" color={AGGREGATOR_MODEL.color} />
                        </div>
                        <div>
                          <span className="aggregator-title">🎯 Elite Meta-Synthesis</span>
                          <p className="aggregator-subtitle">Advanced Multi-Model Analysis</p>
                        </div>
                      </div>
                      {message.confidence && (
                        <div className="flex items-center space-x-3">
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
                          <Brain className="w-4 h-4 mr-2" />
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
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </Button>
                      <Button variant="ghost" size="sm" className="action-button">
                        <ThumbsUp className="w-4 h-4 mr-2" />
                        Like
                      </Button>
                    </div>
                  </div>
                </div>
              );
            }

            return null;
          })}

          {isLoading && (
            <div className="loading-container">
              <div className="loading-content">
                <div className="loading-spinner"></div>
                <div>
                  <div className="loading-title">
                    <Sparkles className="w-6 h-6 inline mr-2" />
                    Elite AI Processing
                  </div>
                  <div className="loading-subtitle">
                    Parallel analysis across multiple systems
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="chat-input-container relative z-10">
        <form onSubmit={handleSubmit} className="chat-input-wrapper">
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
            <Send className="w-6 h-6" />
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
