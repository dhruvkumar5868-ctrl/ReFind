import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AssistantDrawer } from './components/AssistantDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { ModeBanner } from './components/ModeBanner';
import { Navbar } from './components/Navbar';
import { FindoraProvider } from './context/FindoraContext';
import { DiscoverPage } from './pages/DiscoverPage';
import { ItemDetailPage } from './pages/ItemDetailPage';
import { LandingPage } from './pages/LandingPage';
import { MatchesDashboardPage } from './pages/MatchesDashboardPage';
import { ReportFormPage } from './pages/ReportFormPage';

export default function App() {
  return (
    <ErrorBoundary>
      <FindoraProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-[#F5F0E8] text-[#3D3028] selection:bg-[#B45309]/15 selection:text-[#92400E]">
            <Navbar />
            <ModeBanner />
            <div className="flex-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/discover" element={<DiscoverPage />} />
                <Route path="/items/:id" element={<ItemDetailPage />} />
                <Route path="/report-lost" element={<ReportFormPage reportType="lost" />} />
                <Route path="/report-found" element={<ReportFormPage reportType="found" />} />
                <Route path="/matches" element={<MatchesDashboardPage />} />
                <Route path="*" element={<LandingPage />} />
              </Routes>
            </div>
            <Footer />
            <AssistantDrawer />
          </div>
        </BrowserRouter>
      </FindoraProvider>
    </ErrorBoundary>
  );
}
