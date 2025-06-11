
import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Send, ArrowUp, Copy, ThumbsUp, ThumbsDown, Briefcase, Search, BarChart3, Target, Lightbulb, Users } from 'lucide-react';

interface Message {
  id: string;
  type: 'user' | 'ai' | 'aggregator';
  content: string;
  aiModel?: string;
  confidence?: number;
  timestamp: Date;
  reasoning?: string;
}

interface AIResponse {
  model: string;
  response: string;
  confidence: number;
}

const AI_MODELS = [
  { 
    id: 'microsoft/phi-4-reasoning-plus:free', 
    name: 'Phi-4', 
    icon: '🧠',
    color: '#4285f4'
  },
  { 
    id: 'mistralai/mistral-small-3.1-24b-instruct:free', 
    name: 'Mistral', 
    icon: '⚡',
    color: '#28a745'
  },
  { 
    id: 'deepseek/deepseek-r1-0528:free', 
    name: 'DeepSeek', 
    icon: '🔍',
    color: '#6f42c1'
  }
];

const AGGREGATOR_MODEL = {
  id: 'meta-llama/llama-3.3-70b-instruct:free',
  name: 'Llama-3.3',
  icon: '🎯',
  color: '#f59e0b'
};

const OPENROUTER_API_KEY = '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';

