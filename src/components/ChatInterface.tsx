
import React, { useState, useRef, useEffect } from 'react';
import { Send, Menu, Settings, User, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface Message {
  id: string;
  type: 'user' | 'ai' | 'final';
  content: string;
  aiModel?: string;
  confidence?: number;
  timestamp: Date;
}

interface AIResponse {
  model: string;
  response: string;
  confidence: number;
}

const AI_MODELS = [
  { id: 'qwen/qwen3-235b-a22b:free', name: 'Qwen 3', color: 'bg-blue-500' },
  { id: 'mistralai/mistral-small-3.1-24b-instruct:free', name: 'Mistral', color: 'bg-purple-500' },
  { id: 'deepseek/deepseek-r1-0528:free', name: 'DeepSeek', color: 'bg-green-500' }
];

const OPENROUTER_API_KEY = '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';

const ChatInterface = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState('');
  const scrollAreaRef = useRef<HTMLDivElement>(null);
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
              content: 'You are a helpful AI assistant. Provide accurate, concise, and helpful responses. At the end of your response, provide a confidence level between 0-100 based on how certain you are about your answer.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 1000,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.choices[0]?.message?.content || 'No response received';
      
      // Extract confidence from response if present, otherwise assign a random confidence
      const confidenceMatch = aiResponse.match(/confidence[:\s]*(\d+)/i);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : Math.floor(Math.random() * 30) + 70;

      return {
        response: aiResponse.replace(/confidence[:\s]*\d+%?/i, '').trim(),
        confidence: Math.min(100, Math.max(0, confidence))
      };
    } catch (error) {
      console.error(`Error calling ${model}:`, error);
      return {
        response: 'Sorry, I encountered an error while processing your request.',
        confidence: 0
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
      
      for (const model of AI_MODELS) {
        setLoadingStage(`Getting response from ${model.name}...`);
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
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiMessage]);
        
        // Small delay between responses for better UX
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Determine the most confident response
      setLoadingStage('Analyzing responses...');
      const mostConfident = aiResponses.reduce((prev, current) => 
        prev.confidence > current.confidence ? prev : current
      );

      // Add final answer
      const finalMessage: Message = {
        id: `final-${Date.now()}`,
        type: 'final',
        content: mostConfident.response,
        confidence: mostConfident.confidence,
        aiModel: mostConfident.model,
        timestamp: new Date()
      };

      setTimeout(() => {
        setMessages(prev => [...prev, finalMessage]);
        setIsLoading(false);
        setLoadingStage('');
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
    }
  };

  const TypingIndicator = () => (
    <div className="flex items-center space-x-2 p-4">
      <Avatar className="h-8 w-8">
        <AvatarFallback className="bg-muted text-xs">AI</AvatarFallback>
      </Avatar>
      <div className="bg-chat-ai text-chat-ai-foreground rounded-2xl px-4 py-3">
        <div className="typing-indicator">
          <span className="text-sm mr-2">{loadingStage}</span>
          <div className="typing-dot"></div>
          <div className="typing-dot"></div>
          <div className="typing-dot"></div>
        </div>
      </div>
    </div>
  );

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  const getAIAvatar = (model?: string) => {
    const aiModel = AI_MODELS.find(m => m.name === model);
    return (
      <Avatar className="h-8 w-8">
        <AvatarFallback className={`${aiModel?.color || 'bg-muted'} text-white text-xs`}>
          {model?.slice(0, 2) || 'AI'}
        </AvatarFallback>
      </Avatar>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-background font-inter">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b bg-card shadow-sm">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">Varkalix AI</h1>
            <p className="text-sm text-muted-foreground hidden sm:block">Your AI-Powered Answer Hub</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="icon">
            <HelpCircle className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <Settings className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <User className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-h-0">
        <ScrollArea className="flex-1 chat-container" ref={scrollAreaRef}>
          <div className="p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-12">
                <h2 className="text-2xl font-semibold text-foreground mb-2">Welcome to Varkalix AI</h2>
                <p className="text-muted-foreground mb-6">Ask me anything and I'll consult multiple AI models to give you the best answer.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {AI_MODELS.map((model) => (
                    <Badge key={model.id} variant="secondary" className="text-xs">
                      {model.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} items-end space-x-2`}
              >
                {message.type !== 'user' && getAIAvatar(message.aiModel)}
                
                <div className={`flex flex-col ${message.type === 'user' ? 'items-end' : 'items-start'}`}>
                  {message.type !== 'user' && (
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-xs font-medium text-muted-foreground">
                        {message.type === 'final' ? 'Final Answer' : message.aiModel}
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
                    message.type === 'final' ? 'final-message' : 'ai-message'
                  }`}>
                    <p className="text-sm leading-relaxed">{message.content}</p>
                  </div>
                  
                  <span className="text-xs text-muted-foreground mt-1">
                    {formatTime(message.timestamp)}
                  </span>
                </div>

                {message.type === 'user' && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-chat-user text-white">U</AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}

            {isLoading && <TypingIndicator />}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t bg-card">
          <form onSubmit={handleSubmit} className="flex space-x-2">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Enter your prompt here..."
              className="flex-1 rounded-full"
              disabled={isLoading}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="rounded-full"
              disabled={isLoading || !inputValue.trim()}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
