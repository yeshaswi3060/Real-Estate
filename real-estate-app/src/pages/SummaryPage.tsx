import React from 'react';

interface SummaryPageProps {
  onNext?: (data: any) => void;
  onBack?: () => void;
  propertyData?: any;
}

const SummaryRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '12px', padding: '10px 0', borderBottom: '1px solid #e5e7eb' }}>
    <div style={{ fontWeight: 600, color: '#374151' }}>{label}</div>
    <div>{value}</div>
  </div>
);

const Card: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
    <div style={{ fontWeight: 700, color: '#111827', marginBottom: 8 }}>{title}</div>
    {children}
  </div>
);

const Pill: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = '#e5e7eb' }) => (
  <span style={{ display: 'inline-block', borderRadius: 9999, padding: '4px 10px', background: color, color: '#111827', fontSize: 12, fontWeight: 700 }}>{children}</span>
);

const SummaryPage: React.FC<SummaryPageProps> = ({ onNext, onBack, propertyData }) => {
  // Load tower configuration and connections persisted by ImageAnalysisPage
  const towerConfig = (propertyData && (propertyData as any).towerConfiguration) || {};
  let connectionMap: Record<string, Array<string>> = {};
  try {
    const raw = localStorage.getItem('flat_connections_v1');
    if (raw) connectionMap = JSON.parse(raw);
  } catch {}

  const getFlatAnalysisData = (flatId: string) => {
    try {
      const savedData = localStorage.getItem(`flat_analysis_${flatId}`);
      return savedData ? JSON.parse(savedData) : null;
    } catch {
      return null;
    }
  };

  // Trigger rerender after delete so UI updates immediately
  const [refreshKey, setRefreshKey] = React.useState(0);
  const handleDeleteFlat = (flatId: string) => {
    try {
      if (!window.confirm('Delete saved image and details for this flat?')) return;
      localStorage.removeItem(`flat_analysis_${flatId}`);
      // Optional: also clear any cached image URLs if needed in the future
    } catch {}
    setRefreshKey((v) => v + 1);
  };

  const towers = Object.keys(towerConfig).sort((a, b) => parseInt(a) - parseInt(b));

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#f8fafc,#eef2ff)', padding: 20 }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Project Summary</div>
            <div style={{ color: '#475569' }}>All inputs and analysis in one place</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {onBack && (
              <button onClick={onBack} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff' }}>← Back</button>
            )}
            {onNext && (
              <button onClick={() => onNext(propertyData)} style={{ padding: '10px 14px', borderRadius: 8, background: '#2563eb', color: '#fff', border: 'none' }}>Continue →</button>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <Card title="Property Details">
            <SummaryRow label="Project Name" value={(propertyData as any)?.projectName || '-'} />
            <SummaryRow label="Location" value={(propertyData as any)?.location || '-'} />
            <SummaryRow label="Total Towers" value={towers.length || 0} />
            <SummaryRow label="Input Summary" value={
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {Object.entries(propertyData || {}).map(([k, v]) => (
                  ['towerConfiguration','uploads'].includes(k) ? null : <Pill key={k} color="#e2e8f0">{k}</Pill>
                ))}
              </div>
            } />
          </Card>

          <Card title="Uploads">
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {Object.entries(((propertyData as any)?.uploads || {})).map(([key, val]) => (
                <Pill key={key} color="#e0e7ff">{key}</Pill>
              ))}
              {(!propertyData || !Object.keys(((propertyData as any)?.uploads || {})).length) && <div style={{ color: '#64748b' }}>No uploads</div>}
            </div>
          </Card>
        </div>

        <div style={{ marginTop: 16 }}>
          <Card title="Towers • Floors • Flats • Connections">
            {towers.length === 0 && <div style={{ color: '#64748b' }}>No tower configuration found.</div>}
            {towers.map((tId) => {
              const t = (towerConfig as any)[tId];
              const floors = Object.keys(t?.floorConfigurations || {}).sort((a, b) => parseInt(a) - parseInt(b));
              return (
                <div key={tId} style={{ marginBottom: 16 }}>
                  <div style={{ fontWeight: 800, color: '#1e293b', marginBottom: 8 }}>Tower {tId}</div>
                  {floors.map((fId) => {
                    const f = t.floorConfigurations[fId];
                    const count = f?.flatsCount || 0;
                    return (
                      <div key={`${tId}_${fId}`} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 10, marginBottom: 10 }}>
                        <div style={{ fontWeight: 700, color: '#334155', marginBottom: 8 }}>Floor {fId}</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 8 }}>
                          {Array.from({ length: count }).map((_, i) => {
                            const flatId = `${tId}_${fId}_${i}`;
                            const analysis = getFlatAnalysisData(flatId);
                            const connections = connectionMap[flatId] || [];
                            return (
                              <div key={flatId} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 8 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                  <div style={{ fontWeight: 700 }}>R{i + 1}</div>
                                  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                                    {analysis?.imageUrl && <Pill color="#dcfce7">Image</Pill>}
                                    {analysis ? <Pill color="#bbf7d0">Saved</Pill> : <Pill color="#fee2e2">Pending</Pill>}
                                    {analysis && (
                                      <button
                                        onClick={() => handleDeleteFlat(flatId)}
                                        style={{ marginLeft: 6, padding: '4px 8px', borderRadius: 6, border: '1px solid #ef4444', color: '#b91c1c', background: '#fef2f2', cursor: 'pointer' }}
                                        title="Delete saved image and details"
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </div>
                                {analysis?.imageUrl && (
                                  <div style={{ height: 80, borderRadius: 8, overflow: 'hidden', background: '#f1f5f9', marginBottom: 6 }}>
                                    <img src={analysis.imageUrl} alt={flatId} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  </div>
                                )}
                                {Array.isArray(connections) && connections.length > 0 && (
                                  <div style={{ fontSize: 12, color: '#475569' }}>
                                    Linked: {connections.join(', ')}
                                  </div>
                                )}
                                {analysis?.areas && Object.keys(analysis.areas).length > 0 && (
                                  <div style={{ marginTop: 6 }}>
                                    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 2 }}>Areas (first 3):</div>
                                    {Object.entries(analysis.areas).slice(0, 3).map(([name, data]: any) => (
                                      <div key={name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                                        <span>{name}</span>
                                        <span style={{ fontWeight: 600 }}>{(data as any).direction || '-'}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </Card>
        </div>

      </div>
    </div>
  );
};

export default SummaryPage;


