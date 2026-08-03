import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import ResetPassword from "./pages/ResetPassword";
import Roadmap from "./pages/Roadmap";
import Trust from "./pages/Trust";
import AssetCheck from "./pages/AssetCheck";
import Dashboard from "./pages/Dashboard";
import Family from "./pages/Family";
import FamilyConnection from "./pages/FamilyConnection";
import FamilyRequestDetails from "./pages/FamilyRequestDetails";
import FamilyMemberProfile from "./pages/FamilyMemberProfile";
import Medicines from "./pages/Medicines";
import Assistant from "./pages/Assistant";
import Vault from "./pages/Vault";
import Doctors from "./pages/Doctors";
import Caregivers from "./pages/Caregivers";
import SosEvents from "./pages/SosEvents";
import NotFound from "./pages/NotFound";
import { LanguageProvider } from "./i18n/LanguageContext";
import FloatingGuidanceChat from "./components/FloatingGuidanceChat";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/nutrition-guide" element={<Index />} />
            <Route path="/food-analyzer" element={<Index />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/roadmap" element={<Roadmap />} />
            <Route path="/trust" element={<Trust />} />
            <Route path="/internal/asset-check" element={<AssetCheck />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/family" element={<Family />} />
            <Route path="/family-connection" element={<FamilyConnection />} />
            <Route path="/family-connection/requests/:id" element={<FamilyRequestDetails />} />
            <Route path="/family-connection/member/:connectionId" element={<FamilyMemberProfile />} />
            <Route path="/medicines" element={<Medicines />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/vault" element={<Vault />} />
            <Route path="/doctors" element={<Doctors />} />
            <Route path="/caregivers" element={<Caregivers />} />
            <Route path="/sos-events" element={<SosEvents />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          <FloatingGuidanceChat />
        </BrowserRouter>
      </TooltipProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;

