import { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';

const PaymentsTab = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [stats, setStats] = useState({
    totalTransactions: 0,
    totalRevenue: 0,
    completedTransactions: 0,
    pendingTransactions: 0,
    subscriptionRevenue: 0,
    trainingRevenue: 0
  });

  const fetchPayments = async (pageNum = 1, type = 'all', status = 'all', search = '') => {
    setLoading(true);
    try {
      const params = {
        page: pageNum,
        limit,
        type: type !== 'all' ? type : '',
        status: status !== 'all' ? status : '',
        search
      };

      const { data } = await adminAPI.listPayments(params);
      setTransactions(data.transactions || []);
      setPage(data.pagination?.page || 1);
      setTotalPages(data.pagination?.totalPages || 1);
      setStats(data.stats || {});
    } catch (error) {
      console.error('Error fetching payments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments(1, filterType, filterStatus, searchTerm);
  }, []);

  const handleSearch = () => {
    fetchPayments(1, filterType, filterStatus, searchTerm);
  };

  const handleFilterChange = (newType, newStatus) => {
    setFilterType(newType);
    setFilterStatus(newStatus);
    fetchPayments(1, newType, newStatus, searchTerm);
  };

  const handlePreviousPage = () => {
    if (page > 1) {
      const newPage = page - 1;
      setPage(newPage);
      fetchPayments(newPage, filterType, filterStatus, searchTerm);
    }
  };

  const handleNextPage = () => {
    if (page < totalPages) {
      const newPage = page + 1;
      setPage(newPage);
      fetchPayments(newPage, filterType, filterStatus, searchTerm);
    }
  };

  const exportToCSV = () => {
    if (transactions.length === 0) return;

    const headers = ['ID', 'Type', 'Référence', 'Payeur', 'Email', 'Montant', 'Statut', 'Méthode', 'Date'];
    const rows = transactions.map(t => [
      t.id,
      t.transaction_type === 'subscription' ? 'Crédits' : 'Formation',
      t.order_reference || '-',
      t.payer_name || t.company_name || '-',
      t.payer_email || t.user_email || '-',
      `${t.amount} DT`,
      t.status || 'pending',
      t.payment_method || '-',
      new Date(t.created_at).toLocaleDateString('fr-FR')
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent));
    element.setAttribute('download', `paiements-${new Date().toISOString().split('T')[0]}.csv`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'paid':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'refunded':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      pending: 'En attente',
      completed: 'Complété',
      paid: 'Payé',
      failed: 'Échoué',
      refunded: 'Remboursé'
    };
    return labels[status] || status;
  };

  const getTypeLabel = (type) => {
    return type === 'subscription' ? 'Crédits' : 'Formation';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Suivi des Paiements</h2>
        <div className="flex gap-2">
          <button
            onClick={() => fetchPayments(page, filterType, filterStatus, searchTerm)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            🔄 Actualiser
          </button>
          <button
            onClick={exportToCSV}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            📥 Exporter CSV
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <p className="text-sm text-gray-600 mb-2">Chiffre d'Affaires Total</p>
          <p className="text-3xl font-bold text-blue-600">{Number(stats.totalRevenue)?.toFixed(2)} DT</p>
          <p className="text-xs text-gray-500 mt-2">{stats.completedTransactions} transactions</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <p className="text-sm text-gray-600 mb-2">Revenus - Formations</p>
          <p className="text-3xl font-bold text-green-600">{Number(stats.trainingRevenue)?.toFixed(2)} DT</p>
          <p className="text-xs text-gray-500 mt-2">Formations vendues</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
          <p className="text-sm text-gray-600 mb-2">Revenus - Crédits</p>
          <p className="text-3xl font-bold text-purple-600">{Number(stats.creditsRevenue)?.toFixed(2)} DT</p>
          <p className="text-xs text-gray-500 mt-2">Crédits vendus</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-6 border border-yellow-200">
          <p className="text-sm text-gray-600 mb-2">Paiements En Attente</p>
          <p className="text-3xl font-bold text-yellow-600">{stats.pendingTransactions}</p>
          <p className="text-xs text-gray-500 mt-2">À confirmer</p>
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-6 border border-indigo-200">
          <p className="text-sm text-gray-600 mb-2">Transactions Complétées</p>
          <p className="text-3xl font-bold text-indigo-600">{stats.completedTransactions}</p>
          <p className="text-xs text-gray-500 mt-2">Paiements réussis</p>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 border border-red-200">
          <p className="text-sm text-gray-600 mb-2">Total des Transactions</p>
          <p className="text-3xl font-bold text-red-600">{stats.totalTransactions}</p>
          <p className="text-xs text-gray-500 mt-2">Tous les types</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
        <h3 className="font-semibold text-gray-900">Filtres</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Type de Transaction</label>
            <select
              value={filterType}
              onChange={(e) => handleFilterChange(e.target.value, filterStatus)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tous les types</option>
              <option value="subscription">Crédits</option>
              <option value="training">Formations</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
            <select
              value={filterStatus}
              onChange={(e) => handleFilterChange(filterType, e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tous les statuts</option>
              <option value="pending">En attente</option>
              <option value="completed">Complété</option>
              <option value="paid">Payé</option>
              <option value="failed">Échoué</option>
              <option value="refunded">Remboursé</option>
            </select>
          </div>

          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Rechercher</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Nom, email, référence..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleSearch}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                🔍
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-gray-500">Chargement des transactions...</div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-12 text-gray-500">Aucune transaction trouvée</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">ID</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Type</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Référence</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Payeur</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Email</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Montant</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Statut</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {transactions.map((transaction) => (
                    <tr key={transaction.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900 font-medium">{transaction.id}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {getTypeLabel(transaction.transaction_type)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{transaction.order_reference || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                        {transaction.payer_name || transaction.company_name || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {transaction.payer_email || transaction.user_email || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                        {Number(transaction.amount)?.toFixed(2)} {transaction.currency}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeColor(transaction.status)}`}>
                          {getStatusLabel(transaction.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(transaction.created_at).toLocaleDateString('fr-FR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-200">
              <div className="text-sm text-gray-600">
                Page {page} sur {totalPages}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handlePreviousPage}
                  disabled={page === 1}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  ← Précédent
                </button>
                <button
                  onClick={handleNextPage}
                  disabled={page === totalPages}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Suivant →
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentsTab;
