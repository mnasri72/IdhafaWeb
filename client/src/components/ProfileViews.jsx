import React, { useEffect, useState } from 'react';
import { getProfileViews } from '../services/trainerService';

export default function ProfileViews() {
  const [data, setData] = useState({ totalViews: 0, monthlyViews: 0, views: [] });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const d = await getProfileViews();
      setData(d);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="p-4 bg-white rounded-md shadow-sm">
      <h3 className="text-lg font-semibold">Visites de profil</h3>
      {loading ? (
        <div className="text-sm text-gray-500">Chargement...</div>
      ) : (
        <>
          <div className="flex gap-4 mt-3">
            <div className="p-3 bg-gray-100 rounded-md">
              <div className="text-sm text-gray-500">Total</div>
              <div className="text-2xl font-bold">{data.totalViews}</div>
            </div>
            <div className="p-3 bg-gray-100 rounded-md">
              <div className="text-sm text-gray-500">Ce mois-ci</div>
              <div className="text-2xl font-bold">{data.monthlyViews}</div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {data.views.length === 0 && <div className="text-sm text-gray-600">Aucun visiteur pour le moment.</div>}
            {data.views.map(v => (
              <div key={v.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div>
                  <div className="font-medium">{v.viewerName}</div>
                  <div className="text-xs text-gray-500">{v.viewerType}</div>
                </div>
                <div className="text-sm text-gray-500">{new Date(v.date).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
