import React, { useEffect, useState } from 'react';
import { productionRequestAPI, productStockAPI, materialStockAPI, shipmentAPI, notificationAPI } from '../utils/api';

const Dashboard = ({ onNavigate }) => {
  const [stats, setStats] = useState({
    pendingRequests: 0,
    inProgressRequests: 0,
    completedToday: 0,
    pendingShipments: 0,
    lowStockProducts: 0,
    lowStockMaterials: 0,
    unreadNotifications: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [requests, products, materials, shipments, notifications] = await Promise.all([
        productionRequestAPI.getAll(),
        productStockAPI.getAll(),
        materialStockAPI.getAll(),
        shipmentAPI.getAll(),
        notificationAPI.getAll(),
      ]);

      const today = new Date().toISOString().split('T')[0];

      setStats({
        pendingRequests: requests.data.filter(r => r.status === 'pending').length,
        inProgressRequests: requests.data.filter(r => r.status === 'in_progress').length,
        completedToday: requests.data.filter(r => {
          const completedDate = r.approval_date ? new Date(r.approval_date).toISOString().split('T')[0] : null;
          return r.status === 'completed' && completedDate === today;
        }).length,
        pendingShipments: shipments.data.filter(s => s.status === 'pending').length,
        lowStockProducts: products.data.filter(p => p.quantity < 50).length,
        lowStockMaterials: materials.data.filter(m => m.quantity < m.minimum_stock).length,
        unreadNotifications: notifications.data.filter(n => !n.read).length,
      });
    } catch (error) {
      console.error('Dashboard verisi yüklenirken hata:', error);
    }
  };

  const StatCard = ({ title, value, icon, color, onClick }) => (
    <div 
      onClick={onClick}
      className={`bg-white rounded-xl shadow-md p-6 cursor-pointer hover:shadow-xl transition-all duration-200 border-l-4 ${color}`}
      data-testid={`stat-card-${title}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-gray-800 mt-2">{value}</p>
        </div>
        <div className="text-4xl">{icon}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6" data-testid="dashboard">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-600 mt-2">Fabrika işlemlerinize genel bakış</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard 
            title="Bekleyen Talepler"
            value={stats.pendingRequests}
            icon="📋"
            color="border-blue-500"
            onClick={() => onNavigate('production-request')}
          />
          <StatCard 
            title="Devam Eden İşler"
            value={stats.inProgressRequests}
            icon="⚙️"
            color="border-yellow-500"
            onClick={() => onNavigate('production')}
          />
          <StatCard 
            title="Bugün Tamamlanan"
            value={stats.completedToday}
            icon="✅"
            color="border-green-500"
            onClick={() => onNavigate('reporting')}
          />
          <StatCard 
            title="Bekleyen Sevkiyat"
            value={stats.pendingShipments}
            icon="🚚"
            color="border-purple-500"
            onClick={() => onNavigate('shipping')}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard 
            title="Düşük Stok Ürünler"
            value={stats.lowStockProducts}
            icon="📦"
            color="border-orange-500"
            onClick={() => onNavigate('product-stock')}
          />
          <StatCard 
            title="Düşük Hammadde"
            value={stats.lowStockMaterials}
            icon="⚠️"
            color="border-red-500"
            onClick={() => onNavigate('material-stock')}
          />
          <StatCard 
            title="Okunmamış Bildirim"
            value={stats.unreadNotifications}
            icon="🔔"
            color="border-indigo-500"
          />
        </div>

        <div className="mt-8 bg-white rounded-xl shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Hızlı İşlemler</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button 
              onClick={() => onNavigate('production-request')}
              className="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg transition"
              data-testid="quick-action-production"
            >
              Üretim Talebi Oluştur
            </button>
            <button 
              onClick={() => onNavigate('shipping')}
              className="bg-purple-500 hover:bg-purple-600 text-white font-semibold py-3 px-4 rounded-lg transition"
              data-testid="quick-action-shipping"
            >
              Sevkiyat Planla
            </button>
            <button 
              onClick={() => onNavigate('leave')}
              className="bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-4 rounded-lg transition"
              data-testid="quick-action-leave"
            >
              İzin Talep Et
            </button>
            <button 
              onClick={() => onNavigate('reporting')}
              className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold py-3 px-4 rounded-lg transition"
              data-testid="quick-action-report"
            >
              Rapor Görüntüle
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;