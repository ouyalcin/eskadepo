import React, { useState, useEffect } from 'react';
import { productStockAPI, materialStockAPI, stockMovementAPI, getCurrentUser } from '../utils/api';

const StockModule = ({ type, onBack }) => {
  const [stocks, setStocks] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showMovementForm, setShowMovementForm] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [formData, setFormData] = useState({
    [type === 'product' ? 'product_code' : 'material_code']: '',
    brand: '',
    quantity: '',
    color: '',
    unit_value: '',
    minimum_stock: 100
  });
  const [movementData, setMovementData] = useState({
    movement_type: 'giris',
    company: '',
    quantity: '',
    color: ''
  });
  const [searchTerm, setSearchTerm] = useState('');

  const API = type === 'product' ? productStockAPI : materialStockAPI;
  const codeField = type === 'product' ? 'product_code' : 'material_code';

  useEffect(() => {
    loadStocks();
  }, []);

  const loadStocks = async () => {
    try {
      const response = await API.getAll();
      setStocks(response.data);
    } catch (error) {
      console.error('Stok yüklenirken hata:', error);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await API.create(formData);
      alert('Başarıyla eklendi!');
      setFormData({
        [codeField]: '',
        brand: '',
        quantity: '',
        color: '',
        unit_value: '',
        minimum_stock: 100
      });
      setShowAddForm(false);
      loadStocks();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Eklenemedi'));
    }
  };

  const handleMovement = async (e) => {
    e.preventDefault();
    try {
      await stockMovementAPI.create({
        stock_type: type,
        stock_id: selectedStock.id,
        ...movementData
      });
      alert('Stok hareketi kaydedildi!');
      setMovementData({
        movement_type: 'giris',
        company: '',
        quantity: '',
        color: ''
      });
      setShowMovementForm(false);
      setSelectedStock(null);
      loadStocks();
    } catch (error) {
      alert('Hata: ' + (error.response?.data?.detail || 'Hareket kaydedilemedi'));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Silmek istediğinizden emin misiniz?')) {
      try {
        await API.delete(id);
        alert('Başarıyla silindi!');
        loadStocks();
      } catch (error) {
        alert('Hata: ' + (error.response?.data?.detail || 'Silinemedi'));
      }
    }
  };

  const filteredStocks = stocks.filter(s =>
    s[codeField].toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.brand.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6" data-testid={`${type}-stock-module`}>
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">
            {type === 'product' ? 'Ürün' : 'Hammadde'} Stok Yönetimi
          </h1>
          <button
            onClick={onBack}
            className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg transition"
          >
            ← Geri
          </button>
        </div>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg font-semibold transition"
          >
            ➕ {type === 'product' ? 'Ürün' : 'Hammadde'} Ekle
          </button>
          <input
            type="text"
            placeholder="Ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border rounded-lg"
          />
        </div>

        {showAddForm && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-bold mb-4">Yeni Ekle</h2>
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder={`${type === 'product' ? 'Ürün' : 'Hammadde'} Kodu *`}
                value={formData[codeField]}
                onChange={(e) => setFormData({...formData, [codeField]: e.target.value})}
                className="px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="text"
                placeholder="Marka *"
                value={formData.brand}
                onChange={(e) => setFormData({...formData, brand: e.target.value})}
                className="px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="number"
                placeholder="Adet *"
                value={formData.quantity}
                onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                className="px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="text"
                placeholder="Renk"
                value={formData.color}
                onChange={(e) => setFormData({...formData, color: e.target.value})}
                className="px-4 py-2 border rounded-lg"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Birim Değer *"
                value={formData.unit_value}
                onChange={(e) => setFormData({...formData, unit_value: e.target.value})}
                className="px-4 py-2 border rounded-lg"
                required
              />
              {type === 'material' && (
                <input
                  type="number"
                  placeholder="Minimum Stok"
                  value={formData.minimum_stock}
                  onChange={(e) => setFormData({...formData, minimum_stock: e.target.value})}
                  className="px-4 py-2 border rounded-lg"
                />
              )}
              <button
                type="submit"
                className="md:col-span-2 bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition"
              >
                Kaydet
              </button>
            </form>
          </div>
        )}

        {showMovementForm && selectedStock && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-bold mb-4">Stok Hareketi - {selectedStock[codeField]}</h2>
            <form onSubmit={handleMovement} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <select
                value={movementData.movement_type}
                onChange={(e) => setMovementData({...movementData, movement_type: e.target.value})}
                className="px-4 py-2 border rounded-lg"
              >
                <option value="giris">Stok Giriş</option>
                <option value="cikis">Stok Çıkış</option>
                <option value="numune-giris">Numune Giriş</option>
                <option value="numune-cikis">Numune Çıkış</option>
                <option value="iade-giris">İade Giriş</option>
                <option value="iade-cikis">İade Çıkış</option>
              </select>
              <input
                type="text"
                placeholder="Firma *"
                value={movementData.company}
                onChange={(e) => setMovementData({...movementData, company: e.target.value})}
                className="px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="number"
                placeholder="Adet *"
                value={movementData.quantity}
                onChange={(e) => setMovementData({...movementData, quantity: e.target.value})}
                className="px-4 py-2 border rounded-lg"
                required
              />
              <input
                type="text"
                placeholder="Renk"
                value={movementData.color}
                onChange={(e) => setMovementData({...movementData, color: e.target.value})}
                className="px-4 py-2 border rounded-lg"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition"
              >
                Kaydet
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMovementForm(false);
                  setSelectedStock(null);
                }}
                className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg transition"
              >
                İptal
              </button>
            </form>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <table className="w-full" data-testid="stock-table">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-left">Kod</th>
                <th className="px-4 py-3 text-left">Marka</th>
                <th className="px-4 py-3 text-left">Adet</th>
                <th className="px-4 py-3 text-left">Renk</th>
                <th className="px-4 py-3 text-left">Birim Değer</th>
                <th className="px-4 py-3 text-left">Toplam Değer</th>
                <th className="px-4 py-3 text-left">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {filteredStocks.map(stock => (
                <tr key={stock.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3">{stock[codeField]}</td>
                  <td className="px-4 py-3">{stock.brand}</td>
                  <td className="px-4 py-3">
                    {stock.quantity}
                    {type === 'material' && stock.quantity < stock.minimum_stock && (
                      <span className="ml-2 text-red-500">⚠️</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{stock.color || '-'}</td>
                  <td className="px-4 py-3">₺{stock.unit_value.toFixed(2)}</td>
                  <td className="px-4 py-3">₺{stock.total_value.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedStock(stock);
                          setShowMovementForm(true);
                        }}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition"
                      >
                        Hareket
                      </button>
                      <button
                        onClick={() => handleDelete(stock.id)}
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm transition"
                      >
                        Sil
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredStocks.length === 0 && (
            <p className="text-center text-gray-500 py-8">Stok bulunamadı</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StockModule;
