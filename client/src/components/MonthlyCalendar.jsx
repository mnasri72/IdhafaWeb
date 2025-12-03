import { useState } from 'react';

const MonthlyCalendar = ({ currentDate, availabilities, onDateClick }) => {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  
  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];
  
  const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  
  const days = [];
  
  // Empty cells for days before month starts
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  
  // Days of the month
  for (let day = 1; day <= daysInMonth(year, month); day++) {
    days.push(day);
  }
  
  const getDateString = (day) => {
    const date = new Date(year, month, day);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  
  const isAvailable = (day) => {
    if (!day) return null;
    const dateStr = getDateString(day);
    return availabilities[dateStr] ?? null; // null if not set, true/false if set
  };
  
  const isToday = (day) => {
    if (!day) return false;
    const today = new Date();
    return (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    );
  };
  
  const isPast = (day) => {
    if (!day) return false;
    const date = new Date(year, month, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      {/* Header */}
      <div className="text-center mb-6">
        <h3 className="text-2xl font-bold text-gray-900">
          {monthNames[month]} {year}
        </h3>
      </div>

      {/* Days of week header */}
      <div className="grid grid-cols-7 gap-2 mb-4">
        {dayNames.map(day => (
          <div key={day} className="text-center font-bold text-gray-600 text-sm py-2">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-2 w-full">
        {days.map((day, index) => {
          if (day === null) {
            return <div key={`empty-${index}`} className="aspect-square bg-transparent" />;
          }

          const available = isAvailable(day);
          const pastDay = isPast(day);
          const today = isToday(day);

          return (
            <button
              key={day}
              onClick={() => !pastDay && onDateClick(new Date(year, month, day))}
              disabled={pastDay}
              type="button"
              className={`w-full aspect-square rounded-lg font-semibold text-sm transition-all flex items-center justify-center relative overflow-hidden cursor-pointer active:scale-95 ${
                pastDay
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : available === true
                  ? 'bg-green-500 text-white hover:bg-green-600 shadow-md hover:shadow-lg'
                  : available === false
                  ? 'bg-red-500 text-white hover:bg-red-600 shadow-md hover:shadow-lg'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300 shadow-sm hover:shadow-md'
              } ${today ? 'ring-2 ring-purple-500 ring-offset-2' : ''}`}
              title={
                pastDay
                  ? 'Date passée'
                  : available === true
                  ? 'Disponible - Cliquez pour changer'
                  : available === false
                  ? 'Indisponible - Cliquez pour changer'
                  : 'Non défini - Cliquez pour marquer'
              }
            >
              <span>{day}</span>
              {available === true && (
                <span className="absolute top-0 right-0 w-2 h-2 bg-white rounded-full"></span>
              )}
              {available === false && (
                <span className="absolute top-0 right-0 w-2 h-2 bg-white rounded-full"></span>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-6 pt-6 border-t border-gray-200 grid grid-cols-3 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-green-500"></div>
          <span className="text-gray-700">Disponible</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-red-500"></div>
          <span className="text-gray-700">Indisponible</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-gray-100 border border-gray-300"></div>
          <span className="text-gray-700">Non défini</span>
        </div>
      </div>
    </div>
  );
};

export default MonthlyCalendar;
