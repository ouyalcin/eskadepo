import React, { useState, useEffect } from 'react';
import { vehicleMaintenanceAPI, leaveRequestAPI, reportAPI, getCurrentUser } from '../utils/api';

// Vehicle Maintenance Component
export const VehicleMaintenanceModule = ({ onBack }) => {
  const [records, setRecords] = useState([]);
  const [formData, setFormData] = useState({
    vehicle_plate: '',
    driver: '',
    driver_contact: '',
    kasko_renewal_date: '',
    insurance_renewal_date: '',
    inspection_renewal_date: '',
    notes: ''
  });

  useEffect(() => {
    loadRecords();
  }, []);

  const loadRecords = async () => {
    try {
      const response = await vehicleMaintenanceAPI.getAll();
      setRecords(response.data);
    } catch (error) {
      console.error('Hata:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await vehicleMaintenanceAPI.create(formData);
      alert('Kayıt oluşturuldu!');
      setFormData({
        vehicle_plate: '',
        driver: '',
        driver_contact: '',
        kasko_renewal_date: '',
        insurance_renewal_date: '',
        inspection_renewal_date: '',
        notes: ''
      });
      loadRecords();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Kayıt oluşturulamadı'));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Araç Bakım ve Sigorta</h1>
          <button onClick={onBack} className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg">
            ← Geri
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Yeni Kayıt</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" placeholder="Araç Plakası *" value={formData.vehicle_plate}
              onChange={(e) => setFormData({...formData, vehicle_plate: e.target.value})}
              className="px-4 py-2 border rounded-lg" required />
            <input type="text" placeholder="Şoför *" value={formData.driver}
              onChange={(e) => setFormData({...formData, driver: e.target.value})}
              className="px-4 py-2 border rounded-lg" required />
            <input type="text" placeholder="İletişim *" value={formData.driver_contact}
              onChange={(e) => setFormData({...formData, driver_contact: e.target.value})}
              className="px-4 py-2 border rounded-lg" required />
            <input type="date" placeholder="Kasko Yenileme *" value={formData.kasko_renewal_date}
              onChange={(e) => setFormData({...formData, kasko_renewal_date: e.target.value})}
              className="px-4 py-2 border rounded-lg" required />
            <input type="date" placeholder="Sigorta Yenileme *" value={formData.insurance_renewal_date}
              onChange={(e) => setFormData({...formData, insurance_renewal_date: e.target.value})}
              className="px-4 py-2 border rounded-lg" required />
            <input type="date" placeholder="Muayene Yenileme *" value={formData.inspection_renewal_date}
              onChange={(e) => setFormData({...formData, inspection_renewal_date: e.target.value})}
              className="px-4 py-2 border rounded-lg" required />
            <textarea placeholder="Notlar" value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              className="px-4 py-2 border rounded-lg md:col-span-2" rows="2" />
            <button type="submit" className="md:col-span-2 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg">
              Kaydet
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-4">Araç Kayıtları</h2>
          <div className="space-y-4">
            {records.map(record => (
              <div key={record.id} className="border rounded-lg p-4">
                <h3 className="font-bold text-lg">🚗 {record.vehicle_plate}</h3>
                <p className="text-gray-600">Şoför: {record.driver} - {record.driver_contact}</p>
                <div className="grid grid-cols-3 gap-2 text-sm mt-2">
                  <p><strong>Kasko:</strong> {record.kasko_renewal_date}</p>
                  <p><strong>Sigorta:</strong> {record.insurance_renewal_date}</p>
                  <p><strong>Muayene:</strong> {record.inspection_renewal_date}</p>
                </div>
                {record.notes && <p className="text-sm text-gray-600 mt-2">Not: {record.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Leave Request Component
export const LeaveModule = ({ onBack }) => {
  const [requests, setRequests] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    leave_type: '',
    start_date: '',
    end_date: '',
    days_count: 0,
    notes: ''
  });
  const currentUser = getCurrentUser();
  const isAdmin = currentUser?.username === 'Oğuzhan Yalçın' || currentUser?.role === 'admin';

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const response = await leaveRequestAPI.getAll();
      setRequests(response.data);
    } catch (error) {
      console.error('Hata:', error);
    }
  };

  const calculateDays = (start, end) => {
    if (!start || !end) return 0;
    const diffTime = Math.abs(new Date(end) - new Date(start));
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const days = calculateDays(formData.start_date, formData.end_date);
      await leaveRequestAPI.create({...formData, days_count: days});
      alert('İzin talebi oluşturuldu!');
      setFormData({leave_type: '', start_date: '', end_date: '', days_count: 0, notes: ''});
      setShowForm(false);
      loadRequests();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Talep oluşturulamadı'));
    }
  };

  const handleApprove = async (id) => {
    try {
      await leaveRequestAPI.update(id, {status: 'approved'});
      alert('İzin onaylandı!');
      loadRequests();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Onay başarısız'));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">İzin Yönetimi</h1>
          <button onClick={onBack} className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg">
            ← Geri
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold">Hoşgeldiniz, {currentUser?.username}</h2>
              <p className="text-gray-600">Kalan İzin Günü: <strong>{currentUser?.remaining_leave_days} iş günü</strong></p>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg"
            >
              İzin Talep Et
            </button>
          </div>
        </div>

        {showForm && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-bold mb-4">İzin Talep Formu</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <select value={formData.leave_type}
                onChange={(e) => setFormData({...formData, leave_type: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg" required>
                <option value="">İzin Türü Seç</option>
                <option value="Yıllık İzin">Yıllık İzin</option>
                <option value="Cenaze İzni">Cenaze İzni</option>
                <option value="Evlilik İzni">Evlilik İzni</option>
                <option value="Rapor">Rapor</option>
                <option value="Ücretsiz İzin">Ücretsiz İzin</option>
              </select>
              <div className="grid grid-cols-2 gap-4">
                <input type="date" value={formData.start_date}
                  onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                  className="px-4 py-2 border rounded-lg" required />
                <input type="date" value={formData.end_date}
                  onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                  className="px-4 py-2 border rounded-lg" required />
              </div>
              <p>Kullanılacak Gün: {calculateDays(formData.start_date, formData.end_date)}</p>
              <textarea placeholder="Notlar" value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                className="w-full px-4 py-2 border rounded-lg" rows="3" />
              <button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg">
                Talep Gönder
              </button>
            </form>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-4">İzin Talepleri</h2>
          <div className="space-y-4">
            {requests.filter(r => isAdmin || r.user === currentUser?.username).map(req => (
              <div key={req.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold">{req.leave_type}</h3>
                    <p className="text-gray-600">{req.user} - {req.days_count} gün</p>
                    <p className="text-sm text-gray-500">{req.start_date} / {req.end_date}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm $${
                    req.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    req.status === 'approved' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {req.status === 'pending' ? 'Beklemede' : req.status === 'approved' ? 'Onaylandı' : 'Reddedildi'}
                  </span>
                </div>
                {isAdmin && req.status === 'pending' && (
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => handleApprove(req.id)}
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded">
                      Onayla
                    </button>
                    <button onClick={() => leaveRequestAPI.update(req.id, {status: 'rejected'}).then(loadRequests)}
                      className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded">
                      Reddet
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Reporting Module
export const ReportingModule = ({ onBack }) => {
  const [productCode, setProductCode] = useState('');
  const [reportData, setReportData] = useState(null);

  const handleSearch = async () => {
    if (!productCode) {
      alert('Lütfen ürün kodu girin');
      return;
    }
    try {
      const response = await reportAPI.getProductDetails(productCode);
      setReportData(response.data);
    } catch (error) {
      alert('Ürün bulunamadı');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Raporlama</h1>
          <button onClick={onBack} className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg">
            ← Geri
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Ürün Detay Raporu</h2>
          <div className="flex gap-4">
            <input
              type="text"
              placeholder="Ürün Kodu Girin"
              value={productCode}
              onChange={(e) => setProductCode(e.target.value)}
              className="flex-1 px-4 py-2 border rounded-lg"
            />
            <button
              onClick={handleSearch}
              className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-2 rounded-lg"
            >
              Ara
            </button>
          </div>
        </div>

        {reportData && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">Ürün: {reportData.product?.product_code}</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Mevcut Stok</p>
                <p className="text-2xl font-bold">{reportData.product?.quantity}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Toplam Üretim</p>
                <p className="text-2xl font-bold">{reportData.total_produced}</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Toplam Sevkiyat</p>
                <p className="text-2xl font-bold">{reportData.total_shipped}</p>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Toplam Değer</p>
                <p className="text-2xl font-bold">₺{reportData.product?.total_value.toFixed(2)}</p>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-bold mb-2">Üretim Geçmişi</h3>
              <div className="space-y-2">
                {reportData.production?.slice(0, 5).map((p, idx) => (
                  <div key={idx} className="bg-gray-50 p-3 rounded">
                    <p className="font-semibold">{p.request_number} - {p.status}</p>
                    <p className="text-sm text-gray-600">
                      Miktar: {p.quantity} | Müşteri: {p.customer_name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
