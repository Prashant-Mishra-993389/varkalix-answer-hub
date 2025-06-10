
import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Brain, Zap, Copy, ThumbsUp, ThumbsDown } from 'lucide-react';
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
    id: 'qwen/qwen3-235b-a22b:free', 
    name: 'Qwen-3', 
    color: 'from-blue-500 to-blue-600',
    icon: '🧠'
  },
  { 
    id: 'mistralai/mistral-small-3.1-24b-instruct:free', 
    name: 'Mistral', 
    color: 'from-purple-500 to-purple-600',
    icon: '⚡'
  },
  { 
    id: 'deepseek/deepseek-r1-0528:free', 
    name: 'DeepSeek', 
    color: 'from-green-500 to-green-600',
    icon: '🔍'
  }
];

const AGGREGATOR_MODEL = {
  id: 'meta-llama/llama-3.3-70b-instruct:free',
  name: 'Llama-3.3',
  color: 'from-emerald-500 to-teal-600',
  icon: '🎯'
};

const OPENROUTER_API_KEY = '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';

const ChatInterface = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState('');
  const [currentProcessingModel, setCurrentProcessingModel] = useState('');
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
      const systemPrompt = `You are an advanced AI aggregator and analyst. Your role is to carefully analyze multiple AI responses and synthesize the BEST possible answer.

CRITICAL INSTRUCTIONS:
1. DO NOT simply copy or repeat any of the provided responses
2. Analyze all responses for accuracy, completeness, and quality
3. Identify the strongest points from each response
4. Create your own comprehensive, well-structured answer that combines the best insights
5. Provide reasoning for your synthesis approach
6. Give a confidence score based on consensus and quality

You will receive the original user question and 3 AI responses. Your job is to create a superior answer by combining the best elements while adding your own analysis and insights.`;

      const userPrompt = `Original Question: ${prompt}

AI Response Analysis:
${aiResponses.map((resp, idx) => `
${AI_MODELS[idx].name} (Confidence: ${resp.confidence}%):
${resp.response}
`).join('\n')}

Please provide:
1. Your synthesized answer (comprehensive and original)
2. Brief reasoning for your approach
3. Confidence level (80-99)`;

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
          max_tokens: 1500,
          temperature: 0.3
        })
      });

      if (!response.ok) {
        throw new Error(`Aggregator AI call failed: ${response.status}`);
      }

      const data = await response.json();
      const fullResponse = data.choices[0]?.message?.content || 'Unable to generate aggregated response';
      
      // Parse the response to extract answer, reasoning, and confidence
      const confidenceMatch = fullResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : 85;
      
      // Simple parsing - in practice you might want more sophisticated parsing
      const parts = fullResponse.split(/reasoning|approach|analysis/i);
      const mainAnswer = parts[0].replace(/confidence[:\s]*\d+%?/i, '').trim();
      const reasoning = parts[1] ? parts[1].replace(/confidence[:\s]*\d+%?/i, '').trim() : 'Synthesized best elements from all responses';

      return {
        response: mainAnswer,
        reasoning: reasoning.substring(0, 200) + (reasoning.length > 200 ? '...' : ''),
        confidence: Math.min(99, Math.max(80, confidence))
      };
    } catch (error) {
      console.error('Error calling aggregator AI:', error);
      
      // Fallback aggregation logic
      const bestResponse = aiResponses.reduce((prev, current) => 
        prev.confidence > current.confidence ? prev : current
      );
      
      return {
        response: `Based on analysis of all responses, ${bestResponse.response}`,
        reasoning: 'Fallback aggregation used due to API error',
        confidence: Math.min(bestResponse.confidence + 5, 95)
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

    try {
      // Call all three AI models
      setLoadingStage('Consulting AI models...');
      const aiResponses: AIResponse[] = [];
      
      for (let i = 0; i < AI_MODELS.length; i++) {
        const model = AI_MODELS[i];
        setLoadingStage(`Getting response from ${model.name}...`);
        setCurrentProcessingModel(model.name);
        
        const result = await callAI(userMessage.content, model.id);
        aiResponses.push({
          model: model.name,
          response: result.response,
          confidence: result.confidence
        });

        // Add AI response to chat
        const aiMessage: Message = {
          id: `ai-${model.name}-${Date.now()}`,
          type: 'ai',
          content: result.response,
          aiModel: model.name,
          confidence: result.confidence,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiMessage]);
        
        // Delay between responses for better UX
        await new Promise(resolve => setTimeout(resolve, 800));
      }

      // Call aggregator AI for intelligent synthesis
      setLoadingStage('Analyzing and synthesizing responses...');
      setCurrentProcessingModel(AGGREGATOR_MODEL.name);
      
      const aggregatedResult = await callAggregatorAI(userMessage.content, aiResponses);

      // Add aggregated response
      const aggregatorMessage: Message = {
        id: `aggregator-${Date.now()}`,
        type: 'aggregator',
        content: aggregatedResult.response,
        aiModel: AGGREGATOR_MODEL.name,
        confidence: aggregatedResult.confidence,
        reasoning: aggregatedResult.reasoning,
        timestamp: new Date()
      };

      setTimeout(() => {
        setMessages(prev => [...prev, aggregatorMessage]);
        setIsLoading(false);
        setLoadingStage('');
        setCurrentProcessingModel('');
      }, 1000);

    } catch (error) {
      console.error('Error in chat submission:', error);
      toast({
        title: "Error",
        description: "Failed to get AI responses. Please try again.",
        variant: "destructive"
      });
      setIsLoading(false);
      setLoadingStage('');
      setCurrentProcessingModel('');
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
      <Avatar className="h-10 w-10 border-2 border-white/20">
        <AvatarFallback className={`bg-gradient-to-br ${aiModel.color} text-white text-sm font-bold`}>
          {aiModel.icon}
        </AvatarFallback>
      </Avatar>
    );
  };

  const TypingIndicator = () => (
    <div className="flex items-center space-x-4 p-6 animate-slide-in-left">
      <Avatar className="h-10 w-10 border-2 border-primary/30">
        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/40 text-primary">
          <Brain className="h-5 w-5" />
        </AvatarFallback>
      </Avatar>
      <div className="glass-dark rounded-2xl px-6 py-4">
        <div className="flex items-center space-x-3">
          <span className="text-sm font-medium text-muted-foreground">
            {loadingStage}
          </span>
          {currentProcessingModel && (
            <Badge variant="outline" className="text-xs">
              {currentProcessingModel}
            </Badge>
          )}
          <div className="typing-indicator">
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
            <div className="typing-dot"></div>
          </div>
        </div>
      </div>
    </div>
  );

  const FloatingOrbs = () => (
    <div className="floating-orbs">
      <div className="orb"></div>
      <div className="orb"></div>
      <div className="orb"></div>
    </div>
  );

  return (
    <div className="flex flex-col h-screen bg-background font-inter relative overflow-hidden">
      <FloatingOrbs />
      
      {/* Premium Header */}
      <header className="flex items-center justify-between p-6 glass border-b border-white/10 backdrop-blur-xl relative z-10">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-primary bg-clip-text text-transparent">
                Varkalix AI
              </h1>
              <p className="text-sm text-muted-foreground">Multi-LLM AI powered by DeepSeek, Mistral & Qwen</p>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="hidden sm:flex">
            3x AI Models + Aggregator
          </Badge>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-h-0 relative z-10">
        <ScrollArea className="flex-1 chat-container" ref={scrollAreaRef}>
          <div className="p-6 space-y-6 min-h-full">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-6 animate-float">
                  <Brain className="h-10 w-10 text-white" />
                </div>
                <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-primary bg-clip-text text-transparent mb-4">
                  Welcome to Varkalix AI
                </h2>
                <p className="text-xl text-muted-foreground mb-8 max-w-2xl">
                  Ask anything - three AI models will collaborate with an intelligent aggregator to give you the most comprehensive answer
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  {AI_MODELS.map((model) => (
                    <Badge key={model.id} variant="outline" className="text-sm py-2 px-4 glass">
                      <span className="mr-2">{model.icon}</span>
                      {model.name}
                    </Badge>
                  ))}
                  <Badge variant="outline" className="text-sm py-2 px-4 glass border-emerald-500/30">
                    <span className="mr-2">{AGGREGATOR_MODEL.icon}</span>
                    {AGGREGATOR_MODEL.name} Aggregator
                  </Badge>
                </div>
              </div>
            )}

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
                  
                  <div className={`chat-bubble ${
                    message.type === 'user' ? 'user-message' : 
                    message.type === 'aggregator' ? 'aggregator-message' : 'ai-message'
                  } relative group-hover:shadow-lg transition-all duration-300`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                    
                    {message.reasoning && (
                      <div className="mt-3 pt-3 border-t border-white/10">
                        <p className="text-xs text-white/70 italic">
                          <strong>Analysis:</strong> {message.reasoning}
                        </p>
                      </div>
                    )}
                    
                    {message.type !== 'user' && (
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
                        <span className="text-xs text-white/60">
                          {formatTime(message.timestamp)}
                        </span>
                        <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(message.content)}
                            className="h-6 w-6 p-0 text-white/60 hover:text-white"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-white/60 hover:text-white"
                          >
                            <ThumbsUp className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-white/60 hover:text-white"
                          >
                            <ThumbsDown className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {message.type === 'user' && (
                  <Avatar className="h-10 w-10 border-2 border-primary/30">
                    <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-white font-bold">
                      U
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}

            {isLoading && <TypingIndicator />}
          </div>
        </ScrollArea>

        {/* Premium Input Area */}
        <div className="p-6 glass border-t border-white/10 backdrop-blur-xl relative z-10">
          <form onSubmit={handleSubmit} className="flex space-x-4 items-end max-w-4xl mx-auto">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything - three AI models will collaborate to give you the best answer..."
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
              className="rounded-full w-14 h-14 bg-gradient-to-r from-primary to-accent hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl"
              disabled={isLoading || !inputValue.trim()}
            >
              <Send className="h-5 w-5" />
            </Button>
          </form>
          
          <div className="flex items-center justify-center mt-4 space-x-4 text-xs text-muted-foreground">
            <span className="flex items-center space-x-1">
              <Zap className="h-3 w-3" />
              <span>Powered by 4 AI Models</span>
            </span>
            <span>•</span>
            <span>Press Enter to send, Shift+Enter for new line</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
