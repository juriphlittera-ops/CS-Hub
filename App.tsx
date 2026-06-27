import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider, useApp } from "@/context/AppContext";
import { Layout } from "@/components/Layout";
import { LoginPage } from "@/pages/LoginPage";
import { MySchedulePage } from "@/pages/MySchedulePage";
import { TeamSchedulePage } from "@/pages/TeamSchedulePage";
import { IncomePage } from "@/pages/IncomePage";
import { InventoryPage } from "@/pages/InventoryPage";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { ChatPage } from "@/pages/ChatPage";
import { AccessControlPage } from "@/pages/AccessControlPage";
import { CommunicationsPage } from "@/pages/CommunicationsPage";

function AppRoutes() {
  const { state } = useApp();
  const isLoggedIn = !!state.currentUser;
  const isManager = state.currentUser?.role === "manager" || state.currentUser?.role === "owner";

  if (!isLoggedIn) return <LoginPage />;

  return (
    <Layout>
      <Routes>
        <Route path="/my-schedule" element={<MySchedulePage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/communications" element={<CommunicationsPage />} />
        {isManager && <Route path="/team-schedule" element={<TeamSchedulePage />} />}
        {isManager && <Route path="/income" element={<IncomePage />} />}
        {isManager && <Route path="/access" element={<AccessControlPage />} />}
        <Route path="*" element={<Navigate to="/my-schedule" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
