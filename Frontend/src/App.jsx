import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Login from './pages/login';
import Signup from './pages/signup';
import DashboardScreen from './pages/dashboard';
import ContactsPage from './pages/contacts';
import ProfilePage from './pages/profile';
import TagsPage from './pages/tags';
import ActivitiesPage from './pages/activities';
import MainLayout from './components/layouts/MainLayout';
import Toaster from './components/Toaster';

const queryClient = new QueryClient();

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <MainLayout>{children}</MainLayout>;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Toaster />
        <Routes>
          <Route path="/" element={
            localStorage.getItem('token') ? 
              <Navigate to="/dashboard" replace /> : 
              <Navigate to="/login" replace />
          } />
          <Route path="/login" element={
            localStorage.getItem('token') ? 
              <Navigate to="/dashboard" replace /> : 
              <Login />
          } />
          <Route path="/signup" element={
            localStorage.getItem('token') ? 
              <Navigate to="/dashboard" replace /> : 
              <Signup />
          } />
          
          {/* Protected Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardScreen />
            </ProtectedRoute>
          } />
          <Route path="/contacts" element={
            <ProtectedRoute>
              <ContactsPage />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute>
              <div className="p-8">
                <h1 className="text-2xl font-bold mb-4">Settings</h1>
                <p className="text-gray-600">Settings page coming soon...</p>
              </div>
            </ProtectedRoute>
          } />
          
          {/* Activities and Tags routes */}
          <Route path="/activities" element={
            <ProtectedRoute>
              <ActivitiesPage />
            </ProtectedRoute>
          } />
          <Route path="/tags" element={
            <ProtectedRoute>
              <TagsPage />
            </ProtectedRoute>
          } />
          <Route path="/ai-assistant" element={
            <ProtectedRoute>
              <div className="p-8">
                <h1 className="text-2xl font-bold mb-4">AI Assistant</h1>
                <p className="text-gray-600">AI Assistant coming soon...</p>
              </div>
            </ProtectedRoute>
          } />
          
          {/* Catch-all route for undefined paths */}
          <Route path="*" element={
            localStorage.getItem('token') ? 
              <Navigate to="/dashboard" replace /> : 
              <Navigate to="/login" replace />
          } />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App