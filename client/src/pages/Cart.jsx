import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';

const Cart = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadCart();
  }, [user, navigate]);

  const loadCart = () => {
    const savedCart = JSON.parse(localStorage.getItem('cart') || '[]');
    setCart(savedCart);
    calculateTotal(savedCart);
  };

  const calculateTotal = (cartItems) => {
    const sum = cartItems.reduce((acc, item) => acc + (parseFloat(item.price) || 0), 0);
    setTotal(sum);
  };

  const removeFromCart = (trainingId) => {
    const updatedCart = cart.filter(item => item.id !== trainingId);
    setCart(updatedCart);
    localStorage.setItem('cart', JSON.stringify(updatedCart));
    calculateTotal(updatedCart);
    toast.show('Formation supprimée du panier', 'success');
  };

  const clearCart = () => {
    if (window.confirm('Êtes-vous sûr de vouloir vider le panier?')) {
      setCart([]);
      localStorage.removeItem('cart');
      toast.show('Panier vidé', 'success');
    }
  };

  const proceedToCheckout = () => {
    if (cart.length === 0) {
      toast.show('Votre panier est vide', 'error');
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">Mon Panier</h1>

      {cart.length === 0 ? (
        <div className="card text-center py-12">
          <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">Panier vide</h2>
          <p className="text-gray-600 mb-6">Vous n'avez pas encore ajouté de formations à votre panier</p>
          <button
            onClick={() => navigate('/formations')}
            className="btn-primary"
          >
            Parcourir les formations
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="space-y-4">
              {cart.map(item => (
                <div key={item.id} className="card p-6 flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                    <div className="flex gap-4 text-sm text-gray-600">
                      {item.category_name && (
                        <span>📁 {item.category_name}</span>
                      )}
                      {item.duration_days && (
                        <span>⏱️ {item.duration_days} jours</span>
                      )}
                      {item.duration_hours && (
                        <span>⏱️ {item.duration_hours}h</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-2xl font-bold text-primary-600">
                        {item.price ? `${item.price} DT` : 'Gratuit'}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Supprimer du panier"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex gap-4">
              <button
                onClick={clearCart}
                className="flex-1 btn-secondary"
              >
                Vider le panier
              </button>
              <button
                onClick={() => navigate('/formations')}
                className="flex-1 btn-secondary"
              >
                Continuer vos achats
              </button>
            </div>
          </div>

          {/* Summary */}
          <div>
            <div className="card p-6 sticky top-4">
              <h3 className="text-lg font-semibold mb-4">Résumé du panier</h3>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-gray-600">
                  <span>Nombre de formations</span>
                  <span className="font-medium">{cart.length}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Sous-total (HT)</span>
                  <span className="font-medium">{total.toFixed(2)} DT</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>TVA (19%)</span>
                  <span className="font-medium">{(total * 0.19).toFixed(2)} DT</span>
                </div>
              </div>

              <div className="border-t pt-4 mb-6">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-lg font-bold">Total (TTC)</span>
                  <span className="text-2xl font-bold text-primary-600">{(total * 1.19).toFixed(2)} DT</span>
                </div>
              </div>

              <button
                onClick={proceedToCheckout}
                className="btn-primary w-full mb-3"
              >
                Procéder au paiement
              </button>

              <button
                onClick={() => navigate('/formations')}
                className="btn-secondary w-full"
              >
                Continuer vos achats
              </button>

              <p className="text-xs text-gray-500 text-center mt-4">
                Les formations seront disponibles après le paiement
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
