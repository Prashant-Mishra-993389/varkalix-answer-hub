
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Layout from "./components/Layout"; // Import the new Layout component
// We'll need placeholder pages for new routes later
// import ChatPage from "./pages/ChatPage";
// import HistoryPage from "./pages/HistoryPage";
// import SettingsPage from "./pages/SettingsPage";


const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Layout> {/* Wrap routes with Layout */}
          <Routes>
            <Route path="/" element={<Index />} />
            {/* Placeholder routes for sidebar navigation, actual components to be created */}
            <Route path="/chat" element={<Index />} /> {/* For now, /chat also points to Index */}
            <Route path="/history" element={<div>History Page (TODO)</div>} />
            <Route path="/settings" element={<div>Settings Page (TODO)</div>} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
