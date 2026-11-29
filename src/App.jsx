import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext.jsx';
import { Layout } from './components/Layout.jsx';
import { RoadmapHome } from './pages/RoadmapHome.jsx';
import { LessonPage } from './pages/LessonPage.jsx';
import { GatePage } from './pages/GatePage.jsx';

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<RoadmapHome />} />
            <Route path="/lesson/:id" element={<LessonPage />} />
            <Route path="/gate/:id" element={<GatePage kind="gate" />} />
            <Route path="/capstone/:id" element={<GatePage kind="capstone" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </HashRouter>
    </AppProvider>
  );
}