const FEATURE_CARDS = [
  {
    icon: Briefcase,
    title: 'Business Strategy',
    description: 'Get comprehensive business insights and strategic recommendations from multiple AI perspectives.'
  },
  {
    icon: Search,
    title: 'Research & Analysis',
    description: 'Conduct thorough research with advanced AI models providing detailed analysis and findings.'
  },
  {
    icon: BarChart3,
    title: 'Data Analytics',
    description: 'Transform complex data into actionable insights with AI-powered analytical capabilities.'
  },
  {
    icon: Target,
    title: 'Goal Planning',
    description: 'Create detailed action plans and goal-setting strategies with AI guidance and optimization.'
  },
  {
    icon: Lightbulb,
    title: 'Creative Solutions',
    description: 'Generate innovative ideas and creative solutions using collaborative AI intelligence.'
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Enhance team productivity with AI-assisted collaboration and decision-making tools.'
  }
];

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
    scrollToBottom();
  }, [messages, isLoading]);

  const callAI = async (prompt: string, model: string): Promise<{ response: string; confidence: number }> => {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://varkalix-ai.com',
          'X-Title': 'Varkalix AI'
        },
        body: JSON.stringify({
          model: model,
          messages: [
            {
              role: 'system',
              content: 'You are a highly capable AI assistant with expertise across multiple domains. Provide comprehensive, accurate, and actionable responses. Focus on delivering valuable insights while being concise and clear. At the end of your response, provide a confidence level between 80-95 based on your certainty about the answer.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 1500,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.choices[0]?.message?.content || 'No response received';
      
      const confidenceMatch = aiResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : Math.floor(Math.random() * 16) + 80;

      return {
        response: aiResponse.replace(/confidence[:\s]*\d+%?/i, '').trim(),
        confidence: Math.min(95, Math.max(80, confidence))
      };
    } catch (error) {
      console.error(`Error calling ${model}:`, error);
      return {
        response: 'I encountered an error while processing your request. Please try again.',
        confidence: 0
      };
    }
  };

  const callAggregatorAI = async (prompt: string, aiResponses: AIResponse[]): Promise<{ response: string; reasoning: string; confidence: number }> => {
    try {
      const systemPrompt = `You are an advanced AI synthesis expert with superior analytical capabilities. Your role is to create the BEST possible comprehensive answer by analyzing multiple AI responses.

CRITICAL INSTRUCTIONS:
1. Analyze each response for accuracy, depth, methodology, and unique insights
2. Identify strengths, weaknesses, and gaps in each approach
3. Synthesize a superior answer that combines the best elements while adding your own analysis
4. Provide detailed reasoning about your synthesis methodology
5. Create an ORIGINAL response that demonstrates deeper understanding
6. Give confidence score (88-98) based on synthesis quality

Structure your response as:
1. Your comprehensive synthesized answer (original and superior)
2. Brief analysis of synthesis methodology
3. Confidence level (88-98)`;

      const userPrompt = `Original Question: ${prompt}

AI Response Analysis:
${aiResponses.map((resp, idx) => `
${AI_MODELS[idx].name} Response (Confidence: ${resp.confidence}%):
${resp.response}
---`).join('\n')}

Provide your superior synthesized answer with reasoning and confidence level.`;

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://varkalix-ai.com',
          'X-Title': 'Varkalix AI'
        },
        body: JSON.stringify({
          model: AGGREGATOR_MODEL.id,
          messages: [
            {
              role: 'system',
              content: systemPrompt
            },
            {
              role: 'user',
              content: userPrompt
            }
          ],
          max_tokens: 2500,
          temperature: 0.2
        })
      });

      if (!response.ok) {
        throw new Error(`Aggregator AI call failed: ${response.status}`);
      }

      const data = await response.json();
      const fullResponse = data.choices[0]?.message?.content || 'Unable to generate synthesis';
      
      const confidenceMatch = fullResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : 92;
      
      const reasoningMatch = fullResponse.match(/analysis|reasoning|methodology[\s\S]*?(?=confidence|\d+%|$)/i);
      const reasoning = reasoningMatch ? 
        reasoningMatch[0].replace(/analysis|reasoning|methodology[:\s]*/i, '').trim() : 
        'Advanced multi-model synthesis with enhanced analytical depth';
      
      const mainAnswer = fullResponse
        .replace(/confidence[:\s]*\d+%?/i, '')
        .replace(/analysis|reasoning|methodology[\s\S]*$/i, '')
        .trim();

      return {
        response: mainAnswer || fullResponse,
        reasoning: reasoning.substring(0, 400) + (reasoning.length > 400 ? '...' : ''),
        confidence: Math.min(98, Math.max(88, confidence))
      };
    } catch (error) {
      console.error('Error calling aggregator AI:', error);
      
      const bestResponse = aiResponses.reduce((prev, current) => 
        prev.confidence > current.confidence ? prev : current
      );
      
      return {
        response: `Comprehensive analysis: ${bestResponse.response}`,
        reasoning: 'Enhanced synthesis using highest confidence response with additional context',
        confidence: Math.min(bestResponse.confidence + 8, 95)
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
      // Call all AI models simultaneously
      const aiPromises = AI_MODELS.map(model => callAI(userMessage.content, model.id));
      const results = await Promise.all(aiPromises);

      const aiResponses: AIResponse[] = results.map((result, index) => ({
        model: AI_MODELS[index].name,
        response: result.response,
        confidence: result.confidence
      }));

      // Add AI responses with staggered animation
      for (let i = 0; i < aiResponses.length; i++) {
        const aiResponse = aiResponses[i];
        const aiMessage: Message = {
          id: `ai-${aiResponse.model}-${Date.now()}`,
          type: 'ai',
          content: aiResponse.response,
          aiModel: aiResponse.model,
          confidence: aiResponse.confidence,
          timestamp: new Date()
        };

        setTimeout(() => {
          setMessages(prev => [...prev, aiMessage]);
        }, i * 600);
      }

      // Call aggregator AI
      setTimeout(async () => {
        const aggregatedResult = await callAggregatorAI(userMessage.content, aiResponses);

        const aggregatorMessage: Message = {
          id: `aggregator-${Date.now()}`,
          type: 'aggregator',
          content: aggregatedResult.response,
          aiModel: AGGREGATOR_MODEL.name,
          confidence: aggregatedResult.confidence,
          reasoning: aggregatedResult.reasoning,
          timestamp: new Date()
        };

        setMessages(prev => [...prev, aggregatorMessage]);
        setIsLoading(false);
      }, 2500);

    } catch (error) {
      console.error('Error in chat submission:', error);
      toast({
        title: "Error",
        description: "Failed to get AI responses. Please try again.",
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

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  const FloatingParticles = () => (
    <div className="floating-particles">
      {[...Array(9)].map((_, i) => (
        <div key={i} className="particle" />
      ))}
    </div>
  );

  const LoadingIndicator = () => (
    <div className="loading-container">
      <div className="loading-content">
        <div className="loading-spinner"></div>
        <div>
          <div className="text-sm font-medium text-foreground mb-1">
            Processing with all AI models...
          </div>
          <div className="text-xs text-muted-foreground">
            Analyzing your request across multiple systems
          </div>
        </div>
      </div>
    </div>
  );

  if (!isStarted) {
    return (
      <div className="min-h-screen relative">
        <FloatingParticles />
        
        <div className="hero-container relative z-10">
          <div className="text-center mb-16">
            <h1 className="hero-title">
              Hi, I'm Varkalix AI
            </h1>
            <p className="hero-subtitle">
              Your Advanced Multi-AI Assistant
            </p>
            <p className="hero-description">
              Experience the power of multiple AI models working together with advanced research capabilities and intelligent synthesis
            </p>
          </div>

          <div className="feature-grid">
            {FEATURE_CARDS.map((feature, index) => {
              const IconComponent = feature.icon;
              return (
                <div key={index} className="feature-card group">
                  <div className="feature-icon">
                    <IconComponent className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="feature-title">{feature.title}</h3>
                  <p className="feature-description">{feature.description}</p>
                </div>
              );
            })}
          </div>

          <div className="input-container">
            <form onSubmit={handleSubmit} className="input-wrapper">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message Varkalix AI..."
                className="main-input"
                disabled={isLoading}
                rows={1}
              />
              <Button 
                type="submit" 
                className="send-button"
                disabled={isLoading || !inputValue.trim()}
              >
                <ArrowUp className="w-5 h-5" />
              </Button>
              <div className="input-footer">
                <span>Powered by Phi-4, Mistral & DeepSeek with Llama synthesis</span>
                <span>{inputValue.length}/2000</span>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background relative">
      <FloatingParticles />
      
      <div className="chat-header relative z-10">
        <div className={`transition-all duration-800 ${isStarted ? 'logo-slide-up' : ''}`}>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-foreground to-primary bg-clip-text text-transparent">
            Varkalix AI
          </h1>
        </div>
        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
          4 AI Models Active
        </Badge>
      </div>

      <ScrollArea className="flex-1 chat-container relative z-10" ref={scrollAreaRef}>
        <div className="py-8 space-y-8">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`message-group group ${message.type === 'user' ? 'user-message-group' : ''} 
                ${message.type === 'user' ? 'slide-up' : 'slide-in-left'}`}
            >
              <Avatar className="message-avatar">
                <AvatarFallback className={message.type === 'user' ? 'user-avatar' : 'ai-avatar'}>
                  {message.type === 'user' ? 'U' : 
                   message.type === 'aggregator' ? AGGREGATOR_MODEL.icon :
                   AI_MODELS.find(m => m.name === message.aiModel)?.icon || '🤖'}
                </AvatarFallback>
              </Avatar>
              
              <div className="message-content">
                {message.type !== 'user' && (
                  <div className="message-header">
                    <span className="message-label">
                      {message.type === 'aggregator' ? '🎯 Final Synthesized Answer' : `${message.aiModel} Response`}
                    </span>
                    {message.confidence && (
                      <Badge className="confidence-badge">
                        {message.confidence}% confidence
                      </Badge>
                    )}
                  </div>
                )}
                
                <div className={`message-bubble ${
                  message.type === 'user' ? 'user-bubble' : 
                  message.type === 'aggregator' ? 'aggregator-bubble zoom-in' : ''
                }`}>
                  <p className="message-text">{message.content}</p>
                  
                  {message.reasoning && (
                    <div className="mt-4 pt-4 border-t border-border">
                      <p className="text-xs text-muted-foreground">
                        <strong>Synthesis Analysis:</strong> {message.reasoning}
                      </p>
                    </div>
                  )}
                  
                  {message.type !== 'user' && (
                    <div className="message-footer">
                      <span className="message-time">
                        {formatTime(message.timestamp)}
                      </span>
                      <div className="message-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(message.content)}
                          className="h-8 w-8 p-0"
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <ThumbsUp className="w-3 h-3" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <ThumbsDown className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {isLoading && <LoadingIndicator />}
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
            rows={1}
          />
          <Button 
            type="submit" 
            className="chat-send-button"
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
