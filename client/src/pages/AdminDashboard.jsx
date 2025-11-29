import { useState, useEffect } from 'react';
import api, { trainingsAPI, tendersAPI, trainersAPI, adminAPI } from '../services/api';
import { useTrainings } from '../context/TrainingsContext';
import TrainerProfileModal from '../components/TrainerProfileModal';
import EditUserRoleModal from '../components/EditUserRoleModal';
import { useToast } from '../components/ToastContext';
import SearchableSelect from '../components/SearchableSelect';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('users');
  const { setTrainings: setSyncedTrainings, refreshTrainings: triggerGlobalRefresh } = useTrainings();
  const [users, setUsers] = useState([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersLimit] = useState(20);
  const [usersTotalPages, setUsersTotalPages] = useState(1);
  const [usersSearch, setUsersSearch] = useState('');
  const [usersRoleFilter, setUsersRoleFilter] = useState('');
  const [usersStatusFilter, setUsersStatusFilter] = useState('');
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [trainings, setTrainings] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersLimit] = useState(50);
  const [trainerPage, setTrainerPage] = useState(1);
  const [trainerLimit] = useState(12);
  const [trainerTotalPages, setTrainerTotalPages] = useState(1);
  const [trainerSearch, setTrainerSearch] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [selectedTrainerReviews, setSelectedTrainerReviews] = useState([]);
  const [showTrainerModal, setShowTrainerModal] = useState(false);
  const [tenders, setTenders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tenderCategories, setTenderCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editingTender, setEditingTender] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreateTenderModal, setShowCreateTenderModal] = useState(false);
  const [editingUserRole, setEditingUserRole] = useState(null);

  // per-row loading for users actions
  const [rowLoadingId, setRowLoadingId] = useState(null);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
    else if (activeTab === 'trainings') fetchTrainings();
    else if (activeTab === 'tenders') fetchTenders();
    else if (activeTab === 'trainers') fetchTrainersPage(1, '');
    else if (activeTab === 'orders') fetchOrders();
  }, [activeTab]);

  /* ---------------- Users ---------------- */
  const fetchUsers = async () => {
    await fetchUsersPage(1, usersSearch, usersRoleFilter, usersStatusFilter);
  };

  const fetchUsersPage = async (page = 1, search = '', role = '', status = '') => {
    setLoading(true);
    try {
      const params = { page, limit: usersLimit };
      if (search) params.search = search;
      if (role) params.role = role;
      if (status) params.status = status;

      const { data } = await adminAPI.listUsers(params);
      setUsers(data.users || []);
      const pagination = data.pagination || { page: 1, totalPages: 1 };
      setUsersPage(pagination.page || 1);
      setUsersTotalPages(pagination.totalPages || 1);
    } catch (error) {
      console.error('Failed to fetch users (paged):', error);
      toast.show('Échec du chargement des utilisateurs', 'error');
    } finally {
      setLoading(false);
    }
  };

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => fetchUsersPage(1, usersSearch, usersRoleFilter, usersStatusFilter), 350);
    return () => clearTimeout(t);
  }, [usersSearch, usersRoleFilter, usersStatusFilter]);

  const toast = useToast();

  const refreshUsers = async () => fetchUsers();

  const onApprove = async (id) => {
    try {
      setRowLoadingId(id);
      await adminAPI.approveUser(id);
      await refreshUsers();
    } catch (e) {
      console.error(e);
      toast.show("Échec de l'approbation", 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  // -> set back to pending
  const onUnapproveToPending = async (id) => {
    try {
      setRowLoadingId(id);
      await adminAPI.updateUser(id, { is_approved: false, approval_status: 'pending' });
      await refreshUsers();
    } catch (e) {
      console.error(e);
      toast.show('Échec du changement de statut', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  // -> soft reject (kept in DB)
  const onRejectSoft = async (id) => {
    try {
      setRowLoadingId(id);
      await adminAPI.rejectUser(id);
      await refreshUsers();
    } catch (e) {
      console.error(e);
      toast.show('Échec du rejet', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  const onDeleteUser = async (id) => {
    if (!confirm('Supprimer cet utilisateur ? Cette action est irréversible.')) return;
    try {
      setRowLoadingId(id);
      await adminAPI.deleteUser(id);
      await refreshUsers();
    } catch (e) {
      console.error(e);
      toast.show('Échec de la suppression', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  const onEditUserRole = (user) => {
    setEditingUserRole(user);
  };

  const onUserRoleUpdateSuccess = () => {
    setEditingUserRole(null);
    refreshUsers();
  };

  /* ---------------- Trainings ---------------- */
  const fetchTrainings = async () => {
    setLoading(true);
    try {
      // Add timestamp to bypass any caching
      const response = await trainingsAPI.getAll({ limit: 100, _t: Date.now() });
      console.log('Admin: Trainings fetched -', response.data.trainings.map(t => ({ id: t.id, title: t.title, hasImage: !!t.image_url, imageLength: t.image_url ? t.image_url.length : 0 })));
      setTrainings(response.data.trainings);
      // Sync to global context for other pages
      setSyncedTrainings(response.data.trainings);
      const catResponse = await trainingsAPI.getCategories();
      setCategories(catResponse.data.categories);
    } catch (error) {
      console.error('Failed to fetch trainings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTraining = async (id) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette formation?')) return;
    try {
      await trainingsAPI.delete(id);
      fetchTrainings();
    } catch (error) {
      toast.show('Échec de la suppression', 'error');
    }
  };

  /* ---------------- Tenders ---------------- */
  const fetchTenders = async () => {
    setLoading(true);
    try {
      const response = await tendersAPI.getAll({ limit: 100 });
      setTenders(response.data.tenders);
      const catResponse = await tendersAPI.getCategories();
      setTenderCategories(catResponse.data.categories);
    } catch (error) {
      console.error('Failed to fetch tenders:', error);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Trainers ---------------- */
  const fetchTrainers = async () => {
    setLoading(true);
    try {
      const response = await trainersAPI.getAll({ limit: 100 });
      setTrainers(response.data.trainers || []);
    } catch (error) {
      console.error('Failed to fetch trainers:', error);
    } finally {
      setLoading(false);
    }
  };

  // Enhanced trainers fetch with pagination/search
  const fetchTrainersPage = async (page = trainerPage, search = trainerSearch) => {
    setLoading(true);
    try {
      const response = await trainersAPI.getAll({ page, limit: trainerLimit, search });
      // Note: The public API might not return 'can_create_trainings'. We need to fetch it separately or update the public API.
      // Better approach: Let's fetch the full trainer details including permissions for the admin view.
      // But for now, let's assume we need to update the admin-specific fetch if it exists, or rely on the public one and maybe extend it for admins?
      // Actually, the AdminDashboard uses `trainersAPI.getAll` which calls `GET /api/trainers`.
      // Let's check `GET /api/trainers` in `server/src/routes/trainers.js`.
      // It filters fields.

      // Instead of modifying the public `GET /api/trainers`, let's add a specific admin route or modify `GET /api/admin/users` to include trainer info?
      // `GET /api/admin/users` returns users, not trainer specific fields easily.

      // Let's add a new route `GET /api/admin/trainers` to get full trainer details for admin.
      // OR, let's modify `GET /api/trainers` to return `can_create_trainings` ONLY if the requester is admin.

      // Let's modify `server/src/routes/trainers.js` first to include the field if admin.

      setTrainers(response.data.trainers || []);
      const pagination = response.data.pagination || { totalPages: 1 };
      setTrainerTotalPages(pagination.totalPages || 1);
      setTrainerPage(pagination.page || page);
    } catch (error) {
      console.error('Failed to fetch trainers (paged):', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTender = async (id) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cet appel d'offre?")) return;
    try {
      await tendersAPI.delete(id);
      fetchTenders();
    } catch (error) {
      console.error('Delete tender error:', error);
      const errorMsg = error.response?.data?.detail || error.response?.data?.error || 'Échec de la suppression';
      toast.show(errorMsg, 'error');
    }
  };

  const exportUsersCSV = () => {
    if (!users || users.length === 0) return toast.show('Aucun utilisateur à exporter', 'info');
    const headers = ['id', 'first_name', 'last_name', 'email', 'role', 'is_approved', 'subscription_status', 'created_at'];
    const rows = users.map(u => [u.id, u.first_name || '', u.last_name || '', u.email || '', u.role || '', u.is_approved || false, u.subscription_status || '', u.created_at || '']);
    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  /* ---------------- Trainer admin actions ---------------- */
  const onApproveTrainer = async (trainer) => {
    console.log('onApproveTrainer called for:', trainer);
    if (!trainer?.user_id) {
      console.error('Missing user_id for trainer:', trainer);
      return toast.show('Impossible: user id manquant', 'error');
    }
    try {
      setRowLoadingId(trainer.user_id);
      console.log('Calling adminAPI.approveUser with:', trainer.user_id);
      await adminAPI.approveUser(trainer.user_id);
      console.log('Approve success, refreshing...');
      await fetchTrainersPage();
    } catch (e) {
      console.error('Approve failed:', e);
      toast.show("Échec de l'approbation", 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  const onRejectTrainer = async (trainer) => {
    console.log('onRejectTrainer called for:', trainer);
    if (!trainer?.user_id) return toast.show('Impossible: user id manquant', 'error');
    try {
      setRowLoadingId(trainer.user_id);
      await adminAPI.rejectUser(trainer.user_id);
      await fetchTrainersPage();
    } catch (e) {
      console.error(e);
      toast.show('Échec du rejet', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  const onDeleteTrainer = async (trainer) => {
    console.log('onDeleteTrainer called for:', trainer);
    if (!trainer?.user_id) return toast.show('Impossible: user id manquant', 'error');
    if (!confirm('Supprimer ce formateur (utilisateur) ? Cette action supprimera aussi ses données.')) return;
    try {
      setRowLoadingId(trainer.user_id);
      await adminAPI.deleteUser(trainer.user_id);
      await fetchTrainersPage();
    } catch (e) {
      console.error(e);
      toast.show('Échec de la suppression', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  const openTrainerProfile = async (trainer) => {
    try {
      setLoading(true);
      const res = await trainersAPI.getById(trainer.id);
      setSelectedTrainer(res.data.trainer);
      setSelectedTrainerReviews(res.data.reviews || []);
      setShowTrainerModal(true);
    } catch (e) {
      console.error('Failed to load trainer profile:', e);
      toast.show(e.response?.data?.error || 'Échec du chargement du profil', 'error');
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Orders (offline payments) ---------------- */
  const fetchOrders = async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await adminAPI.listOrders({ page, limit: ordersLimit });
      setOrders(data.orders || data || []);
      setOrdersPage(page);
    } catch (err) {
      const serverMsg = err?.response?.data?.error || err?.response?.data?.message || err.message;
      console.error('Failed to fetch orders:', serverMsg, err);
      toast.show(serverMsg || 'Échec du chargement des commandes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const onActivateOrder = async (orderId) => {
    if (!confirm('Marquer cette commande comme payée et activer l\'abonnement ?')) return;
    try {
      setRowLoadingId(orderId);
      await adminAPI.activateOrder(orderId);
      toast.show('Commande activée avec succès', 'success');
      await fetchOrders(ordersPage);
    } catch (err) {
      console.error('Activate order error:', err);
      toast.show('Erreur lors de l\'activation', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  const tabs = [
    { id: 'users', label: 'Utilisateurs', icon: '👥', desc: 'Gérer les utilisateurs' },
    { id: 'trainings', label: 'Formations', icon: '📚', desc: 'Gérer les formations' },
    { id: 'tenders', label: "Appels d'Offres", icon: '📋', desc: 'Gérer les appels' },
    { id: 'trainers', label: 'Formateurs', icon: '👨‍🏫', desc: 'Gérer les formateurs' },
    { id: 'orders', label: 'Commandes', icon: '🧾', desc: 'Commandes virement' },
    { id: 'stats', label: 'Statistiques', icon: '📊', desc: 'Vue d\'ensemble' },
    { id: 'settings', label: 'Paramètres', icon: '⚙️', desc: 'Configuration' }
  ];

  const statusPill = (approval_status, is_approved) => {
    const status = approval_status || (is_approved ? 'approved' : 'pending');
    if (status === 'approved')
      return <span className="px-2 py-1 rounded text-xs bg-green-100 text-green-800">Approuvé</span>;
    if (status === 'rejected')
      return <span className="px-2 py-1 rounded text-xs bg-red-100 text-red-700">Rejeté</span>;
    return <span className="px-2 py-1 rounded text-xs bg-yellow-100 text-yellow-800">En attente</span>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Hero Header */}
      <div className="relative bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500 rounded-full -mr-40 -mt-40"></div>
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-purple-500 rounded-full -ml-32 -mb-32"></div>
        </div>

        <div className="relative container mx-auto px-4 py-16">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-5xl font-bold mb-2">Tableau de Bord</h1>
              <p className="text-slate-300 text-lg">Bienvenue dans le panneau d'administration</p>
            </div>
            <div className="hidden md:block">
              <svg className="w-24 h-24 text-slate-400 opacity-50" fill="currentColor" viewBox="0 0 20 20">
                <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM15.657 14.243a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM11 17a1 1 0 102 0v-1a1 1 0 10-2 0v1zM5.757 15.657a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM2 10a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.757 4.343a1 1 0 00-1.414 1.414l.707.707a1 1 0 001.414-1.414l-.707-.707z"></path>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content: Sidebar layout */}
      <div className="container mx-auto px-4 py-12">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar (left) */}
          <aside className="w-full lg:w-64 bg-white rounded-lg shadow p-4">
            <nav className="space-y-2">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${activeTab === tab.id ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-gray-700 hover:bg-gray-50'
                    }`}
                >
                  <span className="text-lg">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </aside>

          {/* Content (right) */}
          <section className="flex-1 bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="p-8">
              {/* Users Tab */}
              {activeTab === 'users' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold">Gestion des Utilisateurs</h2>
                    <div className="flex gap-2">
                      <button
                        className="btn-secondary"
                        onClick={() => exportUsersCSV()}
                      >Exporter CSV</button>
                      <button
                        className="btn-primary"
                        onClick={() => setShowAddUserModal(true)}
                      >+ Ajouter Utilisateur</button>
                    </div>
                  </div>

                  <div className="mb-4 flex gap-4">
                    <input
                      type="text"
                      placeholder="Rechercher un utilisateur..."
                      className="input-field flex-1"
                      value={usersSearch}
                      onChange={(e) => setUsersSearch(e.target.value)}
                    />
                    <div style={{ width: 240 }}>
                      <SearchableSelect
                        options={[
                          { value: '', label: 'Tous les rôles' },
                          { value: 'student', label: 'Étudiants' },
                          { value: 'company', label: 'Entreprises' },
                          { value: 'trainer', label: 'Formateurs' },
                          { value: 'admin', label: 'Administrateurs' }
                        ]}
                        value={usersRoleFilter}
                        onChange={(v) => { setUsersRoleFilter(v); setUsersPage(1); }}
                        placeholder="Rôle..."
                      />
                    </div>
                    <div style={{ width: 240 }}>
                      <SearchableSelect
                        options={[
                          { value: '', label: 'Tous les statuts' },
                          { value: 'approved', label: 'Approuvés' },
                          { value: 'pending', label: 'En attente' },
                          { value: 'rejected', label: 'Rejetés' }
                        ]}
                        value={usersStatusFilter}
                        onChange={(v) => { setUsersStatusFilter(v); setUsersPage(1); }}
                        placeholder="Statut..."
                      />
                    </div>
                  </div>

                  {loading ? (
                    <div className="text-center py-12">Chargement...</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-sm font-semibold">ID</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Nom</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Email</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Rôle</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Statut</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Abonnement</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {users.map(user => (
                            <tr key={user.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm">{user.id}</td>
                              <td className="px-4 py-3 text-sm">{user.first_name} {user.last_name}</td>
                              <td className="px-4 py-3 text-sm">{user.email}</td>
                              <td className="px-4 py-3 text-sm">
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                                  {user.role}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm">
                                {statusPill(user.approval_status, user.is_approved)}
                              </td>
                              <td className="px-4 py-3 text-sm capitalize">{user.subscription_status}</td>
                              <td className="px-4 py-3 text-sm">
                                <div className="flex gap-2 items-center flex-wrap">
                                  <button
                                    className="text-blue-600 hover:text-blue-700 disabled:opacity-50 text-xs px-2 py-1 rounded hover:bg-blue-50"
                                    disabled={rowLoadingId === user.id}
                                    onClick={() => onEditUserRole(user)}
                                  >
                                    ✏️ Rôle
                                  </button>
                                  {(user.approval_status === 'approved' || user.is_approved) ? (
                                    <>
                                      <button
                                        className="text-amber-600 hover:text-amber-700 disabled:opacity-50"
                                        disabled={rowLoadingId === user.id}
                                        onClick={() => onUnapproveToPending(user.id)}
                                      >
                                        Désapprouver
                                      </button>
                                      <button
                                        className="text-red-600 hover:text-red-700 disabled:opacity-50"
                                        disabled={rowLoadingId === user.id}
                                        onClick={() => onRejectSoft(user.id)}
                                      >
                                        Rejeter
                                      </button>
                                    </>
                                  ) : user.approval_status === 'rejected' ? (
                                    <>
                                      <button
                                        className="text-primary-600 hover:text-primary-700 disabled:opacity-50"
                                        disabled={rowLoadingId === user.id}
                                        onClick={() => onApprove(user.id)}
                                      >
                                        Ré-approuver
                                      </button>
                                      <button
                                        className="text-red-600 hover:text-red-700 disabled:opacity-50"
                                        disabled={rowLoadingId === user.id}
                                        onClick={() => onDeleteUser(user.id)}
                                      >
                                        Supprimer
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        className="text-primary-600 hover:text-primary-700 disabled:opacity-50"
                                        disabled={rowLoadingId === user.id}
                                        onClick={() => onApprove(user.id)}
                                      >
                                        Approuver
                                      </button>
                                      <button
                                        className="text-red-600 hover:text-red-700 disabled:opacity-50"
                                        disabled={rowLoadingId === user.id}
                                        onClick={() => onRejectSoft(user.id)}
                                      >
                                        Rejeter
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {/* Pagination controls for users (server-side) */}
                  <div className="flex items-center justify-between mt-4">
                    <div>
                      Page {usersPage} / {usersTotalPages}
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="btn-secondary"
                        onClick={() => fetchUsersPage(Math.max(1, usersPage - 1), usersSearch, usersRoleFilter, usersStatusFilter)}
                        disabled={usersPage <= 1}
                      >Précédent</button>
                      <button
                        className="btn-secondary"
                        onClick={() => fetchUsersPage(Math.min(usersTotalPages, usersPage + 1), usersSearch, usersRoleFilter, usersStatusFilter)}
                        disabled={usersPage >= usersTotalPages}
                      >Suivant</button>
                    </div>
                  </div>
                  {/* Add User Modal */}
                  {showAddUserModal && (
                    <AddUserModal
                      onClose={() => setShowAddUserModal(false)}
                      onSuccess={() => { setShowAddUserModal(false); fetchUsersPage(1, usersSearch, usersRoleFilter, usersStatusFilter); }}
                    />
                  )}
                  {/* Edit User Role Modal */}
                  {editingUserRole && (
                    <EditUserRoleModal
                      user={editingUserRole}
                      onClose={() => setEditingUserRole(null)}
                      onSuccess={onUserRoleUpdateSuccess}
                    />
                  )}
                </div>
              )}

              {/* Trainings Tab */}
              {activeTab === 'trainings' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold">Gestion des Formations</h2>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="btn-primary"
                    >
                      + Ajouter Formation
                    </button>
                  </div>

                  {loading ? (
                    <div className="text-center py-12">Chargement...</div>
                  ) : (
                    <div className="grid gap-4">
                      {trainings.map(training => (
                        <div key={training.id} className="bg-gray-50 p-4 rounded-lg">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold mb-1">{training.title}</h3>
                              <p className="text-sm text-gray-600 mb-2 line-clamp-2">{training.description}</p>
                              <div className="flex flex-wrap gap-2 text-sm">
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">
                                  {training.category_name}
                                </span>
                                <span className="px-2 py-1 bg-gray-200 rounded">
                                  {training.level}
                                </span>
                                <span className="px-2 py-1 bg-gray-200 rounded">
                                  {training.price ? `${training.price} DT` : 'Gratuit'}
                                </span>
                                <span className="px-2 py-1 bg-gray-200 rounded">
                                  {training.views} vues
                                </span>
                              </div>
                            </div>
                            <div className="flex gap-2 ml-4">
                              <button
                                onClick={() => setEditingItem(training)}
                                className="btn-secondary text-sm"
                              >
                                Modifier
                              </button>
                              <button
                                onClick={() => handleDeleteTraining(training.id)}
                                className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 text-sm"
                              >
                                Supprimer
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {(showCreateModal || editingItem) && (
                    <TrainingFormModal
                      training={editingItem}
                      categories={categories}
                      onClose={() => {
                        setShowCreateModal(false);
                        setEditingItem(null);
                      }}
                      onSuccess={() => {
                        setShowCreateModal(false);
                        setEditingItem(null);
                        fetchTrainings();
                      }}
                    />
                  )}
                </div>
              )}

              {/* Tenders Tab */}
              {activeTab === 'tenders' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold">Gestion des Appels d'Offres</h2>
                    <button
                      onClick={() => setShowCreateTenderModal(true)}
                      className="btn-primary"
                    >
                      + Ajouter Appel d'Offre
                    </button>
                  </div>

                  {loading ? (
                    <div className="text-center py-12">Chargement...</div>
                  ) : (
                    <div className="grid gap-4">
                      {tenders.map(tender => (
                        <div key={tender.id} className="bg-gray-50 p-4 rounded-lg">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold mb-1">{tender.title}</h3>
                              <p className="text-sm text-gray-600 mb-2">{tender.company_name}</p>
                              <div className="flex gap-4 text-sm">
                                <span>📍 {tender.location}</span>
                                <span>📅 {new Date(tender.deadline).toLocaleDateString('fr-FR')}</span>
                                <span>👁️ {tender.views} vues</span>
                              </div>
                            </div>
                            <div className="flex gap-2 ml-4">
                              <button
                                onClick={() => setEditingTender(tender)}
                                className="btn-secondary text-sm"
                              >
                                Modifier
                              </button>
                              <button
                                onClick={() => handleDeleteTender(tender.id)}
                                className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 text-sm"
                              >
                                Supprimer
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {(showCreateTenderModal || editingTender) && (
                    <TenderFormModal
                      tender={editingTender}
                      categories={tenderCategories}
                      onClose={() => {
                        setShowCreateTenderModal(false);
                        setEditingTender(null);
                      }}
                      onSuccess={() => {
                        setShowCreateTenderModal(false);
                        setEditingTender(null);
                        fetchTenders();
                      }}
                    />
                  )}
                </div>
              )}

              {/* Trainers Tab */}
              {activeTab === 'trainers' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold">Gestion des Formateurs</h2>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Rechercher un formateur..."
                        className="input-field"
                        value={trainerSearch}
                        onChange={(e) => setTrainerSearch(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') fetchTrainersPage(1, trainerSearch); }}
                      />
                      <button onClick={() => fetchTrainersPage(1, trainerSearch)} className="btn-secondary">Rechercher</button>
                      <button onClick={() => { setTrainerSearch(''); setTrainerPage(1); fetchTrainersPage(1, ''); }} className="btn-secondary">Réinitialiser</button>
                      <button onClick={() => fetchTrainersPage(1, trainerSearch)} className="btn-secondary">Actualiser</button>
                    </div>
                  </div>

                  {loading ? (
                    <div className="text-center py-12">Chargement...</div>
                  ) : (
                    <div className="grid gap-4">
                      {trainers.length === 0 ? (
                        <div className="text-gray-600">Aucun formateur trouvé.</div>
                      ) : (
                        trainers.map(trainer => (
                          <div key={trainer.id} className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h3 className="text-lg font-semibold mb-1">{trainer.first_name} {trainer.last_name}</h3>
                                <p className="text-sm text-gray-600 mb-2">{trainer.email}</p>
                                <div className="flex flex-wrap gap-2 text-sm mb-2">
                                  {Array.isArray(trainer.specialties) ? (
                                    trainer.specialties.slice(0, 4).map((s, i) => (
                                      <span key={i} className="px-2 py-1 bg-blue-100 text-blue-800 rounded">{s}</span>
                                    ))
                                  ) : null}
                                </div>
                                <div className="flex gap-4 text-sm">
                                  <span>⭐ {trainer.rating || 0}</span>
                                  <span>🛠️ {trainer.intervention_count || 0} interventions</span>
                                  <span>👁️ {trainer.views || 0} vues</span>
                                </div>
                              </div>
                              <div className="flex gap-2 ml-4">
                                <button
                                  className="btn-secondary text-sm"
                                  onClick={() => openTrainerProfile(trainer)}
                                >
                                  Voir Profil
                                </button>
                                <button
                                  className="px-3 py-1 rounded bg-green-100 text-green-800 text-sm"
                                  onClick={() => onApproveTrainer(trainer)}
                                  disabled={rowLoadingId === trainer.user_id}
                                >
                                  {rowLoadingId === trainer.user_id ? '...' : 'Approuver'}
                                </button>
                                <button
                                  className={`px-3 py-1 rounded text-sm ${trainer.can_create_trainings !== false ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-600'}`}
                                  onClick={async () => {
                                    try {
                                      setRowLoadingId(trainer.user_id);
                                      const newPermission = !(trainer.can_create_trainings !== false);
                                      await adminAPI.updateTrainerPermissions(trainer.id, { can_create_trainings: newPermission });
                                      toast.show(`Permission ${newPermission ? 'accordée' : 'révoquée'}`, 'success');
                                      fetchTrainersPage();
                                    } catch (e) {
                                      console.error(e);
                                      toast.show('Erreur lors de la mise à jour', 'error');
                                    } finally {
                                      setRowLoadingId(null);
                                    }
                                  }}
                                  disabled={rowLoadingId === trainer.user_id}
                                >
                                  {trainer.can_create_trainings !== false ? '✅ Création active' : '🚫 Création bloquée'}
                                </button>
                                <button
                                  className="px-3 py-1 rounded bg-yellow-100 text-yellow-800 text-sm"
                                  onClick={() => onRejectTrainer(trainer)}
                                  disabled={rowLoadingId === trainer.user_id}
                                >
                                  {rowLoadingId === trainer.user_id ? '...' : 'Rejeter'}
                                </button>
                                <button
                                  className="px-3 py-1 rounded bg-red-100 text-red-700 text-sm"
                                  onClick={() => onDeleteTrainer(trainer)}
                                  disabled={rowLoadingId === trainer.user_id}
                                >
                                  {rowLoadingId === trainer.user_id ? '...' : 'Supprimer'}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}

                      {/* Pagination controls */}
                      <div className="flex items-center justify-between mt-4">
                        <div>
                          Page {trainerPage} / {trainerTotalPages}
                        </div>
                        <div className="flex gap-2">
                          <button
                            className="btn-secondary"
                            onClick={() => fetchTrainersPage(Math.max(1, trainerPage - 1), trainerSearch)}
                            disabled={trainerPage <= 1}
                          >Précédent</button>
                          <button
                            className="btn-secondary"
                            onClick={() => fetchTrainersPage(Math.min(trainerTotalPages, trainerPage + 1), trainerSearch)}
                            disabled={trainerPage >= trainerTotalPages}
                          >Suivant</button>
                        </div>
                      </div>
                    </div>
                  )}

                  {showTrainerModal && selectedTrainer && (
                    <TrainerProfileModal
                      trainer={selectedTrainer}
                      reviews={selectedTrainerReviews}
                      onClose={() => { setShowTrainerModal(false); setSelectedTrainer(null); setSelectedTrainerReviews([]); }}
                    />
                  )}
                </div>
              )}

              {/* Orders Tab */}
              {activeTab === 'orders' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold">Commandes Virement</h2>
                    <div className="flex gap-2">
                      <button className="btn-secondary" onClick={() => fetchOrders(1)}>Actualiser</button>
                    </div>
                  </div>

                  {loading ? (
                    <div className="text-center py-12">Chargement...</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-sm font-semibold">ID</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Société</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Référence</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Pack</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Montant</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Statut</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Créée le</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {orders.length === 0 ? (
                            <tr><td className="px-4 py-6 text-center" colSpan={8}>Aucune commande trouvée.</td></tr>
                          ) : orders.map(order => (
                            <tr key={order.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm">{order.id}</td>
                              <td className="px-4 py-3 text-sm">{order.company_name || order.company?.name || order.company_domain || '—'}</td>
                              <td className="px-4 py-3 text-sm">{order.order_reference}</td>
                              <td className="px-4 py-3 text-sm">{order.pack_name}</td>
                              <td className="px-4 py-3 text-sm">{order.amount ? `${order.amount} DT` : '—'}</td>
                              <td className="px-4 py-3 text-sm capitalize">{order.status || 'pending'}</td>
                              <td className="px-4 py-3 text-sm">{order.created_at ? new Date(order.created_at).toLocaleString('fr-FR') : '—'}</td>
                              <td className="px-4 py-3 text-sm">
                                <div className="flex gap-2">
                                  <button
                                    className="btn-primary text-sm"
                                    disabled={rowLoadingId === order.id || order.status === 'paid'}
                                    onClick={() => onActivateOrder(order.id)}
                                  >
                                    {rowLoadingId === order.id ? '...' : (order.status === 'paid' ? 'Activé' : 'Activer')}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Stats Tab */}
              {activeTab === 'stats' && (
                <div>
                  <h2 className="text-2xl font-semibold mb-6">Statistiques de la Plateforme</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="card bg-blue-50">
                      <p className="text-sm text-gray-600 mb-1">Utilisateurs Total</p>
                      <p className="text-3xl font-bold text-blue-600">{users.length}</p>
                    </div>
                    <div className="card bg-green-50">
                      <p className="text-sm text-gray-600 mb-1">Formations</p>
                      <p className="text-3xl font-bold text-green-600">{trainings.length}</p>
                    </div>
                    <div className="card bg-purple-50">
                      <p className="text-sm text-gray-600 mb-1">Appels d'Offres</p>
                      <p className="text-3xl font-bold text-purple-600">{tenders.length}</p>
                    </div>
                    <div className="card bg-orange-50">
                      <p className="text-sm text-gray-600 mb-1">Abonnements Actifs</p>
                      <p className="text-3xl font-bold text-orange-600">
                        {users.filter(u => u.subscription_status === 'active').length}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Settings Tab */}
              {activeTab === 'settings' && (
                <div>
                  <h2 className="text-2xl font-semibold mb-6">Paramètres</h2>
                  <p>Paramètres en développement...</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

/* -------- Training Form Modal (stub) -------- */
const TrainingFormModal = ({ training, categories, onClose, onSuccess }) => null;

/* ---------------- Add User Modal ---------------- */
const AddUserModal = ({ onClose, onSuccess }) => {
  // Use server-expected field names: firstName, lastName
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', role: 'student', companyName: '', fiscalId: '', domain: '' });
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleCreate = async () => {
    setLoading(true);
    try {
      // Use the api instance which includes auth header via interceptor
      // Build payload matching server validation (firstName/lastName, allowed roles)
      const payload = {
        email: form.email,
        password: form.password,
        role: form.role,
        firstName: form.firstName,
        lastName: form.lastName
      };

      // If company, attach company fields
      if (form.role === 'company') {
        payload.companyName = form.companyName;
        payload.fiscalId = form.fiscalId;
        payload.domain = form.domain;
      }

      await api.post('/auth/register', payload);
      toast.show('Utilisateur créé', 'success');
      onSuccess && onSuccess();
    } catch (err) {
      console.error('Create user failed', err);
      // surface validation errors if present
      const serverErr = err.response?.data;
      if (serverErr?.errors) {
        toast.show(serverErr.errors.map(e => e.msg).join('; '), 'error');
      } else {
        toast.show(serverErr?.error || 'Échec de la création', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Ajouter un utilisateur</h3>
          <button onClick={onClose} className="text-gray-500">X</button>
        </div>

        <div className="space-y-3">
          <input className="input-field" placeholder="Prénom" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          <input className="input-field" placeholder="Nom" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          <input className="input-field" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input-field" placeholder="Mot de passe" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select className="input-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="student">Étudiant</option>
            <option value="company">Entreprise</option>
            <option value="trainer">Formateur</option>
          </select>

          {form.role === 'company' && (
            <div className="space-y-2">
              <input className="input-field" placeholder="Nom de la société" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              <input className="input-field" placeholder="Identifiant fiscal" value={form.fiscalId} onChange={(e) => setForm({ ...form, fiscalId: e.target.value })} />
              <input className="input-field" placeholder="Domaine" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} />
            </div>
          )}

          <div className="flex justify-end gap-2 mt-4">
            <button className="btn-secondary" onClick={onClose}>Annuler</button>
            <button className="btn-primary" onClick={handleCreate} disabled={loading}>{loading ? '...' : 'Créer'}</button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Tender Form Modal ---------------- */
const TenderFormModal = ({ tender, categories, onClose, onSuccess }) => {
  const [formData, setFormData] = useState(tender || {
    title: '',
    description: '',
    category_id: '',
    location: '',
    deadline: '',
    status: 'active'
  });
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...formData,
        category_id: formData.category_id ? Number(formData.category_id) : null,
      };

      if (tender) {
        await tendersAPI.update(tender.id, payload);
      } else {
        await tendersAPI.create(payload);
      }
      onSuccess();
    } catch (error) {
      console.error('Form submission error:', error);
      const errorMsg = error.response?.data?.detail || error.response?.data?.error || "Échec de l'opération";
      toast.show(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {tender ? 'Modifier' : 'Créer'} un Appel d'Offre
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Titre *</label>
            <input
              type="text"
              required
              className="input-field"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Catégorie *</label>
              <select
                required
                className="input-field"
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
              >
                <option value="">Sélectionner</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Localisation *</label>
              <input
                type="text"
                required
                className="input-field"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Date Limite *</label>
              <input
                type="date"
                required
                className="input-field"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Statut</label>
              <select
                className="input-field"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="active">Actif</option>
                <option value="closed">Fermé</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <textarea
              rows={5}
              className="input-field"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              {loading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminDashboard;
