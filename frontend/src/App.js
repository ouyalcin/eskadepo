import React, { useState, useEffect } from 'react';
import './App.css';
import { getCurrentUser, setAuthToken, setCurrentUser } from './utils/api';

// Components
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import MainMenu from './components/MainMenu';
import ProductionRequestModule from './components/ProductionRequestModule';
import ShippingModule from './components/ShippingModule';
import StockModule from './components/StockModule';
import { VehicleMaintenanceModule, LeaveModule, ReportingModule } from './components/OtherModules';

function App() {
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('menu');

  useEffect(() => {
    // Check if user is already logged in
    const savedUser = getCurrentUser();
    if (savedUser) {
      setUser(savedUser);
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setUser(null);
    setCurrentView('menu');
  };

  const handleNavigate = (view) => {
    setCurrentView(view);
  };

  const handleBack = () => {
    setCurrentView('menu');
  };

  // If not logged in, show login page
  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  // Render based on current view
  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} />;
      
      case 'menu':
        return <MainMenu onNavigate={handleNavigate} onLogout={handleLogout} />;
      
      case 'production-request':
        return <ProductionRequestModule onBack={handleBack} />;
      
      case 'production':
        return (
          <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">Üretim Takip</h1>
                <button onClick={handleBack} className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg">
                  ← Geri
                </button>
              </div>
              <div className="bg-white rounded-xl shadow-md p-8 text-center">
                <p className="text-gray-600 text-lg">Üretim takip modülü geliştirme aşamasındadır.</p>
              </div>
            </div>
          </div>
        );
      
      case 'shipping':
        return <ShippingModule onBack={handleBack} />;
      
      case 'product-stock':
        return <StockModule type="product" onBack={handleBack} />;
      
      case 'material-stock':
        return <StockModule type="material" onBack={handleBack} />;
      
      case 'vehicle-maintenance':
        return <VehicleMaintenanceModule onBack={handleBack} />;
      
      case 'leave':
        return <LeaveModule onBack={handleBack} />;
      
      case 'reporting':
        return <ReportingModule onBack={handleBack} />;
      
      default:
        return <MainMenu onNavigate={handleNavigate} onLogout={handleLogout} />;
    }
  };

  return (
    <div className="App">
      {renderView()}
    </div>
  );
}

export default App;
