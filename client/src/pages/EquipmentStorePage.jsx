/**
 * Agricultural Equipment & Inputs Marketplace page.
 * Supports category filters, shopping cart, farmer discounts, and reward point redemption.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiShoppingCart, FiPlus, FiTrash2, FiTag } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

const CATEGORIES = ['All', 'Machinery', 'Tools', 'Seeds', 'Fertilizers', 'Irrigation', 'Sprayers', 'Harvesting'];

export default function EquipmentStorePage() {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [rewardPoints, setRewardPoints] = useState(0);
  const [usePoints, setUsePoints] = useState(false);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, rewRes] = await Promise.all([
        api.get('/equipment', { params: category !== 'All' ? { category } : {} }),
        api.get('/equipment/orders/my'),
        api.get('/rewards'),
      ]);
      setProducts(prodRes.data.data.products);
      setOrders(ordRes.data.data.orders);
      setRewardPoints(rewRes.data.data.account?.totalPoints || 0);
    } catch (err) {
      toast.error('Failed to load equipment store');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [category]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product._id === product._id);
      if (existing) {
        return prev.map((i) =>
          i.product._id === product._id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    toast.success(`Added ${product.name}`);
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((i) => i.product._id !== productId));
  };

  const subtotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const discountTotal = cart.reduce(
    (s, i) => s + Math.round((i.product.price * i.quantity * (i.product.farmerDiscountPercent || 0)) / 100),
    0
  );
  const pointsApplied = usePoints ? Math.min(rewardPoints, Math.max(0, subtotal - discountTotal)) : 0;
  const finalAmount = Math.max(0, subtotal - discountTotal - pointsApplied);

  const placeOrder = async () => {
    if (cart.length === 0) return;
    setPlacing(true);
    try {
      const res = await api.post('/equipment/orders', {
        items: cart.map((i) => ({ productId: i.product._id, quantity: i.quantity })),
        rewardPointsToUse: pointsApplied,
      });
      toast.success(`Order ${res.data.data.order.orderCode} placed!`);
      setCart([]);
      setUsePoints(false);
      await loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('equipment.title')}</h1>
        <p className="text-sm text-gray-500">
          {t('equipment.subtitle')}
        </p>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              category === c
                ? 'bg-primary-600 text-white'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Product Grid */}
        <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
          {loading ? (
            <p className="text-gray-500">Loading products…</p>
          ) : (
            products.map((p) => (
              <div key={p._id} className="card flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-primary-50 px-2 py-0.5 text-xs font-semibold text-primary-700">
                      {p.category}
                    </span>
                    {p.farmerDiscountPercent > 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800">
                        <FiTag /> {p.farmerDiscountPercent}% OFF
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-bold text-gray-900">{p.name}</h3>
                  <p className="text-xs text-gray-500">{p.companyName}</p>
                  <p className="mt-2 text-sm text-gray-600">{p.description}</p>
                  {p.sponsoredOfferNote && (
                    <p className="mt-2 text-[11px] font-medium text-amber-700">{p.sponsoredOfferNote}</p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                  <span className="text-lg font-extrabold text-gray-900">
                    ₹{p.price.toLocaleString('en-IN')}
                  </span>
                  <button
                    onClick={() => addToCart(p)}
                    className="btn-primary inline-flex items-center gap-1 text-xs py-2 px-3"
                  >
                    <FiPlus /> Add to Cart
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart & Orders */}
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <FiShoppingCart /> Cart ({cart.length})
            </h2>

            {cart.length === 0 ? (
              <p className="text-xs text-gray-400">Your cart is empty.</p>
            ) : (
              <>
                <div className="space-y-2 text-sm">
                  {cart.map((item) => (
                    <div key={item.product._id} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-800">{item.product.name}</p>
                        <p className="text-xs text-gray-500">
                          {item.quantity} × ₹{item.product.price.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.product._id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <FiTrash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>

                <label className="flex items-center gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={usePoints}
                    onChange={(e) => setUsePoints(e.target.checked)}
                    disabled={rewardPoints <= 0}
                  />
                  Redeem {rewardPoints} loyalty points (₹{rewardPoints} off)
                </label>

                <div className="space-y-1 border-t border-gray-100 pt-3 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-green-700">
                    <span>Farmer Discounts</span>
                    <span>-₹{discountTotal.toLocaleString('en-IN')}</span>
                  </div>
                  {pointsApplied > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>Reward Points</span>
                      <span>-₹{pointsApplied.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-gray-900 pt-1 text-base">
                    <span>Total</span>
                    <span>₹{finalAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <button
                  onClick={placeOrder}
                  disabled={placing}
                  className="btn-primary w-full text-sm"
                >
                  {placing ? 'Placing Order…' : 'Place Order'}
                </button>
              </>
            )}
          </div>

          {orders.length > 0 && (
            <div className="card space-y-3">
              <h3 className="font-bold text-gray-900 text-sm">Recent Equipment Orders</h3>
              {orders.slice(0, 4).map((o) => (
                <div key={o._id} className="rounded-lg border border-gray-100 p-2.5 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{o.orderCode}</span>
                    <span className="text-primary-700">₹{o.finalAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-gray-500 mt-0.5">
                    {o.items.map((i) => `${i.name} (×${i.quantity})`).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
