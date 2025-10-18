import React, { useState, useEffect } from 'react';
import { shipmentAPI, shipmentVehicleAPI, productStockAPI, getCurrentUser } from '../utils/api';

const ShippingModule = ({ onBack }) => {
  const [vehicles, setVehicles] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [products, setProducts] = useState([]);
  const [showVehicleForm, setShowVehicleForm] = useState(false);
  const [showShipmentForm, setShowShipmentForm] = useState(false);
  const [vehicleForm, setVehicleForm] = useState({
    vehicle_plate: '',
    driver: '',
    driver_contact: ''
  });
  const [shipmentForm, setShipmentForm] = useState({
    vehicle_id: '',
    products: [],
    delivery_company: '',
    delivery_address: '',
    order_owner: '',
    contact: '',
    loading_order: 1
  });
  const [selectedProducts, setSelectedProducts] = useState([]);
  const currentUser = getCurrentUser();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [vehiclesRes, shipmentsRes, productsRes] = await Promise.all([
        shipmentVehicleAPI.getAll(),
        shipmentAPI.getAll(),
        productStockAPI.getAll()
      ]);
      setVehicles(vehiclesRes.data);
      setShipments(shipmentsRes.data.sort((a, b) => b.loading_order - a.loading_order));
      setProducts(productsRes.data);
    } catch (error) {
      console.error('Veri yüklenirken hata:', error);
    }
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    try {
      await shipmentVehicleAPI.create(vehicleForm);
      alert('Araç başarıyla eklendi!');
      setVehicleForm({ vehicle_plate: '', driver: '', driver_contact: '' });
      setShowVehicleForm(false);
      loadData();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Araç eklenemedi'));
    }
  };

  const handleAddProduct = () => {
    const product = products.find(p => p.id === document.getElementById('product-select').value);
    const quantity = parseInt(document.getElementById('product-quantity').value);
    
    if (product && quantity > 0) {
      setSelectedProducts([...selectedProducts, {
        product_code: product.product_code,
        product_name: product.brand,
        quantity: quantity
      }]);
      document.getElementById('product-select').value = '';
      document.getElementById('product-quantity').value = '';
    }
  };

  const handleCreateShipment = async (e) => {
    e.preventDefault();
    
    if (selectedProducts.length === 0) {
      alert('Lütfen en az bir ürün ekleyin!');
      return;
    }

    // Uyarı mesajı göster - sevkiyat sırasına göre yükleme
    const confirmed = window.confirm(
      `⚠️ DİKKAT!\n\nSevkiyat sıralamasına göre yükleme yapılacaktır.\n\nYükleme Sırası: ${shipmentForm.loading_order}\n\nDevam etmek istiyor musunuz?`
    );

    if (!confirmed) return;

    try {
      await shipmentAPI.create({
        ...shipmentForm,
        products: selectedProducts
      });
      alert('Sevkiyat başarıyla oluşturuldu!');
      setShipmentForm({
        vehicle_id: '',
        products: [],
        delivery_company: '',
        delivery_address: '',
        order_owner: '',
        contact: '',
        loading_order: shipments.length + 1
      });
      setSelectedProducts([]);
      setShowShipmentForm(false);
      loadData();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Sevkiyat oluşturulamadı'));
    }
  };

  const handleUpdateShipmentStatus = async (shipmentId, newStatus) => {
    try {
      await shipmentAPI.update(shipmentId, { status: newStatus });
      alert('Sevkiyat durumu güncellendi!');
      loadData();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Durum güncellenemedi'));
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      loading: 'bg-blue-100 text-blue-800',
      loaded: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800'
    };
    const labels = {
      pending: 'Beklemede',
      loading: 'Yükleniyor',
      loaded: 'Yüklendi',
      delivered: 'Teslim Edildi'
    };
    return <span className={`px-3 py-1 rounded-full text-sm font-semibold ${badges[status]}`}>{labels[status]}</span>;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6" data-testid="shipping-module">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Sevkiyat Planlama</h1>
          <button
            onClick={onBack}
            className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg transition"
            data-testid="back-button"
          >
            ← Geri
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setShowVehicleForm(!showVehicleForm)}
            className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold transition"
            data-testid="add-vehicle-button"
          >
            🚛 Araç Ekle
          </button>
          <button
            onClick={() => {
              setShipmentForm({
                ...shipmentForm,
                loading_order: shipments.length + 1
              });
              setShowShipmentForm(!showShipmentForm);
            }}
            className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg font-semibold transition"
            data-testid="create-shipment-button"
          >
            📦 Sevkiyat Oluştur
          </button>
        </div>

        {/* Vehicle Form */}
        {showVehicleForm && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-bold mb-4">Yeni Araç Ekle</h2>
            <form onSubmit={handleAddVehicle} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                placeholder="Araç Plakası *"
                value={vehicleForm.vehicle_plate}
                onChange={(e) => setVehicleForm({...vehicleForm, vehicle_plate: e.target.value})}
                className="px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="text"
                placeholder="Şoför Adı *"
                value={vehicleForm.driver}
                onChange={(e) => setVehicleForm({...vehicleForm, driver: e.target.value})}
                className="px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="text"
                placeholder="İletişim *"
                value={vehicleForm.driver_contact}
                onChange={(e) => setVehicleForm({...vehicleForm, driver_contact: e.target.value})}
                className="px-4 py-2 border rounded-lg"
                required
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition"
              >
                Kaydet
              </button>
            </form>
          </div>
        )}

        {/* Shipment Form */}
        {showShipmentForm && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-bold mb-4">Yeni Sevkiyat Oluştur</h2>
            <form onSubmit={handleCreateShipment} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Araç Seç *</label>
                  <select
                    value={shipmentForm.vehicle_id}
                    onChange={(e) => setShipmentForm({...shipmentForm, vehicle_id: e.target.value})}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  >
                    <option value="">Araç Seçin</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.vehicle_plate} - {v.driver}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Yükleme Sırası *</label>
                  <input
                    type="number"
                    value={shipmentForm.loading_order}
                    onChange={(e) => setShipmentForm({...shipmentForm, loading_order: parseInt(e.target.value)})}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                    min="1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Teslim Firma *</label>
                  <input
                    type="text"
                    value={shipmentForm.delivery_company}
                    onChange={(e) => setShipmentForm({...shipmentForm, delivery_company: e.target.value})}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Teslim Adresi *</label>
                  <input
                    type="text"
                    value={shipmentForm.delivery_address}
                    onChange={(e) => setShipmentForm({...shipmentForm, delivery_address: e.target.value})}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Sipariş Sahibi *</label>
                  <input
                    type="text"
                    value={shipmentForm.order_owner}
                    onChange={(e) => setShipmentForm({...shipmentForm, order_owner: e.target.value})}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">İletişim *</label>
                  <input
                    type="text"
                    value={shipmentForm.contact}
                    onChange={(e) => setShipmentForm({...shipmentForm, contact: e.target.value})}
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                </div>
              </div>

              {/* Product Selection */}
              <div className="border-t pt-4">
                <h3 className="font-bold mb-2">Ürün Ekle</h3>
                <div className="flex gap-2 mb-4">
                  <select
                    id="product-select"
                    className="flex-1 px-4 py-2 border rounded-lg"
                  >
                    <option value="">Ürün Seçin</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.product_code} - {p.brand} (Stok: {p.quantity})
                      </option>
                    ))}
                  </select>
                  <input
                    id="product-quantity"
                    type="number"
                    placeholder="Adet"
                    className="w-32 px-4 py-2 border rounded-lg"
                    min="1"
                  />
                  <button
                    type="button"
                    onClick={handleAddProduct}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition"
                  >
                    Ekle
                  </button>
                </div>

                {/* Selected Products */}
                {selectedProducts.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-semibold">Seçilen Ürünler:</h4>
                    {selectedProducts.map((p, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-gray-50 p-2 rounded">
                        <span>{p.product_code} - {p.product_name} x {p.quantity}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedProducts(selectedProducts.filter((_, i) => i !== idx))}
                          className="text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition"
              >
                Sevkiyat Oluştur
              </button>
            </form>
          </div>
        )}

        {/* Vehicles List */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Sevkiyat Araçları</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="vehicles-list">
            {vehicles.map(vehicle => (
              <div key={vehicle.id} className="border rounded-lg p-4 hover:shadow-md transition">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">🚛</span>
                  <div>
                    <h3 className="font-bold">{vehicle.vehicle_plate}</h3>
                    <p className="text-sm text-gray-600">Şoför: {vehicle.driver}</p>
                    <p className="text-sm text-gray-600">Tel: {vehicle.driver_contact}</p>
                  </div>
                </div>
              </div>
            ))}
            {vehicles.length === 0 && (
              <p className="text-gray-500 col-span-3 text-center py-4">Henüz araç eklenmemiş</p>
            )}
          </div>
        </div>

        {/* Shipments List */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-4">Sevkiyatlar</h2>
          <div className="space-y-4" data-testid="shipments-list">
            {shipments.map(shipment => (
              <div key={shipment.id} className="border rounded-lg p-4 hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-lg">{shipment.shipment_number}</h3>
                    <p className="text-gray-600">🚛 {shipment.vehicle_plate}</p>
                    <p className="text-sm text-gray-500">Sıra: #{shipment.loading_order}</p>
                  </div>
                  <div className="flex gap-2">
                    {getStatusBadge(shipment.status)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                  <p><strong>Firma:</strong> {shipment.delivery_company}</p>
                  <p><strong>Adres:</strong> {shipment.delivery_address}</p>
                  <p><strong>Sipariş Sahibi:</strong> {shipment.order_owner}</p>
                  <p><strong>İletişim:</strong> {shipment.contact}</p>
                </div>

                <div className="border-t pt-2 mb-3">
                  <p className="font-semibold text-sm mb-1">Ürünler:</p>
                  {shipment.products.map((p, idx) => (
                    <p key={idx} className="text-sm text-gray-600">
                      • {p.product_code} - {p.product_name} x {p.quantity}
                    </p>
                  ))}
                </div>

                {shipment.status !== 'delivered' && (
                  <div className="flex gap-2">
                    {shipment.status === 'pending' && (
                      <button
                        onClick={() => handleUpdateShipmentStatus(shipment.id, 'loading')}
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-lg transition text-sm"
                      >
                        Yüklemeye Başla
                      </button>
                    )}
                    {shipment.status === 'loading' && (
                      <button
                        onClick={() => handleUpdateShipmentStatus(shipment.id, 'loaded')}
                        className="flex-1 bg-purple-500 hover:bg-purple-600 text-white py-2 rounded-lg transition text-sm"
                      >
                        Yükleme Tamamlandı
                      </button>
                    )}
                    {shipment.status === 'loaded' && (
                      <button
                        onClick={() => handleUpdateShipmentStatus(shipment.id, 'delivered')}
                        className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg transition text-sm"
                      >
                        Teslim Edildi
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            {shipments.length === 0 && (
              <p className="text-gray-500 text-center py-4">Henüz sevkiyat yok</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShippingModule;
