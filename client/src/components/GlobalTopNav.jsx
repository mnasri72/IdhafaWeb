import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { trainingsAPI } from '../services/api';
import { trainersAPI } from '../services/api';
import { tendersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { isAdmin } from '../utils/roleHelpers';

const GlobalTopNav = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(false);
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  // Handle search across all resources
  const handleSearch = async (query) => {
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    setLoading(true);
    try {
      const query_lower = query.toLowerCase();
      const [trainingsRes, trainersRes, tendersRes] = await Promise.all([
        trainingsAPI.getAll({ page: 1, limit: 100 }).catch(() => ({ data: { trainings: [] } })),
        trainersAPI.getAll({ page: 1, limit: 100 }).catch(() => ({ data: { trainers: [] } })),
        tendersAPI.getAll({ page: 1, limit: 100 }).catch(() => ({ data: { tenders: [] } })),
      ]);

      const results = [];

      // Filter trainings
      if (trainingsRes.data?.trainings) {
        const filteredTrainings = trainingsRes.data.trainings
          .filter(t => t.title?.toLowerCase().includes(query_lower) || t.description?.toLowerCase().includes(query_lower))
          .slice(0, 3)
          .map(t => ({
            id: t.id,
            title: t.title,
            type: 'formation',
            category: 'Formations',
            icon: '📚',
            path: `/formations?id=${t.id}`,
          }));
        results.push(...filteredTrainings);
      }

      // Filter trainers
      if (trainersRes.data?.trainers) {
        const filteredTrainers = trainersRes.data.trainers
          .filter(t => 
            t.first_name?.toLowerCase().includes(query_lower) || 
            t.last_name?.toLowerCase().includes(query_lower) ||
            t.specialties?.some(s => s.toLowerCase().includes(query_lower))
          )
          .slice(0, 3)
          .map(t => ({
            id: t.id,
            title: `${t.first_name} ${t.last_name}`,
            type: 'trainer',
            category: 'Formateurs',
            icon: '👨‍🏫',
            path: `/formateurs?id=${t.id}`,
          }));
        results.push(...filteredTrainers);
      }

      // Filter tenders
      if (tendersRes.data?.tenders) {
        const filteredTenders = tendersRes.data.tenders
          .filter(t => t.title?.toLowerCase().includes(query_lower) || t.description?.toLowerCase().includes(query_lower))
          .slice(0, 3)
          .map(t => ({
            id: t.id,
            title: t.title,
            type: 'tender',
            category: 'Appels d\'Offres',
            icon: '📋',
            path: `/appels-offres?id=${t.id}`,
          }));
        results.push(...filteredTenders);
      }

      setSearchResults(results);
      setShowResults(results.length > 0);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle result click
  const handleResultClick = (result) => {
    navigate(result.path);
    setSearchQuery('');
    setShowResults(false);
    setSearchResults([]);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="bg-[#152F38] border-b border-[#0a1a20]" style={{ boxShadow: '0px 2px 8px rgba(0,0,0,0.06)' }}>
      <div className="container mx-auto px-4 py-2">
        <div className="flex items-center justify-between gap-4" ref={searchRef}>
          {/* Search Bar */}
          <div className="relative flex-1 md:flex-none md:w-80">
            <div className="relative">
              <input
                type="text"
                placeholder="Rechercher"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                onFocus={() => searchQuery.trim() && setShowResults(true)}
                className="w-full px-4 py-1.5 pr-10 bg-white border-2 border-white rounded-full focus:outline-none focus:border-teal-300 transition-colors text-gray-800 placeholder-gray-500 text-sm"
              />
              <button className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </div>

            {/* Search Results Dropdown */}
            {showResults && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                {loading ? (
                  <div className="px-4 py-3 text-center text-gray-500">
                    Searching...
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="max-h-96 overflow-y-auto">
                    {searchResults.map((result, index) => (
                      <button
                        key={`${result.type}-${result.id}-${index}`}
                        onClick={() => handleResultClick(result)}
                        className="w-full px-4 py-3 text-left hover:bg-teal-50 border-b last:border-b-0 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-lg">{result.icon}</span>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-800 truncate">{result.title}</p>
                            <p className="text-xs text-gray-500">{result.category}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 py-3 text-center text-gray-500">
                    No results found
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Laisser un avis Button - Hide for Admin */}
          {!isAdmin(user) && (
            <Link
              to={user ? '/leave-review' : '/register'}
              className="hidden md:flex items-center gap-2 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-full transition-colors text-sm font-medium whitespace-nowrap"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M7.5 0A1.5 1.5 0 006 1.5v1.006c-2.26.592-4.227 2.64-4.769 5.244a4.574 4.574 0 00-.866 1.79.75.75 0 00.143.518l1.414 2.062a.75.75 0 001.228.06l1.7-2.124a.75.75 0 00.12-.602l-.5-2.001.734-.733a.75.75 0 01.53-.221h3.01a.75.75 0 01.53.221l.734.733-.5 2.001a.75.75 0 00.12.602l1.7 2.124a.75.75 0 001.228-.06l1.414-2.062a.75.75 0 00.143-.518 4.574 4.574 0 00-.866-1.79c-.542-2.604-2.51-4.652-4.769-5.244V1.5A1.5 1.5 0 0016.5 0h-9z" />
              </svg>
              Laisser un avis
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default GlobalTopNav;
