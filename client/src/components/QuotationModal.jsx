import { useState } from 'react';
import jsPDF from 'jspdf';
import api from '../services/api';
import { useLayout } from '../context/LayoutContext';

const TVA_RATE = 0.19;

const QuotationModal = ({ training, onClose }) => {
  const [isClosing, setIsClosing] = useState(false);
  const [numberOfPersons, setNumberOfPersons] = useState('1');
  const [error, setError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const { layoutType } = useLayout();
  const isClassic = layoutType === 'classic';

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const validateInput = () => {
    const num = parseInt(numberOfPersons, 10);

    if (!numberOfPersons.trim()) {
      setError('Veuillez entrer le nombre de participants');
      return false;
    }

    if (isNaN(num) || num < 1) {
      setError('Le nombre de participants doit être un entier positif (≥ 1)');
      return false;
    }

    setError('');
    return true;
  };

  const generatePDF = async () => {
    if (!validateInput()) {
      return;
    }

    setIsGenerating(true);

    try {
      const numberOfPersonsValue = parseInt(numberOfPersons, 10);
      const formationPrice = training.price || 0;

      // Calculate amounts
      const subtotal = formationPrice * numberOfPersonsValue;
      const tvaAmount = subtotal * TVA_RATE;
      const total = subtotal + tvaAmount;

      // Create PDF
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Set fonts and colors
      const primaryColor = [79, 70, 229]; // Indigo
      const textColor = [31, 41, 55]; // Gray-800
      const lightColor = [243, 244, 246]; // Gray-100
      const borderColor = [209, 213, 219]; // Gray-300

      // Header
      doc.setFillColor(...primaryColor);
      doc.rect(0, 0, 210, 30, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont(undefined, 'bold');
      doc.text('DEVIS DE FORMATION', 15, 22);

      // Date and Reference
      doc.setTextColor(...textColor);
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      const today = new Date();
      const dateStr = today.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      doc.text(`Date: ${dateStr}`, 15, 38);

      // Company/Organization info (optional)
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('IDHAFA ACADEMY', 15, 45);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(8);
      doc.text('Formation Professionnelle', 15, 50);
      doc.text('Tunisie', 15, 54);

      // Horizontal line
      doc.setDrawColor(...borderColor);
      doc.setLineWidth(0.5);
      doc.line(15, 58, 195, 58);

      // Formation details section
      doc.setTextColor(...textColor);
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('DÉTAILS DE LA FORMATION', 15, 68);

      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text(`Intitulé: ${training.title}`, 15, 76);
      doc.text(`Catégorie: ${training.category_name || 'Non spécifiée'}`, 15, 82);
      doc.text(`Nombre de participants: ${numberOfPersonsValue}`, 15, 88);
      doc.text(`Tarif unitaire (HT): ${formationPrice} DT`, 15, 94);

      // Horizontal line
      doc.line(15, 98, 195, 98);

      // Price breakdown table
      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');
      doc.setFillColor(...lightColor);

      // Table headers
      const col1X = 15;
      const col2X = 120;
      const col3X = 160;
      const rowHeight = 7;
      let currentY = 106;

      doc.rect(col1X, currentY - 5, col2X - col1X, rowHeight, 'F');
      doc.rect(col2X, currentY - 5, col3X - col2X, rowHeight, 'F');
      doc.rect(col3X, currentY - 5, 210 - col3X, rowHeight, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFillColor(...primaryColor);
      doc.rect(col1X, currentY - 5, col2X - col1X, rowHeight, 'F');
      doc.rect(col2X, currentY - 5, col3X - col2X, rowHeight, 'F');
      doc.rect(col3X, currentY - 5, 210 - col3X, rowHeight, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont(undefined, 'bold');
      doc.text('Description', col1X + 2, currentY);
      doc.text('Montant (DT)', col2X + 5, currentY);
      doc.text('Total (DT)', col3X + 5, currentY);

      currentY += 9;

      // Table rows
      doc.setTextColor(...textColor);
      doc.setFillColor(255, 255, 255);
      doc.setFont(undefined, 'normal');

      // Subtotal row
      doc.rect(col1X, currentY - 5, col2X - col1X, rowHeight, 'F');
      doc.rect(col2X, currentY - 5, col3X - col2X, rowHeight, 'F');
      doc.rect(col3X, currentY - 5, 210 - col3X, rowHeight, 'F');
      doc.text('Sous-total (HT)', col1X + 2, currentY);
      doc.text(`${formationPrice} x ${numberOfPersonsValue}`, col2X + 5, currentY);
      doc.text(`${subtotal.toFixed(2)}`, col3X + 5, currentY);

      currentY += 9;

      // VAT row
      doc.setFillColor(250, 250, 250);
      doc.rect(col1X, currentY - 5, col2X - col1X, rowHeight, 'F');
      doc.rect(col2X, currentY - 5, col3X - col2X, rowHeight, 'F');
      doc.rect(col3X, currentY - 5, 210 - col3X, rowHeight, 'F');
      doc.text('TVA 19% (TTC)', col1X + 2, currentY);
      doc.text(`${(TVA_RATE * 100).toFixed(0)}%`, col2X + 5, currentY);
      doc.text(`${tvaAmount.toFixed(2)}`, col3X + 5, currentY);

      currentY += 9;

      // Total row
      doc.setFillColor(...primaryColor);
      doc.setTextColor(255, 255, 255);
      doc.setFont(undefined, 'bold');
      doc.rect(col1X, currentY - 5, col2X - col1X, rowHeight, 'F');
      doc.rect(col2X, currentY - 5, col3X - col2X, rowHeight, 'F');
      doc.rect(col3X, currentY - 5, 210 - col3X, rowHeight, 'F');
      doc.text('TOTAL (TTC)', col1X + 2, currentY);
      doc.text('', col2X + 5, currentY);
      doc.text(`${total.toFixed(2)}`, col3X + 5, currentY);

      // Footer
      doc.setTextColor(...textColor);
      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text('Ce devis est valide pendant 30 jours à compter de sa date d\'émission.', 15, 270);
      doc.text('Pour confirmer votre inscription, veuillez nous contacter.', 15, 275);

      // Save PDF
      const fileName = `devis-formation-${training.title.toLowerCase().replace(/\s+/g, '-')}.pdf`;
      doc.save(fileName);

      // Log quotation request to admin dashboard
      try {
        const userInfo = JSON.parse(localStorage.getItem('user') || '{}');
        await api.post(`/trainings/${training.id}/quotation-request`, {
          numParticipants: numberOfPersonsValue,
          subtotal: subtotal,
          tva: tvaAmount,
          total: total,
          userEmail: userInfo.email || 'Non fourni',
          userFirstName: userInfo.firstName || 'Non fourni',
          userLastName: userInfo.lastName || 'Non fourni',
          userPhone: userInfo.phone || 'Non fourni',
          userRole: userInfo.role || 'Non spécifiée'
        });
        console.log('✅ Quotation request logged to admin');
      } catch (err) {
        console.error('Failed to log quotation request:', err);
        // Continue anyway, don't block PDF download
      }

      // Close modal after successful generation
      setIsGenerating(false);
      setTimeout(() => {
        handleClose();
      }, 500);
    } catch (err) {
      console.error('Error generating PDF:', err);
      setError('Erreur lors de la génération du PDF');
      setIsGenerating(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 transition-opacity duration-300 z-50 ${isClosing ? 'opacity-0' : (isClassic ? 'opacity-50' : 'opacity-50 backdrop-blur-sm')
          } ${isClassic ? 'bg-gray-900' : 'bg-black'}`}
        onClick={handleClose}
      />

      {/* Modal */}
      <div
        className={`fixed inset-0 flex items-center justify-center z-[60] p-4 pointer-events-none transition-all duration-300 ${isClosing ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
          }`}
      >
        <div className={`pointer-events-auto bg-white w-full max-w-md overflow-hidden ${isClassic ? 'rounded-xl shadow-xl border border-gray-200' : 'rounded-2xl shadow-2xl'}`}>
          {/* Header */}
          <div className={`px-6 py-6 ${isClassic ? 'bg-white border-b border-gray-100 text-gray-900' : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white'}`}>
            <div className="flex items-center justify-between">
              <h2 className={`text-2xl font-bold ${isClassic ? 'text-gray-900' : 'text-white'}`}>Demander un devis</h2>
              <button
                onClick={handleClose}
                disabled={isGenerating}
                className={`${isClassic ? 'text-gray-400 hover:text-gray-600 hover:bg-gray-50' : 'text-white hover:bg-white hover:bg-opacity-20'} rounded-full p-2 transition-colors`}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Formation Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-gray-600">Formation:</p>
              <p className="text-lg font-semibold text-gray-900">{training.title}</p>
              <p className="text-sm text-gray-700 mt-2">
                Prix unitaire: <span className="font-bold text-indigo-600">{training.price || 0} DT</span>
              </p>
            </div>

            {/* Number of Persons Input */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Nombre de participants
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={numberOfPersons}
                onChange={(e) => {
                  setNumberOfPersons(e.target.value);
                  setError('');
                }}
                onBlur={validateInput}
                disabled={isGenerating}
                className={`w-full px-4 py-3 border-2 rounded-lg font-semibold text-lg transition-colors ${error
                    ? 'border-red-500 bg-red-50 text-red-900'
                    : 'border-gray-300 focus:border-indigo-500 focus:bg-white'
                  } disabled:bg-gray-100 disabled:cursor-not-allowed`}
                placeholder="Entrez le nombre de participants"
              />
              {error && (
                <p className="mt-2 text-sm text-red-600 font-medium flex items-center gap-1">
                  <span>⚠️</span> {error}
                </p>
              )}
            </div>

            {/* Price Summary */}
            {!error && numberOfPersons && parseInt(numberOfPersons, 10) > 0 && (
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 space-y-2 border border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Sous-total (HT):</span>
                  <span className="font-semibold text-gray-900">
                    {(training.price * parseInt(numberOfPersons, 10)).toFixed(2)} DT
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">TVA 19%:</span>
                  <span className="font-semibold text-gray-900">
                    {((training.price * parseInt(numberOfPersons, 10) * TVA_RATE).toFixed(2))} DT
                  </span>
                </div>
                <div className="border-t border-gray-300 pt-2 mt-2 flex justify-between items-center">
                  <span className="font-bold text-gray-900">Total (TTC):</span>
                  <span className="text-xl font-bold text-indigo-600">
                    {((training.price * parseInt(numberOfPersons, 10) * (1 + TVA_RATE)).toFixed(2))} DT
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="bg-gray-50 px-6 py-4 flex gap-3 border-t border-gray-200">
            <button
              onClick={handleClose}
              disabled={isGenerating}
              className="flex-1 px-4 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Annuler
            </button>
            <button
              onClick={generatePDF}
              disabled={isGenerating}
              className={`flex-1 px-4 py-3 text-white font-bold rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${isClassic ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700'}`}
            >
              {isGenerating ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Génération...
                </>
              ) : (
                <>
                  📄 Générer le devis (PDF)
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default QuotationModal;
