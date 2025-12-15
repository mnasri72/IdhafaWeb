import { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';

const AdminMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    const fetchMessages = async () => {
      setLoading(true);
      try {
        const response = await adminAPI.getAllMessages({
          page,
          limit: 20,
          search: searchTerm
        });
        setMessages(response.data.messages);
        setTotalPages(response.data.pagination.totalPages);
        setTotalCount(response.data.pagination.totalCount);
      } catch (error) {
        console.error('Failed to fetch messages:', error);
      } finally {
        setLoading(false);
      }
    };

    // Debounce search
    const timer = setTimeout(() => {
      fetchMessages();
    }, 500);

    return () => clearTimeout(timer);
  }, [page, searchTerm]);

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Monitoring Messages</h1>
          <p className="text-gray-500 mt-1">Suivi des conversations Entreprises ↔ Formateurs</p>
        </div>
        
        <div className="relative max-w-md w-full">
          <input
            type="text"
            placeholder="Rechercher (contenu, nom, entreprise)..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
          />
          <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50/50">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Conversation (ID)</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Expéditeur → Destinataire</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                   <td colSpan="4" className="px-6 py-8 text-center text-gray-500">Chargement...</td>
                </tr>
              ) : messages.length === 0 ? (
                <tr>
                   <td colSpan="4" className="px-6 py-8 text-center text-gray-500">Aucun message trouvé.</td>
                </tr>
              ) : (
                messages.map((msg) => (
                  <tr key={msg.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(msg.created_at).toLocaleString('fr-FR')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                       <div className="flex flex-col">
                         <span className="text-sm font-medium text-gray-900">{msg.conversation_company}</span>
                         <span className="text-xs text-gray-500">↔ {msg.conversation_trainer}</span>
                         <span className="text-xs text-indigo-400 mt-1">ID: {msg.conversation_id}</span>
                       </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                       <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700 bg-gray-100 px-2 py-0.5 rounded">{msg.sender_name}</span>
                          <span className="text-gray-400">→</span>
                          <span className="text-sm text-gray-600">{msg.receiver_name}</span>
                       </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-md break-words">
                      {msg.content}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && messages.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/30">
             <div className="text-sm text-gray-500">
               Affichage de {messages.length} sur {totalCount} messages
             </div>
             <div className="flex gap-2">
               <button
                 onClick={() => setPage(p => Math.max(1, p - 1))}
                 disabled={page === 1}
                 className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
               >
                 Précédent
               </button>
               <span className="px-3 py-1 text-sm text-gray-600">Page {page} / {totalPages}</span>
               <button
                 onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                 disabled={page >= totalPages}
                 className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
               >
                 Suivant
               </button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminMessages;
