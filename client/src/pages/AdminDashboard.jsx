import { useState, useEffect } from 'react';
import api, { trainingsAPI, tendersAPI, trainersAPI, adminAPI, contentAPI, BASE_URL } from '../services/api';
import { useTrainings } from '../context/TrainingsContext';
import TrainerProfileModal from '../components/TrainerProfileModal';
import EditUserRoleModal from '../components/EditUserRoleModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';
import SearchableSelect from '../components/SearchableSelect';
import PaymentsTab from '../components/PaymentsTab';
import CategoriesTab from '../components/CategoriesTab';
import LogoManager from '../components/LogoManager';
import AdminMessages from './AdminMessages';
import PasswordInput from '../components/PasswordInput';
import {
  CheckCircle,
  XCircle,
  Ban,
  Unlock,
  Trash2,
  UserCog,
  RotateCcw,
  RefreshCw
} from 'lucide-react';

const AdminDashboard = () => {
  const { user: currentUser } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('users');
  const [rneCompanies, setRneCompanies] = useState([]);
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
  const [quotationRequests, setQuotationRequests] = useState([]);
  const [quotationRequestsPage, setQuotationRequestsPage] = useState(1);
  const [quotationRequestsLimit] = useState(20);
  const [quotationRequestsTotalPages, setQuotationRequestsTotalPages] = useState(1);
  const [quotationRequestsSearch, setQuotationRequestsSearch] = useState('');
  const [quotationRequestsStatus, setQuotationRequestsStatus] = useState('');
  const [quotationStats, setQuotationStats] = useState(null);
  const [trainerPage, setTrainerPage] = useState(1);
  const [trainerLimit] = useState(12);
  const [trainerTotalPages, setTrainerTotalPages] = useState(1);
  const [trainerSearch, setTrainerSearch] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [selectedTrainerReviews, setSelectedTrainerReviews] = useState([]);
  const [showTrainerModal, setShowTrainerModal] = useState(false);
  const [tenders, setTenders] = useState([]);
  const [students, setStudents] = useState([]);
  const [studentsPage, setStudentsPage] = useState(1);
  const [studentsTotalPages, setStudentsTotalPages] = useState(1);
  const [studentsSearch, setStudentsSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [tenderCategories, setTenderCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editingTender, setEditingTender] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreateTenderModal, setShowCreateTenderModal] = useState(false);
  const [editingUserRole, setEditingUserRole] = useState(null);
  const [contentSections, setContentSections] = useState([]);
  const [editingSection, setEditingSection] = useState(null);

  // Formation Orders state
  const [formationOrders, setFormationOrders] = useState([]);
  const [formationOrdersPage, setFormationOrdersPage] = useState(1);
  const [formationOrdersLimit] = useState(20);
  const [formationOrdersTotalPages, setFormationOrdersTotalPages] = useState(1);
  const [formationOrdersSearch, setFormationOrdersSearch] = useState('');
  const [formationOrdersStatus, setFormationOrdersStatus] = useState('');
  const [formationOrdersStats, setFormationOrdersStats] = useState(null);

  // per-row loading for users actions
  const [rowLoadingId, setRowLoadingId] = useState(null);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
    else if (activeTab === 'trainings') fetchTrainings();
    else if (activeTab === 'tenders') fetchTenders();
    else if (activeTab === 'trainers') fetchTrainersPage(1, '');
    else if (activeTab === 'orders') fetchOrders();
    else if (activeTab === 'quotation-requests') fetchQuotationRequests();
    else if (activeTab === 'content') fetchContent();
    else if (activeTab === 'settings') fetchSettings();
    else if (activeTab === 'rne') fetchRneCompanies();
    else if (activeTab === 'students') fetchStudents();
    else if (activeTab === 'formation-orders') fetchFormationOrders();

    // Always fetch all trainers for the dropdown
    fetchAllTrainers();
  }, [activeTab]);

  /* ---------------- Settings ---------------- */
  const [globalPremiumEnabled, setGlobalPremiumEnabled] = useState(true);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getSettings();
      // Default to true if key missing
      const val = data.settings?.global_premium_enabled;
      setGlobalPremiumEnabled(val !== undefined ? val : true);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      toast.show('Échec du chargement des paramètres', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleGlobalPremium = async () => {
    try {
      const newValue = !globalPremiumEnabled;
      // Optimistic update
      setGlobalPremiumEnabled(newValue);
      await adminAPI.updateSettings('global_premium_enabled', newValue);
      toast.show(newValue ? 'Mode Premium Global ACTIVÉ' : 'Mode Premium Global DÉSACTIVÉ (Accès gratuit pour tous)', 'success');
    } catch (error) {
      console.error('Failed to update setting:', error);
      setGlobalPremiumEnabled(!globalPremiumEnabled); // Revert
      toast.show('Échec de la mise à jour', 'error');
    }
  };

  const fetchAllTrainers = async () => {
    try {
      // Fetch a large number of trainers to populate the dropdown
      // Ideally this should be a dedicated endpoint for dropdowns, but this works for now
      const { data } = await trainersAPI.getAll({ limit: 100 });
      setTrainers(data.trainers || []);
    } catch (error) {
      console.error('Failed to fetch trainers:', error);
    }
  };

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

  useEffect(() => {
    const t = setTimeout(() => fetchUsersPage(1, usersSearch, usersRoleFilter, usersStatusFilter), 350);
    return () => clearTimeout(t);
  }, [usersSearch, usersRoleFilter, usersStatusFilter]);

  /* ---------------- Students ---------------- */
  const fetchStudents = async () => {
    await fetchStudentsPage(1, studentsSearch);
  };

  const fetchStudentsPage = async (page = 1, search = '') => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (search) params.search = search;

      const { data } = await adminAPI.listStudents(params);
      setStudents(data.students || []);
      const pagination = data.pagination || { page: 1, totalPages: 1 };
      setStudentsPage(pagination.page || 1);
      setStudentsTotalPages(pagination.totalPages || 1);
    } catch (error) {
      console.error('Failed to fetch students:', error);
      toast.show('Échec du chargement des étudiants', 'error');
    } finally {
      setLoading(false);
    }
  };

  // debounce search for students
  useEffect(() => {
    if (activeTab === 'students') {
      const t = setTimeout(() => fetchStudentsPage(1, studentsSearch), 350);
      return () => clearTimeout(t);
    }
  }, [studentsSearch, activeTab]);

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
      toast.show('Utilisateur supprimé avec succès', 'success');
    } catch (e) {
      console.error(e);
      const errorMsg = e.response?.data?.details || e.response?.data?.error || 'Échec de la suppression';
      const technicalDetails = e.response?.data?.table ? ` (Table: ${e.response.data.table})` : '';
      alert(`Erreur: ${errorMsg}${technicalDetails}`); // Use alert for critical errors to ensure visibility
      toast.show(errorMsg, 'error');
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

  const handleToggleFeatured = async (training) => {
    try {
      // Optimistic update
      const updatedTrainings = trainings.map(t =>
        t.id === training.id ? { ...t, is_featured: !t.is_featured } : t
      );
      setTrainings(updatedTrainings);
      setSyncedTrainings(updatedTrainings);

      await trainingsAPI.update(training.id, { is_featured: !training.is_featured });
      toast.show(training.is_featured ? 'Retiré des vedettes' : 'Mis en vedette', 'success');
    } catch (error) {
      console.error('Failed to toggle featured:', error);
      toast.show('Erreur lors de la mise à jour', 'error');
      fetchTrainings(); // Revert on error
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
    const headers = ['id', 'first_name', 'last_name', 'email', 'phone', 'role', 'is_approved', 'created_at'];
    const rows = users.map(u => [u.id, u.first_name || '', u.last_name || '', u.email || '', u.phone || '', u.role || '', u.is_approved || false, u.created_at || '']);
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
    if (!confirm('Marquer cette commande comme payée et validée ?')) return;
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

  /* Quotation Requests */
  const fetchQuotationRequests = async (page = 1, search = '', status = '') => {
    setLoading(true);
    try {
      const params = { page, limit: quotationRequestsLimit };
      if (search) params.search = search;
      if (status) params.status = status;

      const { data } = await adminAPI.listQuotationRequests(params);
      setQuotationRequests(data.quotationRequests || []);
      const pagination = data.pagination || { page: 1, totalPages: 1 };
      setQuotationRequestsPage(pagination.page || 1);
      setQuotationRequestsTotalPages(pagination.totalPages || 1);

      // Fetch stats
      const statsData = await adminAPI.getQuotationStats();
      setQuotationStats(statsData.data);
    } catch (error) {
      console.error('Failed to fetch quotation requests:', error);
      toast.show('Échec du chargement des demandes de devis', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleQuotationStatusChange = async (id, newStatus) => {
    if (!confirm(`Êtes-vous sûr de vouloir changer le statut à "${newStatus}"?`)) return;
    try {
      setRowLoadingId(id);
      await adminAPI.updateQuotationStatus(id, newStatus);
      toast.show('Statut mis à jour avec succès', 'success');
      await fetchQuotationRequests(quotationRequestsPage, quotationRequestsSearch, quotationRequestsStatus);
    } catch (error) {
      console.error('Failed to update quotation status:', error);
      toast.show('Échec de la mise à jour', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  /* ---------------- Content Management ---------------- */
  const fetchContent = async () => {
    setLoading(true);
    try {
      const { data } = await contentAPI.getLandingPage();
      setContentSections(data.sections || []);
    } catch (error) {
      console.error('Failed to fetch content:', error);
      toast.show('Échec du chargement du contenu', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleContentUpdate = async (e) => {
    e.preventDefault();
    if (!editingSection) return;

    try {
      setLoading(true);
      await contentAPI.updateSection(editingSection.section_key, editingSection);
      toast.show('Section mise à jour avec succès', 'success');
      setEditingSection(null);
      fetchContent();
    } catch (error) {
      console.error('Failed to update section:', error);
      toast.show('Échec de la mise à jour', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.show('L\'image ne doit pas dépasser 5MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const { data } = await contentAPI.uploadImage(reader.result);
        setEditingSection(prev => ({ ...prev, image_url: data.url }));
      } catch (error) {
        console.error('Failed to upload image:', error);
        toast.show('Échec du téléchargement de l\'image', 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      toast.show('La vidéo ne doit pas dépasser 50MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        setLoading(true);
        const { data } = await contentAPI.uploadVideo(reader.result);
        setEditingSection(prev => ({ ...prev, video_url: data.url }));
      } catch (error) {
        console.error('Failed to upload video:', error);
        toast.show('Échec du téléchargement de la vidéo', 'error');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const onBlockUser = async (user) => {
    if (!confirm(`Voulez-vous bloquer ${user.first_name} ${user.last_name} ?`)) return;
    try {
      setRowLoadingId(user.id);
      await adminAPI.blockUser(user.id);
      toast.show('Utilisateur bloqué', 'success');
      await fetchUsersPage(usersPage, usersSearch, usersRoleFilter, usersStatusFilter);
    } catch (e) {
      console.error(e);
      toast.show('Échec du blocage', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  const onUnblockUser = async (user) => {
    if (!confirm(`Voulez-vous débloquer ${user.first_name} ${user.last_name} ?`)) return;
    try {
      setRowLoadingId(user.id);
      await adminAPI.unblockUser(user.id);
      toast.show('Utilisateur débloqué', 'success');
      await fetchUsersPage(usersPage, usersSearch, usersRoleFilter, usersStatusFilter);
    } catch (e) {
      console.error(e);
      toast.show('Échec du déblocage', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  /* -------------------- RNE -------------------- */
  const fetchRneCompanies = async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.listCompanyMatricules();
      setRneCompanies(data.companies || []);
    } catch (error) {
      console.error('Failed to fetch RNE companies:', error);
      toast.show('Échec du chargement des matricules RNE', 'error');
    } finally {
      setLoading(false);
    }
  };

  /* -------------------- FORMATION ORDERS -------------------- */
  const fetchFormationOrders = async (page = 1, search = '', status = '') => {
    setLoading(true);
    try {
      const params = { page, limit: formationOrdersLimit };
      if (search) params.search = search;
      if (status) params.status = status;

      const { data } = await adminAPI.listFormationOrders(params);
      setFormationOrders(data.orders || []);
      const pagination = data.pagination || { page: 1, totalPages: 1 };
      setFormationOrdersPage(pagination.page || 1);
      setFormationOrdersTotalPages(pagination.totalPages || 1);

      // Fetch stats
      const statsData = await adminAPI.getFormationOrderStats();
      setFormationOrdersStats(statsData.data);
    } catch (error) {
      console.error('Failed to fetch formation orders:', error);
      toast.show('Échec du chargement des commandes formations', 'error');
    } finally {
      setLoading(false);
    }
  };

  const onActivateFormationOrder = async (orderId) => {
    if (!confirm('Confirmer le paiement et activer cette formation ?')) return;
    try {
      setRowLoadingId(orderId);
      await adminAPI.activateFormationOrder(orderId);
      toast.show('Formation activée avec succès', 'success');
      await fetchFormationOrders(formationOrdersPage, formationOrdersSearch, formationOrdersStatus);
    } catch (err) {
      console.error('Activate formation order error:', err);
      toast.show(err.response?.data?.error || 'Erreur lors de l\'activation', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  const onCancelFormationOrder = async (orderId) => {
    if (!confirm('Êtes-vous sûr de vouloir annuler cette commande ?')) return;
    try {
      setRowLoadingId(orderId);
      await adminAPI.cancelFormationOrder(orderId);
      toast.show('Commande annulée', 'success');
      await fetchFormationOrders(formationOrdersPage, formationOrdersSearch, formationOrdersStatus);
    } catch (err) {
      console.error('Cancel formation order error:', err);
      toast.show(err.response?.data?.error || 'Erreur lors de l\'annulation', 'error');
    } finally {
      setRowLoadingId(null);
    }
  };

  // Debounce search for formation orders
  useEffect(() => {
    if (activeTab === 'formation-orders') {
      const t = setTimeout(() => fetchFormationOrders(1, formationOrdersSearch, formationOrdersStatus), 350);
      return () => clearTimeout(t);
    }
  }, [formationOrdersSearch, formationOrdersStatus, activeTab]);

  const allTabs = [
    { id: 'users', label: 'Utilisateurs', icon: '👥', desc: 'Gérer les utilisateurs' },
    { id: 'messages', label: 'Messages', icon: '💬', desc: 'Suivi des discussions' },
    { id: 'trainers', label: 'Formateurs', icon: '👨‍🏫', desc: 'Gérer les formateurs' },
    { id: 'rne', label: 'Entreprise RNE Matricule', icon: '🏢', desc: 'Consulter les matricules' },
    { id: 'students', label: 'Etudiant/Stagiaires', icon: '🎓', desc: 'Gérer les étudiants' },
    { id: 'trainings', label: 'Formations', icon: '📚', desc: 'Gérer les formations', adminOnly: true },
    { id: 'tenders', label: "Appels d'Offres", icon: '📋', desc: 'Gérer les appels', adminOnly: true },
    { id: 'payments', label: 'Paiements', icon: '💳', desc: 'Suivi des paiements', adminOnly: true },
    { id: 'orders', label: 'Commandes', icon: '🧾', desc: 'Commandes virement', adminOnly: true },
    { id: 'formation-orders', label: 'Formations Paiement', icon: '🎓', desc: 'Paiements formations', adminOnly: true },
    { id: 'quotation-requests', label: 'Demandes de Devis', icon: '📄', desc: 'Suivi des demandes de devis', adminOnly: true },
    { id: 'categories', label: 'Catégories', icon: '🏷️', desc: 'Gérer les catégories', adminOnly: true },
    { id: 'stats', label: 'Statistiques', icon: '📊', desc: 'Vue d\'ensemble', adminOnly: true },
    { id: 'content', label: 'Contenu', icon: '🖼️', desc: 'Page d\'accueil', adminOnly: true },
    { id: 'settings', label: 'Paramètres', icon: '⚙️', desc: 'Configuration', adminOnly: true }
  ];

  const tabs = allTabs.filter(tab => !tab.adminOnly || currentUser?.role === 'admin');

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

      {/* Main Content with Sidebar */}
      <div className="flex relative">
        {/* Mobile Toggle Button */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="lg:hidden fixed top-4 left-4 z-50 bg-slate-800 text-white p-3 rounded-lg shadow-lg"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {sidebarOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        {/* Left Sidebar Navigation */}
        <aside className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:sticky top-0 left-0 w-64 bg-white shadow-lg min-h-screen z-40 transition-transform duration-300`}>
          <nav className="py-6">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  // Close sidebar on mobile after selection
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
                className={`w-full px-6 py-4 flex items-center gap-4 transition-all ${activeTab === tab.id
                  ? 'bg-gradient-to-r from-slate-800 to-slate-700 text-white border-l-4 border-blue-500'
                  : 'text-slate-700 hover:bg-slate-50 border-l-4 border-transparent hover:border-slate-300'
                  }`}
              >
                <span className="text-2xl">{tab.icon}</span>
                <div className="text-left flex-1">
                  <div className={`text-sm font-semibold ${activeTab === tab.id ? 'text-white' : 'text-slate-900'}`}>
                    {tab.label}
                  </div>
                  <div className={`text-xs ${activeTab === tab.id ? 'text-slate-300' : 'text-slate-500'}`}>
                    {tab.desc}
                  </div>
                </div>
              </button>
            ))}
          </nav>
        </aside>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div
            className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
            onClick={() => setSidebarOpen(false)}
          ></div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 px-4 lg:px-8 py-12 w-full lg:w-auto">
          {/* Tab Content Container */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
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
                            <th className="px-4 py-3 text-left text-sm font-semibold">Téléphone</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Rôle</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Statut</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {users.map(user => (
                            <tr key={user.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm">{user.id}</td>
                              <td className="px-4 py-3 text-sm">{user.first_name} {user.last_name}</td>
                              <td className="px-4 py-3 text-sm">{user.email}</td>
                              <td className="px-4 py-3 text-sm">{user.phone || '-'}</td>
                              <td className="px-4 py-3 text-sm">
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                                  {user.role}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm">
                                {statusPill(user.approval_status, user.is_approved)}
                                {user.is_blocked && (
                                  <span className="ml-2 px-2 py-1 rounded text-xs bg-red-600 text-white font-bold shadow-sm">
                                    BLOQUÉ
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-sm">
                                <div className="flex gap-3 items-center flex-wrap">
                                  {/* Block/Unblock Toggles */}
                                  {!(currentUser?.role === 'moderator' && user.role === 'admin') && (
                                    <button
                                      className={`p-2 rounded-lg border-2 transition-all duration-200 ${user.is_blocked
                                        ? 'border-emerald-100 text-emerald-600 hover:bg-emerald-50 bg-white shadow-sm'
                                        : 'border-red-100 text-red-600 hover:bg-red-50 bg-white shadow-sm'
                                        }`}
                                      disabled={rowLoadingId === user.id}
                                      onClick={() => user.is_blocked ? onUnblockUser(user) : onBlockUser(user)}
                                      title={user.is_blocked ? 'Débloquer' : 'Bloquer'}
                                    >
                                      {user.is_blocked ? <Unlock size={18} /> : <Ban size={18} />}
                                    </button>
                                  )}

                                  {/* Edit Role Button */}
                                  {currentUser?.role === 'admin' && (
                                    <button
                                      className="p-2 text-blue-600 hover:text-blue-700 disabled:opacity-50 rounded-lg hover:bg-blue-50 bg-white border border-blue-100 shadow-sm transition-all"
                                      disabled={rowLoadingId === user.id}
                                      onClick={() => onEditUserRole(user)}
                                      title="Changer le rôle"
                                    >
                                      <UserCog size={18} />
                                    </button>
                                  )}

                                  {/* Approval Status Logic */}
                                  {(user.approval_status === 'approved' || user.is_approved) ? (
                                    <>
                                      {!(currentUser?.role === 'moderator' && user.role === 'admin') && (
                                        <>
                                          <button
                                            className="p-2 text-amber-600 hover:text-amber-700 disabled:opacity-50 rounded-lg hover:bg-amber-50 bg-white border border-amber-100 shadow-sm transition-all"
                                            disabled={rowLoadingId === user.id}
                                            onClick={() => onUnapproveToPending(user.id)}
                                            title="Mettre en attente"
                                          >
                                            <RotateCcw size={18} />
                                          </button>
                                          <button
                                            className="p-2 text-red-600 hover:text-red-700 disabled:opacity-50 rounded-lg hover:bg-red-50 bg-white border border-red-100 shadow-sm transition-all"
                                            disabled={rowLoadingId === user.id}
                                            onClick={() => onRejectSoft(user.id)}
                                            title="Rejeter"
                                          >
                                            <XCircle size={18} />
                                          </button>
                                        </>
                                      )}
                                    </>
                                  ) : user.approval_status === 'rejected' ? (
                                    <>
                                      {!(currentUser?.role === 'moderator' && user.role === 'admin') && (
                                        <button
                                          className="p-2 text-emerald-600 hover:text-emerald-700 disabled:opacity-50 rounded-lg hover:bg-emerald-50 bg-white border border-emerald-100 shadow-sm transition-all"
                                          disabled={rowLoadingId === user.id}
                                          onClick={() => onApprove(user.id)}
                                          title="Ré-approuver"
                                        >
                                          <CheckCircle size={18} />
                                        </button>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      {!(currentUser?.role === 'moderator' && user.role === 'admin') && (
                                        <>
                                          <button
                                            className="p-2 text-emerald-600 hover:text-emerald-700 disabled:opacity-50 rounded-lg hover:bg-emerald-50 bg-white border border-emerald-100 shadow-sm transition-all"
                                            disabled={rowLoadingId === user.id}
                                            onClick={() => onApprove(user.id)}
                                            title="Approuver"
                                          >
                                            <CheckCircle size={18} />
                                          </button>
                                          <button
                                            className="p-2 text-red-600 hover:text-red-700 disabled:opacity-50 rounded-lg hover:bg-red-50 bg-white border border-red-100 shadow-sm transition-all"
                                            disabled={rowLoadingId === user.id}
                                            onClick={() => onRejectSoft(user.id)}
                                            title="Rejeter"
                                          >
                                            <XCircle size={18} />
                                          </button>
                                        </>
                                      )}
                                    </>
                                  )}

                                  {/* Universal Delete Button */}
                                  {currentUser?.role === 'admin' && (
                                    <button
                                      className="p-2 text-red-600 hover:text-white hover:bg-red-600 disabled:opacity-50 rounded-lg bg-white border border-red-200 shadow-sm transition-all"
                                      disabled={rowLoadingId === user.id}
                                      onClick={() => onDeleteUser(user.id)}
                                      title="Supprimer définitivement"
                                    >
                                      <Trash2 size={18} />
                                    </button>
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
                                onClick={() => handleToggleFeatured(training)}
                                className={`px-3 py-1 rounded text-sm flex items-center gap-1 transition-colors ${training.is_featured ? 'bg-purple-100 text-purple-700 hover:bg-purple-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                title={training.is_featured ? "Retirer de la vedette" : "Mettre en vedette"}
                              >
                                {training.is_featured ? '⭐ En vedette' : '☆ Mettre en vedette'}
                              </button>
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
                      trainers={trainers} // Pass trainers list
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
                              <div className="flex gap-2 ml-4 flex-wrap">
                                <button
                                  className="btn-secondary text-sm"
                                  onClick={() => openTrainerProfile(trainer)}
                                >
                                  Voir Profil
                                </button>
                                {currentUser?.role === 'admin' && (
                                  <button
                                    className={`px-3 py-1 rounded text-sm flex items-center gap-1 transition-colors ${trainer.is_featured
                                      ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                      }`}
                                    onClick={async () => {
                                      try {
                                        setRowLoadingId(trainer.id);
                                        const res = await trainersAPI.toggleFeatured(trainer.id);
                                        toast.show(res.data.message || 'Statut mis à jour', 'success');
                                        fetchTrainersPage(trainerPage, trainerSearch);
                                      } catch (e) {
                                        console.error(e);
                                        toast.show('Erreur lors de la mise à jour', 'error');
                                      } finally {
                                        setRowLoadingId(null);
                                      }
                                    }}
                                    disabled={rowLoadingId === trainer.id}
                                    title={trainer.is_featured ? "Retirer de la vedette" : "Mettre en vedette"}
                                  >
                                    {trainer.is_featured ? '⭐ En vedette' : '☆ Mettre en vedette'}
                                  </button>
                                )}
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
                                {currentUser?.role === 'admin' && (
                                  <button
                                    className="px-3 py-1 rounded bg-red-100 text-red-700 text-sm"
                                    onClick={() => onDeleteTrainer(trainer)}
                                    disabled={rowLoadingId === trainer.user_id}
                                  >
                                    {rowLoadingId === trainer.user_id ? '...' : 'Supprimer'}
                                  </button>
                                )}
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


              {/* Messages Tab */}
              {activeTab === 'messages' && (
                <AdminMessages />
              )}

              {/* RNE Tab */}
              {activeTab === 'rne' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold">Entreprise RNE Matricule</h2>
                    <button className="btn-secondary" onClick={fetchRneCompanies}>Actualiser</button>
                  </div>

                  {loading ? (
                    <div className="text-center py-12">Chargement...</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Nom de la société</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Matricule (Fiscal ID)</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Email</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Téléphone</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Inscrit le</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {rneCompanies.length === 0 ? (
                            <tr><td className="px-4 py-6 text-center" colSpan={6}>Aucune entreprise trouvée.</td></tr>
                          ) : rneCompanies.map(company => (
                            <tr key={company.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm font-medium">{company.company_name}</td>
                              <td className="px-4 py-3 text-sm">
                                <span className="font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                  {company.fiscal_id}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm">{company.email_1 || '-'}</td>
                              <td className="px-4 py-3 text-sm">{company.phone_1 || '-'}</td>
                              <td className="px-4 py-3 text-sm">{new Date(company.created_at).toLocaleDateString('fr-FR')}</td>
                              <td className="px-4 py-3 text-sm">
                                <button
                                  className="text-blue-600 hover:text-blue-700 text-xs font-semibold flex items-center gap-1"
                                  onClick={() => {
                                    navigator.clipboard.writeText(company.fiscal_id);
                                    toast.show('Matricule copié !', 'success');
                                  }}
                                >
                                  📋 Copier
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Students Tab */}
              {activeTab === 'students' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold">Gestion des Étudiants/Stagiaires</h2>
                    <button className="btn-secondary" onClick={fetchStudents}>Actualiser</button>
                  </div>

                  <div className="mb-4">
                    <input
                      type="text"
                      placeholder="Rechercher par nom ou email..."
                      className="input-field w-full"
                      value={studentsSearch}
                      onChange={(e) => setStudentsSearch(e.target.value)}
                    />
                  </div>

                  {loading ? (
                    <div className="text-center py-12">Chargement...</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Nom Complet</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Email</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Téléphone</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Formations Enregistrées</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Inscrit le</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {students.length === 0 ? (
                            <tr><td className="px-4 py-6 text-center text-slate-500" colSpan={5}>Aucun étudiant trouvé.</td></tr>
                          ) : students.map(student => (
                            <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                              <td className="px-4 py-3 text-sm font-medium text-slate-900">{student.first_name} {student.last_name}</td>
                              <td className="px-4 py-3 text-sm text-slate-600">{student.email}</td>
                              <td className="px-4 py-3 text-sm text-slate-600">{student.phone || '-'}</td>
                              <td className="px-4 py-3 text-sm">
                                {student.registered_formations === 'N/A' ? (
                                  <span className="text-slate-400 italic">Aucune formation enregistrée</span>
                                ) : (
                                  <span className="text-slate-700">{student.registered_formations}</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-sm text-slate-500">
                                {new Date(student.created_at).toLocaleDateString('fr-FR')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination for students */}
                  {studentsTotalPages > 1 && (
                    <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
                      <div className="text-sm text-slate-500">
                        Page {studentsPage} sur {studentsTotalPages}
                      </div>
                      <div className="flex gap-2">
                        <button
                          className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          onClick={() => fetchStudentsPage(studentsPage - 1, studentsSearch)}
                          disabled={studentsPage <= 1}
                        >Précédent</button>
                        <button
                          className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          onClick={() => fetchStudentsPage(studentsPage + 1, studentsSearch)}
                          disabled={studentsPage >= studentsTotalPages}
                        >Suivant</button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Categories Tab */}
              {activeTab === 'categories' && (
                <CategoriesTab />
              )}

              {/* Payments Tab */}
              {
                activeTab === 'payments' && (
                  <PaymentsTab />
                )
              }

              {/* Orders Tab */}
              {
                activeTab === 'orders' && (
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
                              <th className="px-4 py-3 text-left text-sm font-semibold">Méthode</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Montant</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Statut</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Créée le</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {orders.length === 0 ? (
                              <tr><td className="px-4 py-6 text-center" colSpan={9}>Aucune commande trouvée.</td></tr>
                            ) : orders.map(order => (
                              <tr key={order.id} className="hover:bg-gray-50">
                                <td className="px-4 py-3 text-sm">{order.id}</td>
                                <td className="px-4 py-3 text-sm">{order.company_name || order.company?.name || order.company_domain || '—'}</td>
                                <td className="px-4 py-3 text-sm">{order.order_reference}</td>
                                <td className="px-4 py-3 text-sm">{order.pack_name}</td>
                                <td className="px-4 py-3 text-sm">
                                  {order.payment_method === 'carte' ?
                                    <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs">Carte</span> :
                                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">Virement</span>
                                  }
                                </td>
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
                )
              }

              {/* Quotation Requests Tab */}
              {
                activeTab === 'quotation-requests' && (
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h2 className="text-2xl font-semibold">Demandes de Devis</h2>
                        {quotationStats && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                            <div className="bg-blue-50 p-3 rounded">
                              <p className="text-xs text-gray-600">Total</p>
                              <p className="text-xl font-bold text-blue-600">{quotationStats.total_requests || 0}</p>
                            </div>
                            <div className="bg-yellow-50 p-3 rounded">
                              <p className="text-xs text-gray-600">En attente</p>
                              <p className="text-xl font-bold text-yellow-600">{quotationStats.pending_count || 0}</p>
                            </div>
                            <div className="bg-green-50 p-3 rounded">
                              <p className="text-xs text-gray-600">Acceptées</p>
                              <p className="text-xl font-bold text-green-600">{quotationStats.accepted_count || 0}</p>
                            </div>
                            <div className="bg-red-50 p-3 rounded">
                              <p className="text-xs text-gray-600">Rejetées</p>
                              <p className="text-xl font-bold text-red-600">{quotationStats.rejected_count || 0}</p>
                            </div>
                          </div>
                        )}
                      </div>
                      <button className="btn-secondary" onClick={() => fetchQuotationRequests(1, quotationRequestsSearch, quotationRequestsStatus)}>Actualiser</button>
                    </div>

                    <div className="mb-6 flex gap-4 flex-wrap">
                      <input
                        type="text"
                        placeholder="Rechercher par email ou nom..."
                        className="flex-1 px-4 py-2 border rounded"
                        value={quotationRequestsSearch}
                        onChange={(e) => {
                          setQuotationRequestsSearch(e.target.value);
                          setQuotationRequestsPage(1);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') fetchQuotationRequests(1, e.target.value, quotationRequestsStatus);
                        }}
                      />
                      <select
                        className="px-4 py-2 border rounded"
                        value={quotationRequestsStatus}
                        onChange={(e) => {
                          setQuotationRequestsStatus(e.target.value);
                          setQuotationRequestsPage(1);
                          fetchQuotationRequests(1, quotationRequestsSearch, e.target.value);
                        }}
                      >
                        <option value="">Tous les statuts</option>
                        <option value="pending">En attente</option>
                        <option value="accepted">Acceptée</option>
                        <option value="rejected">Rejetée</option>
                      </select>
                    </div>

                    {loading ? (
                      <div className="text-center py-12">Chargement...</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Email</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Nom</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Formation</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Participants</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Total (DT)</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Statut</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
                              <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {quotationRequests.length === 0 ? (
                              <tr><td className="px-4 py-6 text-center" colSpan={8}>Aucune demande de devis trouvée.</td></tr>
                            ) : quotationRequests.map(req => (
                              <tr key={req.id} className="hover:bg-gray-50">
                                <td className="px-4 py-3 text-sm">{req.user_email}</td>
                                <td className="px-4 py-3 text-sm">{req.user_first_name} {req.user_last_name}</td>
                                <td className="px-4 py-3 text-sm">{req.training_title}</td>
                                <td className="px-4 py-3 text-sm">{req.num_participants}</td>
                                <td className="px-4 py-3 text-sm font-semibold">{req.total}</td>
                                <td className="px-4 py-3 text-sm">
                                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${req.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                    req.status === 'accepted' ? 'bg-green-100 text-green-800' :
                                      'bg-red-100 text-red-800'
                                    }`}>
                                    {req.status === 'pending' ? 'En attente' : req.status === 'accepted' ? 'Acceptée' : 'Rejetée'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm">{new Date(req.created_at).toLocaleString('fr-FR')}</td>
                                <td className="px-4 py-3 text-sm">
                                  <div className="flex gap-2">
                                    {req.status === 'pending' && (
                                      <>
                                        <button
                                          className="btn-primary text-xs"
                                          disabled={rowLoadingId === req.id}
                                          onClick={() => handleQuotationStatusChange(req.id, 'accepted')}
                                        >
                                          {rowLoadingId === req.id ? '...' : 'Accepter'}
                                        </button>
                                        <button
                                          className="btn-danger text-xs"
                                          disabled={rowLoadingId === req.id}
                                          onClick={() => handleQuotationStatusChange(req.id, 'rejected')}
                                        >
                                          Rejeter
                                        </button>
                                      </>
                                    )}
                                    {req.status !== 'pending' && (
                                      <button
                                        className="btn-secondary text-xs"
                                        disabled={rowLoadingId === req.id}
                                        onClick={() => handleQuotationStatusChange(req.id, 'pending')}
                                      >
                                        Réinitialiser
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {quotationRequestsTotalPages > 1 && (
                      <div className="mt-6 flex justify-between items-center">
                        <button
                          className="btn-secondary"
                          disabled={quotationRequestsPage === 1}
                          onClick={() => {
                            setQuotationRequestsPage(quotationRequestsPage - 1);
                            fetchQuotationRequests(quotationRequestsPage - 1, quotationRequestsSearch, quotationRequestsStatus);
                          }}
                        >
                          Précédent
                        </button>
                        <span className="text-sm">Page {quotationRequestsPage} sur {quotationRequestsTotalPages}</span>
                        <button
                          className="btn-secondary"
                          disabled={quotationRequestsPage >= quotationRequestsTotalPages}
                          onClick={() => {
                            setQuotationRequestsPage(quotationRequestsPage + 1);
                            fetchQuotationRequests(quotationRequestsPage + 1, quotationRequestsSearch, quotationRequestsStatus);
                          }}
                        >
                          Suivant
                        </button>
                      </div>
                    )}
                  </div>
                )
              }


              {/* Stats Tab */}
              {
                activeTab === 'stats' && (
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
                        <p className="text-sm text-gray-600 mb-1">Comptes Approuvés</p>
                        <p className="text-3xl font-bold text-orange-600">
                          {users.filter(u => u.is_approved).length}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              }

              {/* Content Tab */}
              {
                activeTab === 'content' && (
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-2xl font-semibold">Gestion du Contenu (Page d'Accueil)</h2>
                      <button className="btn-secondary" onClick={fetchContent}>Actualiser</button>
                    </div>

                    <LogoManager />

                    {loading ? (
                      <div className="text-center py-12">Chargement...</div>
                    ) : (
                      <div className="grid gap-6">
                        {contentSections.map(section => (
                          <div key={section.id} className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                            <div className="flex justify-between items-start mb-4">
                              <h3 className="text-xl font-bold text-gray-800">{section.title}</h3>
                              <button
                                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                onClick={() => setEditingSection(section)}
                              >
                                Modifier
                              </button>
                            </div>

                            <div className="grid md:grid-cols-3 gap-6">
                              <div className="md:col-span-1">
                                {section.section_key === 'hero' ? (
                                  section.video_url ? (
                                    <video
                                      src={section.video_url.startsWith('http') ? section.video_url : `${BASE_URL}${section.video_url}`}
                                      className="w-full h-48 object-cover rounded-lg shadow-sm"
                                      muted
                                      loop
                                      autoPlay
                                    />
                                  ) : (
                                    <div className="w-full h-48 bg-gray-200 rounded-lg flex items-center justify-center text-gray-400">
                                      Pas de vidéo
                                    </div>
                                  )
                                ) : section.image_url ? (
                                  <img
                                    src={section.image_url}
                                    alt={section.title}
                                    className="w-full h-48 object-cover rounded-lg shadow-sm"
                                  />
                                ) : (
                                  <div className="w-full h-48 bg-gray-200 rounded-lg flex items-center justify-center text-gray-400">
                                    Pas d'image
                                  </div>
                                )}
                              </div>
                              <div className="md:col-span-2 space-y-3">
                                <div>
                                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Description</span>
                                  <p className="text-gray-700 mt-1">{section.description}</p>
                                </div>
                                <div className="flex gap-4">
                                  <div>
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Bouton</span>
                                    <p className="text-gray-700 mt-1">{section.button_text}</p>
                                  </div>
                                  <div>
                                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Lien</span>
                                    <p className="text-blue-600 mt-1">{section.button_link}</p>
                                  </div>
                                </div>
                                <div>
                                  <span className={`px-2 py-1 rounded text-xs ${section.is_visible ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                    {section.is_visible ? 'Visible' : 'Masqué'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Edit Section Modal */}
                    {editingSection && (
                      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                          <div className="flex justify-between items-center p-6 border-b">
                            <h3 className="text-xl font-bold">Modifier la section</h3>
                            <button onClick={() => setEditingSection(null)} className="text-gray-500 hover:text-gray-700">✕</button>
                          </div>

                          <form onSubmit={handleContentUpdate} className="p-6 space-y-4">
                            <div>
                              <label className="block text-sm font-medium mb-2">Titre</label>
                              <input
                                type="text"
                                className="input-field"
                                value={editingSection.title}
                                onChange={(e) => setEditingSection({ ...editingSection, title: e.target.value })}
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium mb-2">Description</label>
                              <textarea
                                rows={4}
                                className="input-field"
                                value={editingSection.description}
                                onChange={(e) => setEditingSection({ ...editingSection, description: e.target.value })}
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium mb-2">
                                {editingSection.section_key === 'hero' ? 'Vidéo' : 'Image'}
                              </label>
                              <div className="flex items-center gap-4">
                                <input
                                  type="file"
                                  accept={editingSection.section_key === 'hero' ? 'video/*' : 'image/*'}
                                  onChange={editingSection.section_key === 'hero' ? handleVideoUpload : handleImageUpload}
                                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                />
                                {editingSection.section_key === 'hero' ? (
                                  editingSection.video_url && (
                                    <video src={editingSection.video_url.startsWith('http') ? editingSection.video_url : `${BASE_URL}${editingSection.video_url}`} className="h-12 w-12 object-cover rounded" muted />
                                  )
                                ) : (
                                  editingSection.image_url && (
                                    <img src={editingSection.image_url} alt="Preview" className="h-12 w-12 object-cover rounded" />
                                  )
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium mb-2">Texte du bouton</label>
                                <input
                                  type="text"
                                  className="input-field"
                                  value={editingSection.button_text}
                                  onChange={(e) => setEditingSection({ ...editingSection, button_text: e.target.value })}
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium mb-2">Lien du bouton</label>
                                <input
                                  type="text"
                                  className="input-field"
                                  value={editingSection.button_link}
                                  onChange={(e) => setEditingSection({ ...editingSection, button_link: e.target.value })}
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                id="isVisible"
                                checked={editingSection.is_visible}
                                onChange={(e) => setEditingSection({ ...editingSection, is_visible: e.target.checked })}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <label htmlFor="isVisible" className="text-sm font-medium text-gray-700">Section visible</label>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t mt-4">
                              <button
                                type="button"
                                onClick={() => setEditingSection(null)}
                                className="btn-secondary"
                              >
                                Annuler
                              </button>
                              <button
                                type="submit"
                                disabled={loading}
                                className="btn-primary"
                              >
                                {loading ? 'Enregistrement...' : 'Enregistrer'}
                              </button>
                            </div>
                          </form>

                        </div>
                      </div>
                    )}
                  </div>
                )
              }

              {/* Formation Orders Tab */}
              {activeTab === 'formation-orders' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold">Formations Paiement</h2>
                    <button className="btn-secondary" onClick={() => fetchFormationOrders(formationOrdersPage, formationOrdersSearch, formationOrdersStatus)}>Actualiser</button>
                  </div>

                  {/* Stats Cards */}
                  {formationOrdersStats && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                        <p className="text-yellow-600 text-sm font-medium">En attente</p>
                        <p className="text-2xl font-bold text-yellow-700">{formationOrdersStats.pending_count || 0}</p>
                      </div>
                      <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                        <p className="text-green-600 text-sm font-medium">Payées</p>
                        <p className="text-2xl font-bold text-green-700">{formationOrdersStats.paid_count || 0}</p>
                      </div>
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                        <p className="text-blue-600 text-sm font-medium">Revenu Total</p>
                        <p className="text-2xl font-bold text-blue-700">{parseFloat(formationOrdersStats.total_revenue || 0).toFixed(2)} DT</p>
                      </div>
                      <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
                        <p className="text-purple-600 text-sm font-medium">Virements</p>
                        <p className="text-2xl font-bold text-purple-700">{formationOrdersStats.transfer_payments || 0}</p>
                      </div>
                    </div>
                  )}

                  {/* Filters */}
                  <div className="mb-4 flex gap-4">
                    <input
                      type="text"
                      placeholder="Rechercher (email, nom, référence, formation)..."
                      className="input-field flex-1"
                      value={formationOrdersSearch}
                      onChange={(e) => setFormationOrdersSearch(e.target.value)}
                    />
                    <select
                      className="input-field w-48"
                      value={formationOrdersStatus}
                      onChange={(e) => setFormationOrdersStatus(e.target.value)}
                    >
                      <option value="">Tous les statuts</option>
                      <option value="pending">En attente</option>
                      <option value="paid">Payé</option>
                      <option value="cancelled">Annulé</option>
                    </select>
                  </div>

                  {/* Table */}
                  {loading ? (
                    <div className="text-center py-12">Chargement...</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Référence</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Client</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Formation</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Montant</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Méthode</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Statut</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {formationOrders.length === 0 ? (
                            <tr>
                              <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                                Aucune commande trouvée
                              </td>
                            </tr>
                          ) : (
                            formationOrders.map(order => (
                              <tr key={order.id} className="hover:bg-gray-50">
                                <td className="px-4 py-3 text-sm font-mono text-blue-600">{order.order_reference}</td>
                                <td className="px-4 py-3 text-sm">
                                  <div>{order.user_first_name} {order.user_last_name}</div>
                                  <div className="text-xs text-gray-500">{order.user_email}</div>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  <div className="max-w-xs truncate">{order.training_title}</div>
                                </td>
                                <td className="px-4 py-3 text-sm font-semibold">{parseFloat(order.total_amount).toFixed(2)} DT</td>
                                <td className="px-4 py-3 text-sm">
                                  <span className={`px-2 py-1 rounded text-xs ${order.payment_method === 'card' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                                    {order.payment_method === 'card' ? 'Carte' : 'Virement'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  <span className={`px-2 py-1 rounded text-xs font-medium ${order.status === 'paid' ? 'bg-green-100 text-green-700' :
                                    order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                      'bg-red-100 text-red-700'
                                    }`}>
                                    {order.status === 'paid' ? 'Payé' : order.status === 'pending' ? 'En attente' : 'Annulé'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-500">
                                  {new Date(order.created_at).toLocaleDateString('fr-FR')}
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  {order.status === 'pending' && (
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => onActivateFormationOrder(order.id)}
                                        disabled={rowLoadingId === order.id}
                                        className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-50"
                                      >
                                        {rowLoadingId === order.id ? '...' : 'Activer'}
                                      </button>
                                      <button
                                        onClick={() => onCancelFormationOrder(order.id)}
                                        disabled={rowLoadingId === order.id}
                                        className="px-3 py-1 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200 disabled:opacity-50"
                                      >
                                        Annuler
                                      </button>
                                    </div>
                                  )}
                                  {order.status === 'paid' && (
                                    <span className="text-green-600 text-xs">✓ Activé</span>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>

                      {/* Pagination */}
                      {formationOrdersTotalPages > 1 && (
                        <div className="flex justify-center gap-2 mt-4">
                          {Array.from({ length: formationOrdersTotalPages }, (_, i) => i + 1).map(page => (
                            <button
                              key={page}
                              onClick={() => fetchFormationOrders(page, formationOrdersSearch, formationOrdersStatus)}
                              className={`px-3 py-1 rounded ${formationOrdersPage === page ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
                            >
                              {page}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Settings Tab */}
              {activeTab === 'settings' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-semibold">Paramètres de la Plateforme</h2>
                    <button className="btn-secondary" onClick={fetchSettings}>Actualiser</button>
                  </div>

                  <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">Mode Premium Global</h3>
                        <p className="text-sm text-gray-500 mt-1">
                          Si activé (OFF), tous les utilisateurs connectés auront accès illimité (statut Premium).
                        </p>
                      </div>
                      <div className="flex items-center">
                        <span className={`mr-3 text-sm font-medium ${!globalPremiumEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                          {globalPremiumEnabled ? 'Standard (Limité)' : 'Mode Premium (Illimité)'}
                        </span>
                        <button
                          onClick={toggleGlobalPremium}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${!globalPremiumEnabled ? 'bg-green-600' : 'bg-gray-200'}`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${!globalPremiumEnabled ? 'translate-x-6' : 'translate-x-1'}`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Training Form Modal ---------------- */
const TrainingFormModal = ({ training, categories, trainers, onClose, onSuccess }) => {
  const [formData, setFormData] = useState(training ? {
    title: training.title || '',
    description: training.description || '',
    objectives: training.objectives || '',
    pedagogical_objectives: training.pedagogical_objectives || '',
    content: training.content || '',
    methods: training.methods || '',
    methodology: training.methodology || '',
    category_id: training.category_id || '',
    level: training.level || 'beginner',
    type: training.type || 'continue',
    format: training.format || 'online',
    duration_days: training.duration_days || '',
    hours_per_day: training.hours_per_day || '',
    duration_hours: training.duration_hours || '',
    price: training.price || '',
    price_per_day: training.price_per_day || '',
    status: training.status || 'scheduled',
    scheduled_date: training.scheduled_date || '',
    pdf_url: training.pdf_url || '',
    image_url: training.image_url || '',
    trainer_ids: training.trainer_ids || []
  } : {
    title: '',
    description: '',
    objectives: '',
    pedagogical_objectives: '',
    content: '',
    methods: '',
    methodology: '',
    category_id: '',
    level: 'beginner',
    type: 'continue',
    format: 'online',
    duration_days: '',
    hours_per_day: '',
    duration_hours: '',
    price: '',
    price_per_day: '',
    status: 'scheduled',
    scheduled_date: '',
    pdf_url: '',
    image_url: '',
    trainer_ids: []
  });

  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.show('Veuillez sélectionner une image valide', 'error');
        return;
      }
      if (file.size > 500000) {
        toast.show('L\'image doit être inférieure à 500KB', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result;
        setFormData(prev => ({ ...prev, image_url: base64 }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const submitData = {
        ...formData,
        category_id: formData.category_id ? Number(formData.category_id) : null,
        duration_days: Number(formData.duration_days),
        hours_per_day: Number(formData.hours_per_day),
        duration_hours: Number(formData.duration_hours),
        price: Number(formData.price),
        price_per_day: Number(formData.price_per_day)
      };

      if (training) {
        await trainingsAPI.update(training.id, submitData);
        toast.show('Formation mise à jour', 'success');
      } else {
        await trainingsAPI.create(submitData);
        toast.show('Formation créée', 'success');
      }
      onSuccess && onSuccess();
      onClose();
    } catch (error) {
      console.error('Training form error', error);
      toast.show(error.response?.data?.error || 'Erreur', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {training ? 'Modifier' : 'Créer'} une Formation
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Image Upload Input */}
          <div>
            <label className="block text-sm font-medium mb-2">Image de la Formation</label>
            <div className="flex items-center gap-4">
              <input
                type="file"
                accept="image/*"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                onChange={handleImageUpload}
              />
              {formData.image_url && (
                <div className="flex-shrink-0">
                  <img
                    src={formData.image_url}
                    alt="Preview"
                    className="w-16 h-16 object-cover rounded-lg border border-gray-300"
                  />
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">JPG, PNG (Max 500KB). L'image sera optimisée automatiquement.</p>
          </div>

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
              <label className="block text-sm font-medium mb-2">Niveau *</label>
              <select
                required
                className="input-field"
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: e.target.value })}
              >
                <option value="beginner">Débutant</option>
                <option value="intermediate">Intermédiaire</option>
                <option value="advanced">Avancé</option>
                <option value="expert">Expert</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Type</label>
              <select
                className="input-field"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="continue">Continue</option>
                <option value="a_la_carte">À la carte</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Format</label>
              <select
                className="input-field"
                value={formData.format}
                onChange={(e) => setFormData({ ...formData, format: e.target.value })}
              >
                <option value="online">En ligne</option>
                <option value="onsite">Présentiel</option>
                <option value="hybrid">Hybride</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Durée (jours)</label>
              <input
                type="number"
                className="input-field"
                value={formData.duration_days}
                onChange={(e) => setFormData({ ...formData, duration_days: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Heures/jour</label>
              <input
                type="number"
                className="input-field"
                value={formData.hours_per_day}
                onChange={(e) => setFormData({ ...formData, hours_per_day: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Prix Inter-Entreprise (DT)</label>
              <input
                type="number"
                className="input-field"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Prix Intra-Entreprise (DT/Jour)</label>
              <input
                type="number"
                className="input-field"
                value={formData.price_per_day}
                onChange={(e) => setFormData({ ...formData, price_per_day: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <textarea
              rows={3}
              className="input-field"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Formateur(s)</label>
            <div className="border rounded-md p-2 max-h-40 overflow-y-auto">
              {trainers.map((trainer) => (
                <div key={trainer.id} className="flex items-center gap-2 mb-1">
                  <input
                    type="checkbox"
                    id={`trainer-${trainer.id}`}
                    checked={formData.trainer_ids.includes(trainer.id)}
                    onChange={(e) => {
                      const newTrainerIds = e.target.checked
                        ? [...formData.trainer_ids, trainer.id]
                        : formData.trainer_ids.filter(id => id !== trainer.id);
                      setFormData({ ...formData, trainer_ids: newTrainerIds });
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor={`trainer-${trainer.id}`} className="text-sm text-gray-700 cursor-pointer">
                    {trainer.first_name} {trainer.last_name} ({trainer.email})
                  </label>
                </div>
              ))}
              {trainers.length === 0 && (
                <p className="text-sm text-gray-500 italic">Aucun formateur disponible</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Objectifs de formation</label>
            <textarea
              rows={3}
              className="input-field"
              value={formData.objectives}
              onChange={(e) => setFormData({ ...formData, objectives: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Objectifs pédagogiques</label>
            <textarea
              rows={3}
              className="input-field"
              value={formData.pedagogical_objectives}
              onChange={(e) => setFormData({ ...formData, pedagogical_objectives: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Contenus / Concepts clés à aborder</label>
            <textarea
              rows={3}
              className="input-field"
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Méthodes et Moyens Pédagogiques</label>
            <textarea
              rows={3}
              className="input-field"
              value={formData.methods}
              onChange={(e) => setFormData({ ...formData, methods: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Méthodologie</label>
            <textarea
              rows={3}
              className="input-field"
              value={formData.methodology}
              onChange={(e) => setFormData({ ...formData, methodology: e.target.value })}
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
        lastName: form.lastName,
        emailVerified: true
      };

      // If trainer, attach trainer fields
      if (form.role === 'trainer') {
        payload.domaine = form.domain;
      }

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
          <PasswordInput className="input-field" placeholder="Mot de passe" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select className="input-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="student">Étudiant</option>
            <option value="company">Entreprise</option>
            <option value="trainer">Formateur</option>
          </select>

          {form.role === 'trainer' && (
            <input className="input-field" placeholder="Domaine (ex: Informatique)" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} />
          )}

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
