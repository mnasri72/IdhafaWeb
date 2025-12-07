import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import { abonnementAPI } from '../services/api';
import api from '../services/api';

const Checkout = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState([]);
  const [total, setTotal] = useState(0);
  const [taxTotal, setTaxTotal] = useState(0);
  const [packInfo, setPackInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [formData, setFormData] = useState({
    cardNumber: '',
    cardName: '',
    cardExpiry: '',
    cardCVC: '',
    billingAddress: '',
    billingCity: '',
    billingZip: ''
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    const cartItems = loadCart();
    if (!cartItems || cartItems.length === 0) {
      loadPackInfo();
    }
  }, [user, navigate]);

  const loadPackInfo = async () => {
    try {
      const { data } = await abonnementAPI.getInfo();
      setPackInfo(data.pack || null);
      if (data.pack && data.pack.amount) {
        const amount = Number(data.pack.amount);
        setTotal(amount);
        setTaxTotal(amount * 0.19); // Packs are subject to 19% tax
      }
    } catch (err) {
      console.error('Failed to load pack info:', err?.response?.data || err.message);
    }
  };

  const loadCart = () => {
    const savedCart = JSON.parse(localStorage.getItem('cart') || '[]');
    setCart(savedCart);

    // Calculate total
    const sum = savedCart.reduce((acc, item) => acc + (parseFloat(item.price) || 0), 0);
    setTotal(sum);

    // Calculate tax based on item type
    const tax = savedCart.reduce((acc, item) => {
      if (item.type === 'a_la_carte') {
        return acc;
      }
      return acc + ((parseFloat(item.price) || 0) * 0.19);
    }, 0);
    setTaxTotal(tax);

    return savedCart;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateForm = () => {
    if (paymentMethod === 'card') {
      if (!formData.cardNumber || !formData.cardName || !formData.cardExpiry || !formData.cardCVC) {
        toast.show('Veuillez remplir tous les champs de la carte', 'error');
        return false;
      }
      if (formData.cardNumber.length < 13) {
        toast.show('Numéro de carte invalide', 'error');
        return false;
      }
    }
    if (!formData.billingAddress || !formData.billingCity || !formData.billingZip) {
      toast.show('Veuillez remplir l\'adresse de facturation', 'error');
      return false;
    }
    return true;
  };

  const handlePayment = async () => {
    if (!validateForm()) return;
    setLoading(true);
    try {
      if (paymentMethod === 'transfer') {
        // Call backend to finalize offline payment
        const res = await abonnementAPI.finalizeOffline();
        const order = res.data?.order;
        toast.show('Commande enregistrée, instructions envoyées par email.', 'success');
        // Remove cart if this was a pack purchase
        localStorage.removeItem('cart');
        // Optionally refresh company profile to reflect awaiting activation
        try { await api.get('/companies/profile'); } catch (e) { /* ignore */ }
        navigate('/confirmation-abonnement?virement=1');
      } else {
        // Simulate card payment (existing logic)
        await new Promise(resolve => setTimeout(resolve, 2000));
        toast.show('Paiement réussi!', 'success');
        localStorage.removeItem('cart');
        setTimeout(() => {
          navigate('/profile');
        }, 2000);
      }
    } catch (error) {
      toast.show('Erreur lors du paiement', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">Paiement</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Checkout Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Payment Method Selection */}
          <div className="card p-6">
            <h2 className="text-2xl font-bold mb-4">Méthode de paiement</h2>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-4 h-4"
                />
                <span className="text-lg">Carte de crédit/débit</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="transfer"
                  checked={paymentMethod === 'transfer'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-4 h-4"
                />
                <span className="text-lg">Virement bancaire</span>
              </label>
            </div>
          </div>

          {/* Card Payment Form */}
          {paymentMethod === 'card' && (
            <div className="card p-6">
              <h2 className="text-2xl font-bold mb-4">Informations de la carte</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Numéro de carte</label>
                  <input
                    type="text"
                    name="cardNumber"
                    placeholder="1234 5678 9012 3456"
                    value={formData.cardNumber}
                    onChange={handleInputChange}
                    maxLength="19"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Nom sur la carte</label>
                  <input
                    type="text"
                    name="cardName"
                    placeholder="Jean Dupont"
                    value={formData.cardName}
                    onChange={handleInputChange}
                    className="input-field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Date d'expiration</label>
                    <input
                      type="text"
                      name="cardExpiry"
                      placeholder="MM/YY"
                      value={formData.cardExpiry}
                      onChange={handleInputChange}
                      maxLength="5"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">CVV</label>
                    <input
                      type="text"
                      name="cardCVC"
                      placeholder="123"
                      value={formData.cardCVC}
                      onChange={handleInputChange}
                      maxLength="4"
                      className="input-field"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {paymentMethod === 'transfer' && (
            <div className="card p-6 bg-blue-50 border border-blue-200">
              <h2 className="text-2xl font-bold mb-4">Détails du virement</h2>
              <div className="space-y-2 text-gray-700">
                <p><strong>Bénéficiaire:</strong> AL-IDHAFA Training Platform</p>
                <p><strong>IBAN:</strong> TN59 1234 5678 9012 3456 7890</p>
                <p><strong>BIC:</strong> DTUNTNTT</p>
                <p><strong>Montant:</strong> {(total + taxTotal).toFixed(2)} DT</p>
                <p className="text-sm text-gray-600 mt-4">
                  Après votre virement, veuillez nous envoyer une preuve pour confirmer votre paiement.
                </p>
              </div>
            </div>
          )}

          {/* Billing Address */}
          <div className="card p-6">
            <h2 className="text-2xl font-bold mb-4">Adresse de facturation</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Adresse</label>
                <input
                  type="text"
                  name="billingAddress"
                  placeholder="Rue, numéro..."
                  value={formData.billingAddress}
                  onChange={handleInputChange}
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Ville</label>
                  <input
                    type="text"
                    name="billingCity"
                    placeholder="Tunis"
                    value={formData.billingCity}
                    onChange={handleInputChange}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Code postal</label>
                  <input
                    type="text"
                    name="billingZip"
                    placeholder="1000"
                    value={formData.billingZip}
                    onChange={handleInputChange}
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div>
          <div className="card p-6 sticky top-4">
            <h3 className="text-lg font-bold mb-4">Résumé de la commande</h3>

            <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
              {packInfo ? (
                <div className="flex justify-between text-sm">
                  <span>{packInfo.name}</span>
                  <span className="font-medium">{packInfo.amount} DT</span>
                </div>
              ) : (
                cart.map(item => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.title}</span>
                    <span className="font-medium">{item.price ? `${item.price} DT` : 'Gratuit'}</span>
                  </div>
                ))
              )}
            </div>

            <div className="border-t pt-4 space-y-2 mb-6">
              <div className="flex justify-between text-gray-600">
                <span>Sous-total (HT)</span>
                <span>{total.toFixed(2)} DT</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>TVA (19%)</span>
                <span>{(taxTotal).toFixed(2)} DT</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Frais de traitement</span>
                <span>0.00 DT</span>
              </div>
              <div className="flex justify-between items-center text-lg font-bold border-t pt-2">
                <span>Total (TTC)</span>
                <span className="text-primary-600">{(total + taxTotal).toFixed(2)} DT</span>
              </div>
            </div>

            <button
              onClick={handlePayment}
              disabled={loading}
              className="btn-primary w-full mb-3 disabled:opacity-50"
            >
              {loading ? 'Traitement...' : `Payer ${(total + taxTotal).toFixed(2)} DT`}
            </button>

            <button
              onClick={() => navigate('/cart')}
              className="btn-secondary w-full"
            >
              Retour au panier
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
