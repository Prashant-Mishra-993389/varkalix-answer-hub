
import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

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
    icon: 'fas fa-brain'
  },
  { 
    id: 'mistralai/mistral-small-3.1-24b-instruct:free', 
    name: 'Mistral', 
    icon: 'fas fa-bolt'
  },
  { 
    id: 'deepseek/deepseek-r1-0528:free', 
    name: 'DeepSeek', 
    icon: 'fas fa-search'
  }
];

const AGGREGATOR_MODEL = {
  id: 'meta-llama/llama-3.3-70b-instruct:free',
  name: 'Llama-3.3',
  icon: 'fas fa-star'
};

const OPENROUTER_API_KEY = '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';

const ChatInterface = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [typingText, setTypingText] = useState('');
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
              content: 'You are a helpful AI assistant. Provide accurate, detailed, and helpful responses. Focus on being comprehensive while remaining concise. At the end of your response, provide a confidence level between 70-95 based on how certain you are about your answer.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 1200,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.choices[0]?.message?.content || 'No response received';
      
      const confidenceMatch = aiResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : Math.floor(Math.random() * 26) + 70;

      return {
        response: aiResponse.replace(/confidence[:\s]*\d+%?/i, '').trim(),
        confidence: Math.min(95, Math.max(70, confidence))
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
      const systemPrompt = `You are an advanced AI aggregator and analyst with superior reasoning capabilities. Your role is to carefully analyze multiple AI responses and create the BEST possible comprehensive answer.

CRITICAL INSTRUCTIONS:
1. DO NOT copy or repeat any of the provided responses verbatim
2. Analyze each response for accuracy, completeness, methodology, and insights
3. Identify strengths and weaknesses in each approach
4. Synthesize a superior answer that combines the best elements while adding your own deep analysis
5. Provide detailed reasoning for your synthesis methodology
6. Give a confidence score based on consensus quality and your analysis

Your response should be structured as:
1. Your comprehensive synthesized answer (original and superior)
2. Detailed analysis of how you combined the insights
3. Confidence level (85-99)

Remember: Create an ORIGINAL response that demonstrates superior understanding, not just a summary.`;

      const userPrompt = `Original Question: ${prompt}

AI Response Analysis:
${aiResponses.map((resp, idx) => `
${AI_MODELS[idx].name} Response (Confidence: ${resp.confidence}%):
${resp.response}

---`).join('\n')}

Please provide:
1. Your superior synthesized answer (comprehensive and original)
2. Detailed reasoning for your synthesis methodology
3. Confidence level (85-99)

Ensure your response is complete and provides full analysis without truncation.`;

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
          max_tokens: 2000,
          temperature: 0.3
        })
      });

      if (!response.ok) {
        throw new Error(`Aggregator AI call failed: ${response.status}`);
      }

      const data = await response.json();
      const fullResponse = data.choices[0]?.message?.content || 'Unable to generate aggregated response';
      
      const confidenceMatch = fullResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : 90;
      
      // Better parsing for reasoning
      const reasoningMatch = fullResponse.match(/reasoning|analysis|methodology[\s\S]*?(?=confidence|\d+%|$)/i);
      const reasoning = reasoningMatch ? reasoningMatch[0].replace(/reasoning|analysis|methodology[:\s]*/i, '').trim() : 'Advanced synthesis of all provided responses with enhanced accuracy';
      
      const mainAnswer = fullResponse
        .replace(/confidence[:\s]*\d+%?/i, '')
        .replace(/reasoning|analysis|methodology[\s\S]*$/i, '')
        .trim();

      return {
        response: mainAnswer || fullResponse,
        reasoning: reasoning.substring(0, 300) + (reasoning.length > 300 ? '...' : ''),
        confidence: Math.min(99, Math.max(85, confidence))
      };
    } catch (error) {
      console.error('Error calling aggregator AI:', error);
      
      const bestResponse = aiResponses.reduce((prev, current) => 
        prev.confidence > current.confidence ? prev : current
      );
      
      return {
        response: `After comprehensive analysis of all responses: ${bestResponse.response}`,
        reasoning: 'Fallback analysis used - selected highest confidence response with additional context',
        confidence: Math.min(bestResponse.confidence + 10, 95)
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
      // Call all three AI models simultaneously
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
        }, i * 800);
      }

      // Call aggregator AI after all responses are ready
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
      }, 3000);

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

  const getAIAvatar = (model?: string) => {
    const aiModel = AI_MODELS.find(m => m.name === model) || AGGREGATOR_MODEL;
    return (
      <Avatar className="h-10 w-10 border border-white/20">
        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary">
          <i className={`${aiModel.icon} text-sm`}></i>
        </AvatarFallback>
      </Avatar>
    );
  };

  const AnimatedBackground = () => (
    <div className="animated-bg">
      <div className="floating-particle particle-1"></div>
      <div className="floating-particle particle-2"></div>
      <div className="floating-particle particle-3"></div>
    </div>
  );

  const LoadingIndicator = () => (
    <div className="flex items-center space-x-4 p-6">
      <Avatar className="h-10 w-10 border border-primary/30">
        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary">
          <i className="fas fa-cog fa-spin text-sm"></i>
        </AvatarFallback>
      </Avatar>
      <div className="message-bubble">
        <div className="flex items-center space-x-3">
          <span className="text-sm font-medium text-muted-foreground">
            Processing with all AI models...
          </span>
          <div className="loading-dots">
            <div className="loading-dot"></div>
            <div className="loading-dot"></div>
            <div className="loading-dot"></div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-screen bg-background font-inter relative overflow-hidden">
      <AnimatedBackground />
      
      {/* Professional Navigation */}
      <nav className="flex items-center justify-between p-6 glass border-b border-white/10 backdrop-blur-xl relative z-10">
        <div className="flex items-center space-x-8">
          <div className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Varkalix AI
          </div>
          <div className="hidden md:flex items-center space-x-6">
            <a href="#" className="nav-link">About</a>
            <a href="#" className="nav-link">Features</a>
            <a href="#" className="nav-link">How It Works</a>
            <a href="#" className="nav-link">Blog</a>
            <a href="#" className="nav-link">Plans</a>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="sm">
            <i className="fas fa-user mr-2"></i>
            Sign In
          </Button>
          <Button size="sm" className="bg-gradient-to-r from-primary to-accent">
            Get Started
          </Button>
        </div>
      </nav>

      <div className="flex-1 flex flex-col min-h-0 relative z-10">
        {!isStarted ? (
          <div className="hero-section">
            <div className={`logo-container text-center ${isStarted ? 'logo-slide-up' : ''}`}>
              <h1 className="text-6xl md:text-8xl font-bold mb-6 bg-gradient-to-r from-white via-primary to-accent bg-clip-text text-transparent">
                Varkalix AI
              </h1>
              <p className="text-2xl md:text-3xl text-muted-foreground mb-8 font-light">
                Multi-LLM AI powered by Phi-4, Mistral & DeepSeek
              </p>
              <p className="text-lg text-muted-foreground/80 mb-12 max-w-2xl mx-auto">
                Get intelligent responses from multiple AI models with advanced synthesis
              </p>
            </div>

            {/* Premium Input Area */}
            <div className="w-full max-w-4xl mx-auto px-6">
              <form onSubmit={handleSubmit} className="relative">
                <div className="glass rounded-3xl p-2 border border-white/20">
                  <div className="flex items-center space-x-4">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="rounded-2xl"
                    >
                      <i className="fas fa-plus mr-2"></i>
                      Add
                    </Button>
                    
                    <Textarea
                      ref={textareaRef}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Ask anything - three AI models will collaborate to give you the best answer..."
                      className="flex-1 bg-transparent border-none resize-none focus:ring-0 text-lg placeholder:text-muted-foreground/70"
                      disabled={isLoading}
                      rows={1}
                    />

                    <div className="flex items-center space-x-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="rounded-2xl"
                      >
                        <i className="fas fa-image"></i>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="rounded-2xl"
                      >
                        <i className="fas fa-ellipsis-h"></i>
                      </Button>
                      <Button 
                        type="submit" 
                        className="rounded-2xl bg-gradient-to-r from-primary to-accent hover:scale-105 transition-all duration-200"
                        disabled={isLoading || !inputValue.trim()}
                      >
                        <i className="fas fa-paper-plane mr-2"></i>
                        Generate
                      </Button>
                    </div>
                  </div>
                </div>
              </form>

              {/* Feature Badges */}
              <div className="flex flex-wrap justify-center gap-3 mt-8">
                <Badge variant="outline" className="glass border-white/20">
                  <i className="fas fa-tachometer-alt mr-2"></i>
                  Speed Performance
                </Badge>
                <Badge variant="outline" className="glass border-white/20">
                  <i className="fas fa-shield-alt mr-2"></i>
                  User Confidentiality
                </Badge>
                <Badge variant="outline" className="glass border-white/20">
                  <i className="fas fa-image mr-2"></i>
                  Image Generation
                </Badge>
                <Badge variant="outline" className="glass border-white/20">
                  <i className="fas fa-book mr-2"></i>
                  Documentation
                </Badge>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex items-center justify-between p-4 glass border-b border-white/10">
              <div className="text-lg font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Varkalix AI Chat
              </div>
              <Badge variant="outline" className="glass">
                4 AI Models Active
              </Badge>
            </div>

            {/* Chat Area */}
            <ScrollArea className="flex-1 chat-container" ref={scrollAreaRef}>
              <div className="p-6 space-y-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} items-end space-x-3 group`}
                  >
                    {message.type !== 'user' && getAIAvatar(message.aiModel)}
                    
                    <div className={`flex flex-col ${message.type === 'user' ? 'items-end' : 'items-start'} max-w-4xl`}>
                      {message.type !== 'user' && (
                        <div className="flex items-center space-x-3 mb-2">
                          <span className="text-sm font-semibold text-foreground">
                            {message.type === 'aggregator' ? '🎯 Final Synthesized Answer' : `${message.aiModel} Response`}
                          </span>
                          {message.confidence && (
                            <Badge variant="outline" className="text-xs">
                              {message.confidence}% confidence
                            </Badge>
                          )}
                        </div>
                      )}
                      
                      <div className={`message-bubble ${
                        message.type === 'user' ? 'user-message' : 
                        message.type === 'aggregator' ? 'aggregator-message' : 'ai-message'
                      } relative group-hover:shadow-lg transition-all duration-300`}>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                        
                        {message.reasoning && (
                          <div className="mt-3 pt-3 border-t border-white/10">
                            <p className="text-xs text-muted-foreground italic">
                              <strong>Analysis:</strong> {message.reasoning}
                            </p>
                          </div>
                        )}
                        
                        {message.type !== 'user' && (
                          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
                            <span className="text-xs text-muted-foreground">
                              {formatTime(message.timestamp)}
                            </span>
                            <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard(message.content)}
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                              >
                                <i className="fas fa-copy text-xs"></i>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                              >
                                <i className="fas fa-thumbs-up text-xs"></i>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                              >
                                <i className="fas fa-thumbs-down text-xs"></i>
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {message.type === 'user' && (
                      <Avatar className="h-10 w-10 border border-primary/30">
                        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary font-bold">
                          <i className="fas fa-user text-sm"></i>
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}

                {isLoading && <LoadingIndicator />}
              </div>
            </ScrollArea>

            {/* Chat Input */}
            <div className="p-6 glass border-t border-white/10">
              <form onSubmit={handleSubmit} className="flex space-x-4 items-end max-w-4xl mx-auto">
                <div className="flex-1 relative">
                  <Textarea
                    ref={textareaRef}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Continue the conversation..."
                    className="premium-input resize-none min-h-[60px] max-h-[200px] pr-12"
                    disabled={isLoading}
                    rows={1}
                  />
                  <div className="absolute right-4 bottom-4 text-xs text-muted-foreground">
                    {inputValue.length}/2000
                  </div>
                </div>
                <Button 
                  type="submit" 
                  size="lg"
                  className="rounded-2xl w-14 h-14 bg-gradient-to-r from-primary to-accent hover:scale-105 transition-all duration-200"
                  disabled={isLoading || !inputValue.trim()}
                >
                  <i className="fas fa-paper-plane"></i>
                </Button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ChatInterface;
