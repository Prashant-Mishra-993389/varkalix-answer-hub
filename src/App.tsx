
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Layout from "./components/Layout";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/chat" element={<div className="flex items-center justify-center h-full">Chat Page</div>} />
            <Route path="/calendar" element={<div className="flex items-center justify-center h-full">Calendar Page</div>} />
            <Route path="/mail" element={<div className="flex items-center justify-center h-full">Mail Page</div>} />
            <Route path="/files" element={<div className="flex items-center justify-center h-full">Files Page</div>} />
            <Route path="/settings" element={<div className="flex items-center justify-center h-full">Settings Page</div>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
