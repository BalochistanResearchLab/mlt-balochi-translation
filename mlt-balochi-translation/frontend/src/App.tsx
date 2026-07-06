import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './layouts/Layout';
import LandingPage from './components/LandingPage';
import AboutPage from './components/AboutPage';
import ChatPage from './components/ChatPage';
import BalochiChatPage from './components/BalochiChatPage';
import PrivacyPolicy from './components/PrivacyPolicy';
import TermsOfService from './components/TermsOfService';
import Feedback from './components/Feedback';
import OcrPage from './components/OcrPage';
import AsrPage from './components/AsrPage';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/balochi-ai" element={<BalochiChatPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/feedback" element={<Feedback />} />
          <Route path="*" element={<Navigate to="/" replace />} />
          <Route path="/ocr" element={<OcrPage />} />
          <Route path="/asr" element={<AsrPage />} />
        </Routes>
      </Layout>
    </Router>
  
  );
}

export default App;
