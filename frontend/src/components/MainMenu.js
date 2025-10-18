import React from 'react';
import { getCurrentUser } from '../utils/api';

const MainMenu = ({ onNavigate, onLogout }) => {
  const currentUser = getCurrentUser();

  const MenuCard = ({ icon, title, onClick, testId }) => (
    <div
      onClick={onClick}
      className="bg-white rounded-xl shadow-lg p-8 cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-200 border-t-4 border-blue-500"
      data-testid={testId}
    >
      <div className="text-6xl mb-4 text-center">{icon}</div>
      <div className="text-xl font-bold text-gray-800 text-center">{title}</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6" data-testid="main-menu">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800">Hoş Geldiniz, {currentUser?.username}</h1>
            <p className="text-gray-600 mt-2">Modül seçimi yapın</p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => onNavigate('dashboard')}
              className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold transition"
              data-testid="dashboard-button"
            >
              📊 Dashboard
            </button>
            <button
              onClick={onLogout}
              className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-lg font-semibold transition"
              data-testid="logout-button"
            >
              🚪 Çıkış Yap
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MenuCard
            icon="📋"
            title="Üretim Talep"
            onClick={() => onNavigate('production-request')}
            testId="menu-production-request"
          />
          <MenuCard
            icon="🏭"
            title="Üretim Takip"
            onClick={() => onNavigate('production')}
            testId="menu-production"
          />
          <MenuCard
            icon="🚚"
            title="Sevkiyat Planlama"
            onClick={() => onNavigate('shipping')}
            testId="menu-shipping"
          />
          <MenuCard
            icon="📦"
            title="Ürün Stok"
            onClick={() => onNavigate('product-stock')}
            testId="menu-product-stock"
          />
          <MenuCard
            icon="🧱"
            title="Hammadde Stok"
            onClick={() => onNavigate('material-stock')}
            testId="menu-material-stock"
          />
          <MenuCard
            icon="📊"
            title="Raporlama"
            onClick={() => onNavigate('reporting')}
            testId="menu-reporting"
          />
          <MenuCard
            icon="🚗"
            title="Araç Bakım/Sigorta"
            onClick={() => onNavigate('vehicle-maintenance')}
            testId="menu-vehicle"
          />
          <MenuCard
            icon="🏖️"
            title="İzin"
            onClick={() => onNavigate('leave')}
            testId="menu-leave"
          />
        </div>
      </div>
    </div>
  );
};

export default MainMenu;