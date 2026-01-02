import "@/App.css";
import "@/index.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Layout } from "./components/Layout";

// Pages
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Dashboard } from "./pages/Dashboard";
import { Customers } from "./pages/Customers";
import { CustomerForm } from "./pages/CustomerForm";
import { CustomerDetail } from "./pages/CustomerDetail";
import { ServiceCatalog } from "./pages/ServiceCatalog";
import { CompanySettings } from "./pages/CompanySettings";
import { Alerts } from "./pages/Alerts";
import { Template } from "./pages/Template";
import { Deadlines } from "./pages/Deadlines";

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="spinner" />
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return <Layout>{children}</Layout>;
};

// Public Route Component (redirect if logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="spinner" />
      </div>
    );
  }
  
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={
        <PublicRoute>
          <Login />
        </PublicRoute>
      } />
      <Route path="/register" element={
        <PublicRoute>
          <Register />
        </PublicRoute>
      } />
      
      {/* Protected Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      } />
      
      <Route path="/clienti" element={
        <ProtectedRoute>
          <Customers />
        </ProtectedRoute>
      } />
      <Route path="/clienti/nuovo" element={
        <ProtectedRoute>
          <CustomerForm />
        </ProtectedRoute>
      } />
      <Route path="/clienti/:id" element={
        <ProtectedRoute>
          <CustomerDetail />
        </ProtectedRoute>
      } />
      <Route path="/clienti/:id/modifica" element={
        <ProtectedRoute>
          <CustomerForm />
        </ProtectedRoute>
      } />
      
      <Route path="/servizi" element={
        <ProtectedRoute>
          <ServiceCatalog />
        </ProtectedRoute>
      } />
      
      <Route path="/scadenze" element={
        <ProtectedRoute>
          <Deadlines />
        </ProtectedRoute>
      } />
      
      <Route path="/alerts" element={
        <ProtectedRoute>
          <Alerts />
        </ProtectedRoute>
      } />
      
      <Route path="/template" element={
        <ProtectedRoute>
          <Template />
        </ProtectedRoute>
      } />
      
      <Route path="/impostazioni" element={
        <ProtectedRoute>
          <CompanySettings />
        </ProtectedRoute>
      } />
      
      {/* Redirects */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster 
          position="top-right" 
          toastOptions={{
            style: {
              background: 'hsl(240 6% 10%)',
              border: '1px solid hsl(240 4% 16%)',
              color: 'hsl(0 0% 98%)',
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
