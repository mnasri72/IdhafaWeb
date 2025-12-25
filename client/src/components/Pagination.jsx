import React from 'react';

/**
 * Reusable Pagination Component
 * 
 * @param {Object} props
 * @param {number} props.currentPage - The currently active page
 * @param {number} props.totalPages - Total number of pages
 * @param {number} props.totalCount - Total number of items (optional)
 * @param {function} props.onPageChange - Callback when a page is selected
 * @param {string} props.colorScheme - Base color (purple, blue, emerald, etc.) - default 'purple'
 * @param {string} props.itemLabel - Label for items (e.g. 'formation', 'formateur') - default 'élément'
 */
const Pagination = ({ 
  currentPage, 
  totalPages, 
  totalCount, 
  onPageChange, 
  colorScheme = 'purple',
  itemLabel = 'élément'
}) => {
  if (totalPages <= 1) return null;

  // Determine colors based on scheme
  const colors = {
    purple: {
      gradient: 'from-purple-600 to-pink-600',
      shadow: 'shadow-purple-300',
      border: 'border-purple-100',
      borderHover: 'hover:border-purple-300',
      text: 'text-purple-600',
      bgHover: 'hover:bg-purple-50'
    },
    blue: {
      gradient: 'from-blue-600 to-indigo-600',
      shadow: 'shadow-blue-300',
      border: 'border-blue-100',
      borderHover: 'hover:border-blue-300',
      text: 'text-blue-600',
      bgHover: 'hover:bg-blue-50'
    },
    emerald: {
      gradient: 'from-emerald-600 to-teal-600',
      shadow: 'shadow-emerald-300',
      border: 'border-emerald-100',
      borderHover: 'hover:border-emerald-300',
      text: 'text-emerald-600',
      bgHover: 'hover:bg-emerald-50'
    },
    indigo: {
        gradient: 'from-indigo-600 to-blue-700',
        shadow: 'shadow-indigo-300',
        border: 'border-indigo-100',
        borderHover: 'hover:border-indigo-300',
        text: 'text-indigo-600',
        bgHover: 'hover:bg-indigo-50'
    }
  };

  const currentColors = colors[colorScheme] || colors.purple;

  const handlePageClick = (page) => {
    if (page !== currentPage) {
      onPageChange(page);
      // Optional: scroll to top or start of list
      // window.scrollTo({ top: 400, behavior: 'smooth' });
    }
  };

  const renderPageNumbers = () => {
    const pages = [];

    // Always show first page
    pages.push(
      <button
        key={1}
        onClick={() => handlePageClick(1)}
        className={`min-w-[44px] h-11 rounded-xl font-bold text-base transition-all transform ${currentPage === 1
          ? `bg-gradient-to-r ${currentColors.gradient} text-white shadow-lg ${currentColors.shadow} scale-110`
          : `bg-white/80 backdrop-blur-xl text-gray-700 ${currentColors.bgHover} border-2 ${currentColors.border} ${currentColors.borderHover} hover:scale-105 shadow-md`
          }`}
      >
        1
      </button>
    );

    // Show ellipsis after first page if needed
    if (currentPage > 3) {
      pages.push(
        <span key="ellipsis-1" className="px-2 text-gray-400 font-bold">
          ...
        </span>
      );
    }

    // Show pages around current page
    const startPage = Math.max(2, currentPage - 1);
    const endPage = Math.min(totalPages - 1, currentPage + 1);

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => handlePageClick(i)}
          className={`min-w-[44px] h-11 rounded-xl font-bold text-base transition-all transform ${currentPage === i
            ? `bg-gradient-to-r ${currentColors.gradient} text-white shadow-lg ${currentColors.shadow} scale-110`
            : `bg-white/80 backdrop-blur-xl text-gray-700 ${currentColors.bgHover} border-2 ${currentColors.border} ${currentColors.borderHover} hover:scale-105 shadow-md`
            }`}
        >
          {i}
        </button>
      );
    }

    // Show ellipsis before last page if needed
    if (currentPage < totalPages - 2) {
      pages.push(
        <span key="ellipsis-2" className="px-2 text-gray-400 font-bold">
          ...
        </span>
      );
    }

    // Always show last page if more than 1 page
    if (totalPages > 1) {
      pages.push(
        <button
          key={totalPages}
          onClick={() => handlePageClick(totalPages)}
          className={`min-w-[44px] h-11 rounded-xl font-bold text-base transition-all transform ${currentPage === totalPages
            ? `bg-gradient-to-r ${currentColors.gradient} text-white shadow-lg ${currentColors.shadow} scale-110`
            : `bg-white/80 backdrop-blur-xl text-gray-700 ${currentColors.bgHover} border-2 ${currentColors.border} ${currentColors.borderHover} hover:scale-105 shadow-md`
            }`}
        >
          {totalPages}
        </button>
      );
    }

    return pages;
  };

  return (
    <div className="mt-16 flex flex-col items-center gap-8">
      {/* Page Navigation */}
      <div className="flex items-center gap-2 flex-wrap justify-center">
        {/* Previous Button */}
        <button
          onClick={() => handlePageClick(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className={`px-6 py-3 bg-white/80 backdrop-blur-xl text-gray-700 font-bold rounded-xl shadow-lg hover:shadow-xl disabled:opacity-30 disabled:cursor-not-allowed transition-all border-2 ${currentColors.border} ${currentColors.borderHover} disabled:hover:${currentColors.border} flex items-center gap-2 hover:-translate-x-1 active:scale-95`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="hidden sm:inline">Précédent</span>
        </button>

        {/* Page Numbers */}
        <div className="flex items-center gap-2">
          {renderPageNumbers()}
        </div>

        {/* Next Button */}
        <button
          onClick={() => handlePageClick(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className={`px-6 py-3 bg-white/80 backdrop-blur-xl text-gray-700 font-bold rounded-xl shadow-lg hover:shadow-xl disabled:opacity-30 disabled:cursor-not-allowed transition-all border-2 ${currentColors.border} ${currentColors.borderHover} disabled:hover:${currentColors.border} flex items-center gap-2 hover:translate-x-1 active:scale-95`}
        >
          <span className="hidden sm:inline">Suivant</span>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Page Info */}
      <div className="text-center">
        <p className="text-gray-600 font-semibold">
          Page <span className={`${currentColors.text} font-black`}>{currentPage}</span> sur <span className={`${currentColors.text} font-black`}>{totalPages}</span>
          {totalCount !== undefined && (
            <>
              <span className="text-gray-400 mx-2">•</span>
              <span className="text-gray-500">{totalCount} {itemLabel}{totalCount > 1 ? 's' : ''} au total</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
};

export default Pagination;
