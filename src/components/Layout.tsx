
import React, { useState, useCallback } from 'react';
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar';
import AppSidebar from './AppSidebar';
import { ChatSession } from '@/types';
import ChatInterface from './ChatInterface'; // Assuming ChatInterface is in the same folder or adjust path

const initialMockSessions: ChatSession[] = [
  { id: 'chat1', title: 'Quantum Computing Explained', timestamp: new Date(Date.now() - 3600000 * 2) },
  { id: 'chat2', title: 'AI Advancements Overview', timestamp: new Date(Date.now() - 3600000 * 5) },
  { id: 'chat3', title: 'Healthy Dinner Recipes', timestamp: new Date(Date.now() - 3600000 * 24) },
];

const Layout: React.FC = () => {
  const [chatSessions, setChatSessions] = useState<ChatSession[]>(initialMockSessions);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);

  const handleNewChat = useCallback(() => {
    const newChatId = `chat-${Date.now()}`;
    // For now, just set new ID. Message clearing handled by ChatInterface key change.
    // In future, would add to chatSessions list:
    // setChatSessions(prev => [{ id: newChatId, title: 'New Chat', timestamp: new Date() }, ...prev]);
    setActiveChatId(newChatId);
  }, []);

  const handleSelectChat = useCallback((id: string) => {
    setActiveChatId(id);
  }, []);
  
  // Automatically select the first chat or create a new one if none is active
  React.useEffect(() => {
    if (!activeChatId) {
      if (chatSessions.length > 0) {
        setActiveChatId(chatSessions[0].id);
      } else {
        handleNewChat();
      }
    }
  }, [activeChatId, chatSessions, handleNewChat]);


  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <AppSidebar
          chatSessions={chatSessions}
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          activeChatId={activeChatId}
        />
        <SidebarInset className="flex-1 flex flex-col">
          <header className="h-16 flex items-center border-b border-border px-6 sticky top-0 bg-background/80 backdrop-blur-md z-10">
            <SidebarTrigger className="mr-4" />
            <h2 className="text-lg font-semibold">
              {activeChatId && chatSessions.find(s => s.id === activeChatId)?.title || "New Chat"}
            </h2>
          </header>
          <main className="flex-1 overflow-y-auto">
            {activeChatId && <ChatInterface key={activeChatId} />}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default Layout;
