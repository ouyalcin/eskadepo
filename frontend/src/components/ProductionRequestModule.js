import React, { useState, useEffect } from 'react';
import { productionRequestAPI, getCurrentUser } from '../utils/api';

const ProductionRequestModule = ({ onBack }) => {
  const [requests, setRequests] = useState([]);
  const [formData, setFormData] = useState({
    product_name: '',
    quantity: '',
    material: '',
    deadline: '',
    customer_name: '',
    priority: 'normal',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const currentUser = getCurrentUser();
  const isAdmin = currentUser?.username === 'Oğuzhan Yalçın' || currentUser?.role === 'admin';

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const response = await productionRequestAPI.getAll();
      setRequests(response.data);
    } catch (error) {
      console.error('Talepler yüklenirken hata:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await productionRequestAPI.create(formData);
      alert('Üretim talebi başarıyla oluşturuldu!');
      
      // Reset form
      setFormData({
        product_name: '',
        quantity: '',
        material: '',
        deadline: '',
        customer_name: '',
        priority: 'normal',
        notes: ''
      });
      
      loadRequests();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Talep oluşturulamadı'));
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId) => {
    try {
      await productionRequestAPI.update(requestId, { 
        status: 'approved',
        approved_by: currentUser.username,
        approval_date: new Date().toISOString()
      });
      alert('Talep onaylandı!');
      loadRequests();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Onay başarısız'));
    }
  };

  const handleReject = async (requestId) => {
    try {
      await productionRequestAPI.update(requestId, { 
        status: 'rejected',
        approved_by: currentUser.username
      });
      alert('Talep reddedildi!');
      loadRequests();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Ret başarısız'));
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      in_progress: 'bg-blue-100 text-blue-800',
      completed: 'bg-purple-100 text-purple-800',
      on_hold: 'bg-gray-100 text-gray-800'
    };
    const labels = {
      pending: 'Beklemede',
      approved: 'Onaylandı',
      rejected: 'Reddedildi',
      in_progress: 'Devam Ediyor',
      completed: 'Tamamlandı',
      on_hold: 'Bekletildi'
    };
    return <span className={`px-3 py-1 rounded-full text-sm font-semibold ${badges[status]}`}>{labels[status]}</span>;
  };

  const getPriorityBadge = (priority) => {
    const badges = {
      normal: 'bg-blue-100 text-blue-800',
      urgent: 'bg-orange-100 text-orange-800',
      critical: 'bg-red-100 text-red-800'
    };
    const labels = {
      normal: 'Normal',
      urgent: 'Acil',
      critical: 'Çok Acil'
    };
    return <span className={`px-3 py-1 rounded-full text-sm font-semibold ${badges[priority]}`}>{labels[priority]}</span>;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6" data-testid="production-request-module">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Üretim Talep Modülü</h1>
          <button
            onClick={onBack}
            className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg transition"
            data-testid="back-button"
          >
            ← Geri
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form */}
          <div className="lg:col-span-1 bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Yeni Talep Oluştur</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Adı *</label>
                <input
                  type="text"
                  value={formData.product_name}
                  onChange={(e) => setFormData({...formData, product_name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  data-testid="product-name-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Adet *</label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  data-testid="quantity-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hammadde/Kalite</label>
                <input
                  type="text"
                  value={formData.material}
                  onChange={(e) => setFormData({...formData, material: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  data-testid="material-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Termin Tarihi *</label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({...formData, deadline: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  data-testid="deadline-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Müşteri Adı *</label>
                <input
                  type="text"
                  value={formData.customer_name}
                  onChange={(e) => setFormData({...formData, customer_name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  data-testid="customer-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Öncelik *</label>
                <div className="flex gap-2">
                  {['normal', 'urgent', 'critical'].map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setFormData({...formData, priority: p})}
                      className={`flex-1 py-2 rounded-lg font-semibold transition ${
                        formData.priority === p
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                      data-testid={`priority-${p}`}
                    >
                      {p === 'normal' ? 'Normal' : p === 'urgent' ? 'Acil' : 'Çok Acil'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notlar</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows="3"
                  data-testid="notes-input"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50"
                data-testid="submit-button"
              >
                {loading ? 'Gönderiliyor...' : 'Talep Gönder'}
              </button>
            </form>
          </div>

          {/* Request Lists */}
          <div className="lg:col-span-2 space-y-6">
            {isAdmin && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Onay Bekleyen Talepler</h2>
                <div className="space-y-4" data-testid="pending-requests">
                  {requests.filter(r => r.status === 'pending').map(request => (
                    <div key={request.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-bold text-lg">{request.request_number}</h3>
                          <p className="text-gray-600">{request.product_name} - {request.quantity} adet</p>
                        </div>
                        <div className="flex gap-2">
                          {getPriorityBadge(request.priority)}
                          {getStatusBadge(request.status)}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 mb-3">
                        <p><strong>Müşteri:</strong> {request.customer_name}</p>
                        <p><strong>Termin:</strong> {request.deadline}</p>
                        <p><strong>Talep Eden:</strong> {request.requested_by}</p>
                        <p><strong>Tarih:</strong> {new Date(request.date).toLocaleDateString('tr-TR')}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(request.id)}
                          className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg transition"
                          data-testid={`approve-${request.id}`}
                        >
                          ✅ Onayla
                        </button>
                        <button
                          onClick={() => handleReject(request.id)}
                          className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg transition"
                          data-testid={`reject-${request.id}`}
                        >
                          ❌ Reddet
                        </button>
                      </div>
                    </div>
                  ))}
                  {requests.filter(r => r.status === 'pending').length === 0 && (
                    <p className="text-gray-500 text-center py-4">Bekleyen talep yok</p>
                  )}
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Tüm Talepler</h2>
              <div className="space-y-4" data-testid="all-requests">
                {requests.map(request => (
                  <div key={request.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold text-lg">{request.request_number}</h3>
                        <p className="text-gray-600">{request.product_name} - {request.quantity} adet</p>
                      </div>
                      <div className="flex gap-2">
                        {getPriorityBadge(request.priority)}
                        {getStatusBadge(request.status)}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                      <p><strong>Müşteri:</strong> {request.customer_name}</p>
                      <p><strong>Termin:</strong> {request.deadline}</p>
                      <p><strong>Talep Eden:</strong> {request.requested_by}</p>
                      <p><strong>Tarih:</strong> {new Date(request.date).toLocaleDateString('tr-TR')}</p>
                      {request.approved_by && (
                        <p><strong>Onaylayan:</strong> {request.approved_by}</p>
                      )}
                      {request.notes && (
                        <p className="col-span-2"><strong>Not:</strong> {request.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
                {requests.length === 0 && (
                  <p className="text-gray-500 text-center py-4">Henüz talep yok</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductionRequestModule;