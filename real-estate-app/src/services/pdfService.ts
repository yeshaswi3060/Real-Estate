import { jsPDF } from 'jspdf';
import { dominantDirectionForRect as resolveDominantDirection } from '../utils/direction';

export type UploadedPreviews = {
  flatTemplate?: string | null;
  towerFloorPlan?: string | null;
  particularFlatPlan?: string | null;
};

export type PropertySummary = Record<string, unknown> | undefined;

type AnalysisArea = {
  key: string;
  type: string;
  rect: { x: number; y: number; w: number; h: number };
  direction: string;
  effects?: string[];
  remedies?: string[];
};

type AnalysisReport = {
  mergedImageDataUrl?: string | null;
  center?: { x: number; y: number };
  north?: { x: number; y: number } | null;
  directionRotationDeg?: number;
  areas?: AnalysisArea[];
  guidanceSource?: string;
} | undefined;

// Utility: normalize a possibly-object/primitive into an array of values
function normalizeToArray<T = any>(value: any): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object') return Object.values(value) as T[];
  if (value === undefined || value === null) return [] as T[];
  return [value] as T[];
}

// Utility: normalize saved areas (can be array or object) into array of { type, direction, rect }
function normalizeAreas(value: any): Array<{ type: string; direction?: string; rect?: { x: number; y: number; w: number; h: number } }> {
  try {
    if (!value) return [];
    if (Array.isArray(value)) {
      // If already array, map to ensure objects have expected shape
      return value.map((v: any) => ({ type: String(v?.type ?? v?.name ?? '-'), direction: v?.direction, rect: v?.rect }));
    }
    if (typeof value === 'object') {
      return Object.entries(value).map(([name, data]: any) => ({ type: String(name), direction: data?.direction, rect: data?.rect }));
    }
    return [];
  } catch {
    return [];
  }
}

// Utility: ensure each area's direction is present; compute from saved metadata if missing
function computeDirectionsIfMissing(
  saved: any,
  areas: Array<{ type: string; direction?: string; rect?: { x: number; y: number; w: number; h: number } }>
): Array<{ type: string; direction?: string }> {
  try {
    const center = saved?.wallCentroid || saved?.center || null;
    const north = saved?.northPos || saved?.north || null;
    const rotationDeg = typeof saved?.directionRotationDeg === 'number' ? saved.directionRotationDeg : (saved?.analysisReport?.directionRotationDeg || 0);
    return areas.map(a => {
      if (a.direction && a.direction !== '-') return { type: a.type, direction: a.direction };
      if (center && north && a.rect) {
        try {
          const dir = resolveDominantDirection(a.rect as any, { center, north, rotationDeg });
          return { type: a.type, direction: String(dir) };
        } catch {}
      }
      return { type: a.type, direction: 'N/A' };
    });
  } catch {
    return areas.map(a => ({ type: a.type, direction: a.direction || 'N/A' }));
  }
}

function mm(px: number, dpi = 96): number {
  return (px / dpi) * 25.4;
}

function addHeader(doc: jsPDF, title: string, subtitle?: string) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(title, 20, 20);
  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(subtitle, 20, 28);
  }
}

function addFooter(doc: jsPDF, page: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(`Page ${page}`, pageWidth - 20, pageHeight - 10, { align: 'right' });
}

function detectImageFormat(src: string): 'PNG' | 'JPEG' {
  try {
    if (src.startsWith('data:image/jpeg') || src.endsWith('.jpg') || src.endsWith('.jpeg')) return 'JPEG';
  } catch {}
  return 'PNG';
}

async function normalizeImageToPng(src: string): Promise<string> {
  try {
    // If already a PNG/JPEG dataurl or same-origin URL supported by jsPDF, return as-is
    if (src.startsWith('data:image/png') || src.startsWith('data:image/jpeg')) return src;
    // Convert WEBP or other formats to PNG via canvas
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('image load failed'));
      img.src = src;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.width || 1;
    canvas.height = img.height || 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return src;
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL('image/png');
  } catch {
    return src; // fallback, jsPDF may still accept it
  }
}

async function resizeDataUrlToMax(dataUrl: string, maxW = 2000, maxH = 2000): Promise<string> {
  try {
    if (!dataUrl.startsWith('data:image/')) return dataUrl;
    const img = new Image();
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(); img.src = dataUrl; });
    let { width, height } = img;
    const scale = Math.min(1, Math.min(maxW / (width || 1), maxH / (height || 1)));
    if (scale >= 1) return dataUrl;
    width = Math.max(1, Math.floor(width * scale));
    height = Math.max(1, Math.floor(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/png');
  } catch {
    return dataUrl;
  }
}

async function addImageAutoScaled(
  doc: jsPDF,
  imgSrc: string,
  yStart: number,
  margin = 20
): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const maxWidth = pageWidth - margin * 2;
      const maxHeight = pageHeight - yStart - margin - 10;
      const ratio = Math.min(maxWidth / img.width, maxHeight / img.height);
      const drawW = Math.max(10, img.width * ratio);
      const drawH = Math.max(10, img.height * ratio);
      const x = (pageWidth - drawW) / 2;
      try {
        doc.addImage(img, detectImageFormat(imgSrc), x, yStart, drawW, drawH, undefined, 'FAST');
      } catch {}
      resolve(yStart + drawH);
    };
    img.onerror = () => resolve(yStart);
    // Normalize problem formats (e.g., webp) to PNG data URL
    normalizeImageToPng(imgSrc)
      .then(resizeDataUrlToMax)
      .then((dataUrl) => { img.src = dataUrl; })
      .catch(() => { img.src = imgSrc; });
  });
}

// Add image scaled to fit inside a bounding box (x,y,width,height). Returns bottom Y.
async function addImageIntoBox(
  doc: jsPDF,
  imgSrc: string,
  x: number,
  y: number,
  boxW: number,
  boxH: number
): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(boxW / img.width, boxH / img.height);
      const drawW = Math.max(10, img.width * ratio);
      const drawH = Math.max(10, img.height * ratio);
      const cx = x + (boxW - drawW) / 2;
      const cy = y + (boxH - drawH) / 2;
      try {
        doc.addImage(img, detectImageFormat(imgSrc), cx, cy, drawW, drawH, undefined, 'FAST');
      } catch {}
      resolve(cy + drawH);
    };
    img.onerror = () => resolve(y);
    normalizeImageToPng(imgSrc)
      .then(resizeDataUrlToMax)
      .then((dataUrl) => { img.src = dataUrl; })
      .catch(() => { img.src = imgSrc; });
  });
}

// Read saved analysis for a flat from localStorage
function getSavedFlatAnalysis(flatId: string): any | null {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(`flat_analysis_${flatId}`) : null;
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function drawSectionHeader(doc: jsPDF, title: string, y: number): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(30, 136, 229); // blue accent
  doc.setDrawColor(30, 136, 229);
  doc.roundedRect(18, y, pageWidth - 36, 26, 4, 4, 'F');
  doc.setTextColor(255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(title, 28, y + 17);
  doc.setTextColor(28);
  return y + 36;
}

function addKeyValueRows(
  doc: jsPDF,
  rows: Array<{ label: string; value: string | number | null | undefined }>,
  startY: number
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const lineHeight = 14;
  const leftX = 24;
  const valueX = pageWidth / 2;
  let y = startY;
  doc.setFontSize(11);
  rows.forEach(r => {
    if (r.value === undefined || r.value === null || r.value === '') return;
    doc.setFont('helvetica', 'bold');
    doc.text(String(r.label), leftX, y);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(String(r.value), pageWidth - valueX - 20);
    doc.text(lines, valueX, y);
    y += Math.max(lineHeight, lines.length * 12 + 2);
  });
  return y;
}

function drawAnalysisTable(
  doc: jsPDF,
  areas: AnalysisArea[],
  startY: number,
  xStart?: number,
  tableWidth?: number
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const left = typeof xStart === 'number' ? xStart : 20;
  const right = typeof tableWidth === 'number' ? (left + tableWidth) : (pageWidth - 20);
  const baseRowH = 18;
  // Redesigned columns to remove raw geometry and show meaningful details
  const cols = [
    { key: 'key', label: 'Space', w: 120 },
    { key: 'type', label: 'Type', w: 100 },
    { key: 'direction', label: 'Direction', w: 90 },
    { key: 'notes', label: 'Notes', w: 160 },
  ];
  const totalW = cols.reduce((s, c) => s + c.w, 0);
  const scale = Math.min(1, (right - left) / totalW);

  const drawHeader = (y: number) => {
    const headerH = baseRowH;
    doc.setFillColor(243, 244, 246);
    doc.setDrawColor(229, 231, 235);
    doc.rect(left, y, (right - left), headerH, 'FD');
    let x = left + 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    cols.forEach(c => {
      doc.text(c.label, x, y + 12);
      x += c.w * scale;
    });
    return y + headerH;
  };

  let y = drawHeader(startY);
  doc.setFont('helvetica', 'normal');
  areas.forEach(a => {
    // Prepare cell lines to measure row height
    const cellsRaw = [
      a.key,
      a.type,
      a.direction,
      (() => {
        const effectsCount = (a.effects && a.effects.length) || 0;
        const remediesCount = (a.remedies && a.remedies.length) || 0;
        return [
          effectsCount ? `${effectsCount} effect${effectsCount>1?'s':''}` : '',
          remediesCount ? `${remediesCount} remed${remediesCount>1?'ies':'y'}` : '',
        ].filter(Boolean).join(' • ') || '-';
      })()
    ];
    const cellLines: string[][] = cellsRaw.map((val, idx) => {
      const w = cols[idx].w * scale - 8;
      return doc.splitTextToSize(String(val), Math.max(20, w));
    });
    const maxLines = cellLines.reduce((m, arr) => Math.max(m, arr.length), 1);
    const rowH = Math.max(baseRowH, maxLines * 12 + 6);

    if (y + rowH > pageHeight - 40) {
      addFooter(doc, doc.getNumberOfPages());
      doc.addPage();
      addHeader(doc, 'Floor Plan Analysis (cont.)');
      y = drawHeader(60);
    }
    doc.setDrawColor(229, 231, 235);
    doc.rect(left, y, (right - left), rowH, 'S');
    let x = left + 6;
    cellLines.forEach((lines, idx) => {
      doc.text(lines, x, y + 12);
      x += cols[idx].w * scale;
    });
    y += rowH;
  });
  return y;
}

export async function buildAndDownloadReport(options: {
  projectTitle?: string;
  propertySummary?: PropertySummary;
  uploadedPreviews?: UploadedPreviews;
  analysisCanvas?: HTMLCanvasElement | null;
  overlayCanvas?: HTMLCanvasElement | null;
  analysisReport?: AnalysisReport;
  fileName?: string;
}) {
  const {
    projectTitle = 'Floor Plan Report',
    propertySummary,
    uploadedPreviews,
    analysisCanvas,
    overlayCanvas,
    analysisReport,
    fileName = 'floor-plan-report.pdf',
  } = options;

  let doc: jsPDF;
  try {
    doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  } catch (e) {
    console.error('Failed to init jsPDF', e);
    // Fallback: try default constructor
    // @ts-ignore
    doc = new jsPDF();
  }

  // Cover page (ensure never blank) with hero band and key facts
  addHeader(doc, projectTitle, 'Generated Report');
  const pageWidth0 = doc.internal.pageSize.getWidth();
  const pageHeight0 = doc.internal.pageSize.getHeight();
  // Hero band
  doc.setFillColor(30, 136, 229);
  doc.rect(0, 38, pageWidth0, 60, 'F');
  doc.setTextColor(255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(projectTitle, 24, 72);
  // Key facts card
  doc.setDrawColor(230);
  doc.setFillColor(245, 247, 250);
  doc.roundedRect(18, 110, pageWidth0 - 36, 140, 6, 6, 'FD');
  doc.setTextColor(28);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  const createdOn = new Date().toLocaleString();
  const leftX0 = 28;
  const midX0 = pageWidth0 / 2 + 10;
  let y0 = 138;
  doc.text(`Created on: ${createdOn}`, leftX0, y0); y0 += 18;
  if (propertySummary && (propertySummary as any).projectName) { doc.text(`Project: ${(propertySummary as any).projectName}`, leftX0, y0); }
  if (propertySummary && (propertySummary as any).city) { doc.text(`City: ${(propertySummary as any).city}`, midX0, y0); }
  y0 += 18;
  if (propertySummary && (propertySummary as any).usageType) { doc.text(`Usage: ${(propertySummary as any).usageType}`, leftX0, y0); }
  if (propertySummary && (propertySummary as any).sectorLocality) { doc.text(`Sector/Locality: ${(propertySummary as any).sectorLocality}`, midX0, y0); }
  y0 += 18;
  if (propertySummary && (propertySummary as any).fullAddress) {
    const addr = doc.splitTextToSize(`Address: ${(propertySummary as any).fullAddress}`, pageWidth0 - 60);
    doc.text(addr, leftX0, y0);
  }
  addFooter(doc, 1);

  // Summary page - structured layout
  doc.addPage();
  addHeader(doc, 'Project Summary');
  let y = 60;
  if (propertySummary && typeof propertySummary === 'object') {
    // Property basics
    y = drawSectionHeader(doc, 'Property Basics', y);
    y = addKeyValueRows(doc, [
      { label: 'Project Name', value: (propertySummary as any).projectName },
      { label: 'Client Name', value: (propertySummary as any).clientName },
      { label: 'Usage Type', value: (propertySummary as any).usageType },
      { label: 'Sector / Locality', value: (propertySummary as any).sectorLocality },
      { label: 'City', value: (propertySummary as any).city },
      { label: 'Latitude', value: (propertySummary as any).latitude },
      { label: 'Longitude', value: (propertySummary as any).longitude },
      { label: 'Full Address', value: (propertySummary as any).fullAddress },
      { label: 'Pin Code', value: (propertySummary as any).pinCode },
      { label: 'Total Blocks', value: (propertySummary as any).totalBlocks },
    ], y + 6);

    // Flat details
    const flat = (propertySummary as any).flatDetails || {};
    y = drawSectionHeader(doc, 'Flat Details', y + 6);
    y = addKeyValueRows(doc, [
      { label: 'Tower No.', value: flat.towerNo },
      { label: 'Unit No.', value: flat.unitNo },
      { label: 'Property Type', value: flat.propertyType },
      { label: 'Area (sq ft)', value: flat.area },
      { label: 'Total Floors', value: flat.totalFloors },
    ], y + 6);

    // Optional: Any extra fields entered by the user that don't fit above
    const extra = (propertySummary as any).extraDetails || (propertySummary as any).additionalInfo;
    if (extra && y < doc.internal.pageSize.getHeight() - 120) {
      y = drawSectionHeader(doc, 'Additional Details', y + 6);
      try {
        const lines = doc.splitTextToSize(typeof extra === 'string' ? extra : JSON.stringify(extra, null, 2), doc.internal.pageSize.getWidth() - 40);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text(lines, 22, y + 10);
        y += Math.min(200, lines.length * 12 + 14);
      } catch {}
    }

    // Floor similarity (high-level)
    const sim = (propertySummary as any).floorSimilarity || {};
    y = drawSectionHeader(doc, 'Floor Similarity', y + 6);
    y = addKeyValueRows(doc, [
      { label: 'All Floors Same', value: sim.allFloorsAreSame ? 'Yes' : 'No' },
      { label: 'Default Flats / Floor', value: sim.defaultFlatsPerFloor },
      { label: 'Different Floors', value: (sim.differentFloors || []).join(', ') || 'None' },
    ], y + 6);

    // If detailed configs exist, include a concise JSON snapshot
    if (sim.floorConfigurations && typeof sim.floorConfigurations === 'object') {
      y = drawSectionHeader(doc, 'Floor Configurations (Summary)', y + 6);
      const pageWidth = doc.internal.pageSize.getWidth();
      const left = 22;
      const right = pageWidth - 22;
      const rowH = 16;
      const cols = [
        { label: 'Floor', w: 50 },
        { label: 'Flats', w: 50 },
        { label: 'Rotation', w: 70 },
        { label: 'Mirrored', w: 70 },
        { label: 'Active Flats', w: (right - left) - (50+50+70+70) },
      ];
      const drawRow = (values: string[], yy: number, header = false) => {
        let x = left;
        doc.setFont('helvetica', header ? 'bold' : 'normal');
        doc.setFontSize(10);
        values.forEach((v, i) => {
          const w = cols[i].w - 6;
          const lines = doc.splitTextToSize(v, w);
          doc.text(lines, x + 4, yy + 12);
          x += cols[i].w;
        });
        return yy + Math.max(rowH, 12);
      };
      // header
      doc.setFillColor(243, 244, 246);
      doc.rect(left, y, (right - left), rowH, 'F');
      y = drawRow(cols.map(c => c.label), y, true);
      // rows
      const entries = Object.entries(sim.floorConfigurations as Record<string, any>);
      entries.sort(([a], [b]) => Number(a) - Number(b));
      for (const [floor, cfg] of entries) {
        const flats = typeof cfg.flatsCount === 'number' ? String(cfg.flatsCount) : '-';
        const rotation = typeof cfg.rotation === 'number' ? `${cfg.rotation}°` : String(cfg.rotation ?? '-');
        const mirrored = String(cfg.isMirrored ?? false);
        const activeFlats = Array.isArray(cfg.flatConfigurations)
          ? cfg.flatConfigurations
              .filter((f: any) => f && f.isActive)
              .map((f: any) => String(f.flatNumber))
              .join(', ')
          : '-';
        // page break safety
        if (y > doc.internal.pageSize.getHeight() - 50) {
          addFooter(doc, doc.getNumberOfPages());
          doc.addPage();
          addHeader(doc, 'Project Summary (cont.)');
          y = 60;
          doc.setFillColor(243, 244, 246);
          doc.rect(left, y, (right - left), rowH, 'F');
          y = drawRow(cols.map(c => c.label), y, true);
        }
        y = drawRow([String(floor), flats, rotation, mirrored, activeFlats], y);
      }
    }

    // Floor numbering (high-level)
    const num = (propertySummary as any).floorNumbering || {};
    y = drawSectionHeader(doc, 'Floor Numbering', y + 6);
    y = addKeyValueRows(doc, [
      { label: 'Total Floors', value: num.totalFloors },
      { label: 'Default Flats / Floor', value: num.defaultFlatsPerFloor },
    ], y + 6);

    // Tower Configuration (NEW)
    const towerConfig = (propertySummary as any).towerConfiguration || {};
    if (Object.keys(towerConfig).length > 0) {
      y = drawSectionHeader(doc, 'Tower Configuration', y + 6);
      
      // Tower overview (derive from data)
      const towerEntries = Object.entries(towerConfig) as Array<[string, any]>;
      const towerCount = towerEntries.length;
      const configuredTowers = towerEntries.filter(([, t]) => Object.keys(t?.floorConfigurations || {}).length > 0).length;
      
      y = addKeyValueRows(doc, [
        { label: 'Total Towers', value: towerCount },
        { label: 'Configured Towers', value: `${configuredTowers}/${towerCount}` },
        { label: 'Configuration Status', value: configuredTowers === towerCount ? 'Complete' : 'Partial' },
      ], y + 6);

      // Individual tower details
      towerEntries.sort(([a], [b]) => Number(a) - Number(b));
      for (const [towerKey, tower] of towerEntries) {
        if (y > doc.internal.pageSize.getHeight() - 200) {
          addFooter(doc, doc.getNumberOfPages());
          doc.addPage();
          addHeader(doc, 'Project Summary (cont.)');
          y = 60;
        }
        
        const totalFloors = Object.keys(tower?.floorConfigurations || {}).length;
        const totalFlats = Object.values(tower?.floorConfigurations || {}).reduce((s: number, fc: any) => s + (fc?.flatsCount || 0), 0);
        const flatsPerFloor = totalFloors > 0 ? Math.max(...Object.values(tower?.floorConfigurations || {}).map((fc: any) => fc?.flatsCount || 0)) : 0;
        const towerName = tower.towerName || `Tower ${towerKey}`;
        const status = totalFloors > 0 && totalFlats > 0 ? 'Configured' : 'Not Configured';
        
        y = addKeyValueRows(doc, [
          { label: `${towerName}`, value: status },
          { label: '  Total Floors', value: totalFloors },
          { label: '  Flats per Floor', value: flatsPerFloor },
          { label: '  Total Flats', value: totalFlats },
        ], y + 6);
      }
    }

    // Room Numbering System (NEW)
    const globalRoomNumbers = (propertySummary as any).globalRoomNumbers || {};
    if (Object.keys(globalRoomNumbers).length > 0) {
      y = drawSectionHeader(doc, 'Room Numbering System', y + 6);
      
      // Room numbering overview
      const totalRooms = Object.keys(globalRoomNumbers).length;
      const roomNumbers = Object.values(globalRoomNumbers) as number[];
      const minRoom = Math.min(...roomNumbers);
      const maxRoom = Math.max(...roomNumbers);
      
      y = addKeyValueRows(doc, [
        { label: 'Total Rooms Numbered', value: totalRooms },
        { label: 'Room Number Range', value: `${minRoom} - ${maxRoom}` },
        { label: 'Numbering System', value: 'Global Sequential (R1, R2, R3...)' },
      ], y + 6);

      // Room numbering by tower
      const roomsByTower: Record<string, Array<{flat: string, room: number}>> = {};
      Object.entries(globalRoomNumbers).forEach(([flatId, roomNumber]) => {
        const [tower, floor, flat] = flatId.split('_');
        const towerKey = `Tower ${tower}`;
        if (!roomsByTower[towerKey]) roomsByTower[towerKey] = [];
        roomsByTower[towerKey].push({
          flat: `F${floor}F${parseInt(flat) + 1}`,
          room: roomNumber as number
        });
      });

      // Sort rooms by number within each tower
      Object.keys(roomsByTower).forEach(tower => {
        roomsByTower[tower].sort((a, b) => a.room - b.room);
      });

      // Display room numbering table
      const pageWidth = doc.internal.pageSize.getWidth();
      const left = 22;
      const right = pageWidth - 22;
      const rowH = 16;
      const cols = [
        { label: 'Tower', w: 80 },
        { label: 'Flat', w: 60 },
        { label: 'Room Number', w: 80 },
        { label: 'Status', w: (right - left) - (80 + 60 + 80) },
      ];

      const drawRow = (values: string[], yy: number, header = false) => {
        let x = left;
        doc.setFont('helvetica', header ? 'bold' : 'normal');
        doc.setFontSize(10);
        values.forEach((v, i) => {
          const w = cols[i].w - 6;
          const lines = doc.splitTextToSize(v, w);
          doc.text(lines, x + 4, yy + 12);
          x += cols[i].w;
        });
        return yy + Math.max(rowH, 12);
      };

      // Header
      doc.setFillColor(243, 244, 246);
      doc.rect(left, y, (right - left), rowH, 'F');
      y = drawRow(cols.map(c => c.label), y, true);

      // Rows
      Object.entries(roomsByTower).forEach(([tower, rooms]) => {
        rooms.forEach(room => {
          if (y > doc.internal.pageSize.getHeight() - 50) {
            addFooter(doc, doc.getNumberOfPages());
            doc.addPage();
            addHeader(doc, 'Project Summary (cont.)');
            y = 60;
            doc.setFillColor(243, 244, 246);
            doc.rect(left, y, (right - left), rowH, 'F');
            y = drawRow(cols.map(c => c.label), y, true);
          }
          y = drawRow([tower, room.flat, `R${room.room}`, '✅ Numbered'], y);
        });
      });
    }

    // Flat Connections and Grouping (NEW)
    const flatConnections = (propertySummary as any).flatConnections || {};
    const connectionGroups = (propertySummary as any).connectionGroups || {};
    
    if (Object.keys(flatConnections).length > 0 || Object.keys(connectionGroups).length > 0) {
      y = drawSectionHeader(doc, 'Flat Connections & Grouping', y + 6);
      
      // Connection overview
      const totalConnections = Object.keys(flatConnections).length;
      const totalGroups = Object.keys(connectionGroups).length;
      
      y = addKeyValueRows(doc, [
        { label: 'Total Connections', value: totalConnections },
        { label: 'Connection Groups', value: totalGroups },
        { label: 'Grouping System', value: 'Interactive Click-to-Connect' },
      ], y + 6);

      // Display connection groups
      if (totalGroups > 0) {
        const pageWidth = doc.internal.pageSize.getWidth();
        const left = 22;
        const right = pageWidth - 22;
        const rowH = 16;
        const cols = [
          { label: 'Group', w: 80 },
          { label: 'Color', w: 60 },
          { label: 'Connected Flats', w: (right - left) - (80 + 60) },
        ];

        const drawRow = (values: string[], yy: number, header = false) => {
          let x = left;
          doc.setFont('helvetica', header ? 'bold' : 'normal');
          doc.setFontSize(10);
          values.forEach((v, i) => {
            const w = cols[i].w - 6;
            const lines = doc.splitTextToSize(v, w);
            doc.text(lines, x + 4, yy + 12);
            x += cols[i].w;
          });
          return yy + Math.max(rowH, 12);
        };

        // Header
        doc.setFillColor(243, 244, 246);
        doc.rect(left, y, (right - left), rowH, 'F');
        y = drawRow(cols.map(c => c.label), y, true);

        // Rows
        Object.values(connectionGroups).forEach((group: any) => {
          if (y > doc.internal.pageSize.getHeight() - 50) {
            addFooter(doc, doc.getNumberOfPages());
            doc.addPage();
            addHeader(doc, 'Project Summary (cont.)');
            y = 60;
            doc.setFillColor(243, 244, 246);
            doc.rect(left, y, (right - left), rowH, 'F');
            y = drawRow(cols.map(c => c.label), y, true);
          }
          
          const flatList = group.flats.map((f: any) => 
            `T${f.towerNumber}F${f.floorNumber}F${f.flatIndex + 1}`
          ).join(', ');
          
          y = drawRow([group.name, '●', flatList], y);
        });
      }
    }

    // Flat Groups (if any)
    if ((sim as any).flatGroups && typeof (sim as any).flatGroups === 'object') {
      y = drawSectionHeader(doc, 'Flat Groups', y + 6);
      const pageWidth = doc.internal.pageSize.getWidth();
      const left = 22;
      const right = pageWidth - 22;
      const rowH = 16;
      const cols = [
        { label: 'Floor', w: 60 },
        { label: 'Group', w: 80 },
        { label: 'Flats', w: (right - left) - (60 + 80) },
      ];
      const drawRow = (values: string[], yy: number, header = false) => {
        let x = left;
        doc.setFont('helvetica', header ? 'bold' : 'normal');
        doc.setFontSize(10);
        values.forEach((v, i) => {
          const w = cols[i].w - 6;
          const lines = doc.splitTextToSize(v, w);
          doc.text(lines, x + 4, yy + 12);
          x += cols[i].w;
        });
        return yy + Math.max(rowH, 12);
      };
      // header
      doc.setFillColor(243, 244, 246);
      doc.rect(left, y, (right - left), rowH, 'F');
      y = drawRow(cols.map(c => c.label), y, true);
      const floors = Object.keys((sim as any).flatGroups);
      floors.sort((a, b) => Number(a) - Number(b));
      for (const floor of floors) {
        const groups = (sim as any).flatGroups[floor] || {};
        const names = Object.keys(groups);
        names.sort();
        for (const g of names) {
          const flats = Array.isArray(groups[g]) ? groups[g].join(', ') : String(groups[g]);
          if (y > doc.internal.pageSize.getHeight() - 50) {
            addFooter(doc, doc.getNumberOfPages());
            doc.addPage();
            addHeader(doc, 'Project Summary (cont.)');
            y = 60;
            doc.setFillColor(243, 244, 246);
            doc.rect(left, y, (right - left), rowH, 'F');
            y = drawRow(cols.map(c => c.label), y, true);
          }
          y = drawRow([String(floor), g, flats], y);
        }
      }
    }

    // Include a quick count of spaces (derived from analysisReport areas if present)
    if (analysisReport?.areas && analysisReport.areas.length) {
      const counts = analysisReport.areas.reduce<Record<string, number>>((acc, a) => {
        acc[a.type] = (acc[a.type] || 0) + 1;
        return acc;
      }, {});
      y = drawSectionHeader(doc, 'Space Counts (Detected)', y + 6);
      const rows = Object.entries(counts).map(([k, v]) => ({ label: k, value: String(v) }));
      y = addKeyValueRows(doc, rows, y + 6);
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text('No property summary available.', 20, y);
  }
  addFooter(doc, doc.getNumberOfPages());

  // Uploaded images dedicated layout
  if (uploadedPreviews) {
    const { flatTemplate, towerFloorPlan, particularFlatPlan } = uploadedPreviews;
    // Page: Whole Flat Template (single, centered)
    if (flatTemplate) {
      doc.addPage();
      addHeader(doc, 'Whole Flat Template');
      await addImageAutoScaled(doc, flatTemplate, 60);
      addFooter(doc, doc.getNumberOfPages());
    }
    // Page: Tower & Flat plan side-by-side on one page
    if (towerFloorPlan || particularFlatPlan) {
      doc.addPage();
      addHeader(doc, 'Tower & Flat Plans');
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      const contentTop = 60;
      const colGap = 12;
      const colW = (pageWidth - margin * 2 - colGap) / 2;
      const colH = pageHeight - contentTop - margin - 10;
      // left column: Tower Floor Plan
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('Tower Floor Plan', margin, contentTop - 8);
      doc.setDrawColor(229, 231, 235);
      doc.rect(margin, contentTop, colW, colH, 'S');
      if (towerFloorPlan) {
        await addImageIntoBox(doc, towerFloorPlan, margin, contentTop, colW, colH);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.text('— Not provided —', margin + 8, contentTop + 18);
      }
      // right column: Particular Flat Plan
      const rightX = margin + colW + colGap;
      doc.setFont('helvetica', 'bold');
      doc.text('Particular Flat Plan', rightX, contentTop - 8);
      doc.rect(rightX, contentTop, colW, colH, 'S');
      if (particularFlatPlan) {
        await addImageIntoBox(doc, particularFlatPlan, rightX, contentTop, colW, colH);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.text('— Not provided —', rightX + 8, contentTop + 18);
      }
      addFooter(doc, doc.getNumberOfPages());
    }
  }

  // Detailed Floor Numbering page(s)
  if ((propertySummary as any)?.floorNumbering?.floorNumberings) {
    const floorNumberings = (propertySummary as any).floorNumbering.floorNumberings as Record<string, string[]>;
    const floors = Object.keys(floorNumberings).sort((a, b) => Number(a) - Number(b));
    if (floors.length) {
      doc.addPage();
      addHeader(doc, 'Floor Numbering Details');
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      let yy = 60;
      const colGap = 14;
      const colW = (pageWidth - margin * 2 - colGap) / 2;
      const boxH = 120; // each floor block height
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      for (const floor of floors) {
        const flats = floorNumberings[floor] || [];
        // two columns layout
        const index = floors.indexOf(floor);
        const isLeft = index % 2 === 0;
        const x = isLeft ? margin : margin + colW + colGap;
        // page break when needed
        if (!isLeft && yy + boxH > pageHeight - margin - 20) {
          addFooter(doc, doc.getNumberOfPages());
          doc.addPage();
          addHeader(doc, 'Floor Numbering Details (cont.)');
          yy = 60;
        }
        if (isLeft && yy + boxH > pageHeight - margin - 20) {
          addFooter(doc, doc.getNumberOfPages());
          doc.addPage();
          addHeader(doc, 'Floor Numbering Details (cont.)');
          yy = 60;
        }
        // Draw block
        doc.setFont('helvetica', 'bold');
        doc.text(`Floor ${floor}`, x, yy - 6);
        doc.setDrawColor(229, 231, 235);
        doc.rect(x, yy, colW, boxH, 'S');
        // render flat numbers inside
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        const perRow = 4;
        const cellW = (colW - 12) / perRow;
        const cellH = 16;
        let cx = x + 6; let cy = yy + 18;
        flats.forEach((num, i) => {
          const label = num && num.trim() ? num.trim() : '-';
          doc.text(label, cx, cy);
          cx += cellW;
          if ((i + 1) % perRow === 0) { cx = x + 6; cy += cellH; }
        });
        if (!isLeft) { yy += boxH + 24; }
      }
      addFooter(doc, doc.getNumberOfPages());
    }
  }

  // Professional Tower Structure Visualization (ENHANCED & CONSISTENT)
  const towerConfig = (propertySummary as any).towerConfiguration || {};
  if (Object.keys(towerConfig).length > 0) {
    doc.addPage();
    addHeader(doc, 'Tower Structure Visualization');
    
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    let y = 60;
    
    // Get all towers and sort them consistently
    const towerEntries = Object.entries(towerConfig) as Array<[string, any]>;
    towerEntries.sort(([a], [b]) => Number(a) - Number(b));
    
    // Standardize tower visualization parameters
    const standardFloorHeight = 45;
    const standardFlatWidth = 32;
    const standardFlatHeight = 28;
    const standardFloorGap = 12;
    const standardTowerWidth = 280; // Fixed width for consistency
    const standardTowerStartX = (pageWidth - standardTowerWidth) / 2;
    
    // Draw each tower with consistent layout
    for (const [towerKey, tower] of towerEntries) {
      if (y > pageHeight - 400) {
        addFooter(doc, doc.getNumberOfPages());
        doc.addPage();
        addHeader(doc, 'Professional Tower Structure Visualization (cont.)');
        y = 60;
      }
      
      const totalFloors = Object.keys(tower?.floorConfigurations || {}).length;
      const totalFlats = Object.values(tower?.floorConfigurations || {}).reduce((s: number, fc: any) => s + (fc?.flatsCount || 0), 0);
      const flatsPerFloor = totalFloors > 0 ? Math.max(...Object.values(tower?.floorConfigurations || {}).map((fc: any) => fc?.flatsCount || 0)) : 0;
      const towerName = tower.towerName || `Tower ${towerKey}`;
      const status = totalFloors > 0 && totalFlats > 0 ? 'Configured' : 'Not Configured';
      const towerKeyNum = parseInt(String(towerKey), 10);
      
      // Consistent tower header with background
      doc.setFillColor(30, 136, 229);
      doc.rect(margin, y, pageWidth - margin * 2, 25, 'F');
      doc.setTextColor(255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text(`${towerName} - ${status}`, margin + 10, y + 17);
      doc.setTextColor(0, 0, 0);
      y += 35;
      
      if (totalFloors > 0 && tower.floorConfigurations) {
        // Consistent tower configuration summary box
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(229, 231, 235);
        doc.roundedRect(margin, y, pageWidth - margin * 2, 30, 4, 4, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text('Configuration Summary:', margin + 10, y + 12);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text(`Total Floors: ${totalFloors} | Flats per Floor: ${flatsPerFloor} | Total Flats: ${totalFlats}`, margin + 10, y + 25);
        y += 40;
        
        // Get floors and standardize the layout
        const floors = Object.keys(tower.floorConfigurations).sort((a, b) => Number(b) - Number(a)); // Top to bottom
        const maxFloors = Math.max(...towerEntries.map(([, t]) => Object.keys(t?.floorConfigurations || {}).length));
        const maxFlatsPerFloor = Math.max(...towerEntries.map(([, t]) => {
          const vals = Object.values(t?.floorConfigurations || {}) as any[];
          return vals.length ? Math.max(...vals.map(v => v?.flatsCount || 0)) : 0;
        }));
        
        // Draw consistent tower structure
        const towerVisualHeight = (maxFloors * (standardFloorHeight + standardFloorGap)) - standardFloorGap;
        
        // Draw tower outline with consistent dimensions
        doc.setDrawColor(100, 100, 100);
        doc.setLineWidth(2);
        doc.rect(standardTowerStartX, y, standardTowerWidth, towerVisualHeight, 'S');
        
        // Draw floors from top to bottom with consistent spacing
        for (let floorIndex = 0; floorIndex < floors.length; floorIndex++) {
          const floorNum = floors[floorIndex];
          const floorConfig = tower.floorConfigurations[floorNum];
          const flatsCount = floorConfig.flatsCount || 0;
          const roomNumbers = normalizeToArray<number>(floorConfig.roomNumbers);
          const groupData = normalizeToArray<any>(floorConfig.groupData);
          
          const floorY = y + (floorIndex * (standardFloorHeight + standardFloorGap));
          
          // Consistent floor label with background
          doc.setFillColor(59, 130, 246);
          doc.rect(standardTowerStartX - 60, floorY, 55, standardFloorHeight, 'F');
          doc.setTextColor(255);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.text(`Floor ${floorNum}`, standardTowerStartX - 35, floorY + standardFloorHeight/2 + 4, { align: 'center' });
          doc.setTextColor(0, 0, 0);
          
          // Consistent floor container
          doc.setFillColor(249, 250, 251);
          doc.setDrawColor(209, 213, 219);
          doc.rect(standardTowerStartX + 10, floorY + 5, standardTowerWidth - 20, standardFloorHeight - 10, 'FD');
          
          // Draw flats with better layout and clear connection representation
          if (flatsCount > 0) {
            // Calculate flat layout - try to fit all flats in one row first
            let flatsPerRow = flatsCount;
            let flatSpacing = (standardTowerWidth - 40) / flatsPerRow;
            
            // If flats are too narrow, use multiple rows
            if (flatSpacing < 25) {
              flatsPerRow = Math.min(4, flatsCount); // Max 4 per row for readability
              flatSpacing = (standardTowerWidth - 40) / flatsPerRow;
            }
            
            for (let flatIndex = 0; flatIndex < flatsCount; flatIndex++) {
              const row = Math.floor(flatIndex / flatsPerRow);
              const col = flatIndex % flatsPerRow;
              
              const flatX = standardTowerStartX + 15 + (col * flatSpacing);
              const flatY = floorY + 8 + (row * (standardFlatHeight + 5));
              
              // Get flat connection info
              const flatId = `${towerKey}_${floorNum}_${flatIndex}`;
              const flatConnections = (propertySummary as any).flatConnections || {};
              const connectionGroups = (propertySummary as any).connectionGroups || {};
              
              // Find if this flat has connections
              const hasConnections = Object.values(flatConnections).some((conn: any) => (
                (parseInt(String(conn.tower1), 10) === towerKeyNum && parseInt(String(conn.floor1), 10) === parseInt(String(floorNum), 10) && parseInt(String(conn.flat1), 10) === flatIndex) ||
                (parseInt(String(conn.tower2), 10) === towerKeyNum && parseInt(String(conn.floor2), 10) === parseInt(String(floorNum), 10) && parseInt(String(conn.flat2), 10) === flatIndex)
              ));
              
              // Find connection group
              const flatGroup = Object.values(connectionGroups).find((group: any) => 
                group.flats.some((f: any) => f.flatId === flatId)
              );
              
              // Enhanced flat container with clear connection representation
              if (flatGroup) {
                // Connected flat - use group color with better visibility
                const color = (flatGroup as any).color || '#8b5cf6';
                const rgb = hexToRgb(color);
                doc.setFillColor(rgb.r, rgb.g, rgb.b);
                doc.setDrawColor(rgb.r, rgb.g, rgb.b);
                doc.setLineWidth(3); // Thicker border for connected flats
              } else {
                // Normal flat
                doc.setFillColor(255, 255, 255);
                doc.setDrawColor(100, 100, 100);
                doc.setLineWidth(1);
              }
              
              // Draw flat rectangle
              doc.rect(flatX, flatY, flatSpacing - 5, standardFlatHeight - 5, 'FD');
              
              // Flat number with room number - make it more visible
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(9);
              const roomNumber = roomNumbers[flatIndex];
              const flatLabel = roomNumber ? `R${roomNumber}` : `F${flatIndex + 1}`;
              
              // Set text color based on background
              if (flatGroup) {
                doc.setTextColor(255, 255, 255); // White text on colored background
              } else {
                doc.setTextColor(0, 0, 0); // Black text on white background
              }
              
              doc.text(flatLabel, flatX + (flatSpacing - 5) / 2, flatY + 12, { align: 'center' });
              doc.setTextColor(0, 0, 0); // Reset text color

              // If we have a saved analysis with an image, render it as a thumbnail inside the flat box
              const saved = getSavedFlatAnalysis(flatId);
              if (saved && saved.imageUrl) {
                // Leave space at bottom for 1-2 info lines
                const thumbH = standardFlatHeight - 16;
                await addImageIntoBox(doc, saved.imageUrl, flatX + 2, flatY + 2, flatSpacing - 9, thumbH);
                // Under-image info: show up to 2 area directions (Bathroom, Kitchen, Bedroom etc.)
                try {
                  const topAreas = Array.isArray(saved.areas) ? saved.areas.slice(0, 2) : [];
                  if (topAreas.length) {
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(6);
                    const infoY = flatY + standardFlatHeight - 6;
                    const text = topAreas.map((a: any) => `${a.type}: ${a.direction || '-'}`).join(' • ');
                    doc.text(text, flatX + 3, infoY, { maxWidth: flatSpacing - 12 });
                  }
                } catch {}
              }
              
              // Enhanced connection indicators
              if (hasConnections) {
                // Large connection dot with better visibility
                doc.setFillColor(255, 0, 0); // Red dot for connections
                doc.circle(flatX + flatSpacing - 12, flatY + 5, 4, 'F');
                
                // Connection indicator text
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6);
                doc.setTextColor(255, 0, 0);
                doc.text('🔗', flatX + flatSpacing - 15, flatY + 8);
                doc.setTextColor(0, 0, 0);
                
                // Group indicator with better positioning
                if (flatGroup) {
                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(7);
                  doc.setTextColor(255, 255, 255);
                  doc.text((flatGroup as any).name, flatX + 3, flatY + standardFlatHeight - 3);
                  doc.setTextColor(0, 0, 0);
                }
              }
              
              // Add flat index for debugging (remove in production)
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(6);
              doc.setTextColor(100, 100, 100);
              doc.text(`${flatIndex}`, flatX + 2, flatY + 2);
              doc.setTextColor(0, 0, 0);
            }
          } else {
            // No flats configured for this floor
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(150, 150, 150);
            doc.text('No flats configured', standardTowerStartX + 20, floorY + standardFloorHeight/2);
            doc.setTextColor(0, 0, 0);
          }
        }
        
        y += towerVisualHeight + 20;
        
        // Add connection legend for better understanding
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text('Connection Legend:', margin, y);
        y += 20;
        
        // Legend items
        const legendItems = [
          { color: [255, 255, 255], border: [100, 100, 100], text: 'Normal Flat', description: 'No connections' },
          { color: [139, 92, 246], border: [139, 92, 246], text: 'Connected Flat', description: 'Part of a connection group' },
          { color: [255, 0, 0], border: [255, 0, 0], text: '🔗 Connection Dot', description: 'Has active connections' }
        ];
        
        legendItems.forEach((item, index) => {
          const legendX = margin + (index * 150);
          const legendY = y;
          
          // Draw legend box
          doc.setFillColor(item.color[0], item.color[1], item.color[2]);
          doc.setDrawColor(item.border[0], item.border[1], item.border[2]);
          doc.setLineWidth(2);
          doc.rect(legendX, legendY, 20, 15, 'FD');
          
          // Add connection dot if needed
          if (item.text.includes('🔗')) {
            doc.setFillColor(255, 0, 0);
            doc.circle(legendX + 15, legendY + 5, 3, 'F');
          }
          
          // Legend text
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(0, 0, 0);
          doc.text(item.text, legendX + 25, legendY + 8);
          
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.text(item.description, legendX + 25, legendY + 18);
        });
        
        y += 40;
        
        // Enhanced floor information table with connection details
        if (floors.length > 0) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(12);
          doc.text('Floor Details & Connections:', margin, y);
          y += 20;
          
          const tableCols = [
            { label: 'Floor', w: 50 },
            { label: 'Flats', w: 50 },
            { label: 'Room Numbers', w: 120 },
            { label: 'Connections', w: 80 },
            { label: 'Groups', w: 80 },
            { label: 'Connected Flats', w: 100 },
            { label: 'Status', w: 80 }
          ];
          
          const tableWidth = tableCols.reduce((sum, col) => sum + col.w, 0);
          const tableStartX = (pageWidth - tableWidth) / 2;
          
          // Table header
          doc.setFillColor(243, 244, 246);
          doc.rect(tableStartX, y, tableWidth, 20, 'F');
          let x = tableStartX;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          tableCols.forEach(col => {
            doc.text(col.label, x + 3, y + 14);
            x += col.w;
          });
          y += 20;
          
          // Table rows with enhanced connection information
          floors.forEach(floorNum => {
            const floorConfig = tower.floorConfigurations[floorNum];
            const flatsCount = floorConfig.flatsCount || 0;
            const roomNumbers = normalizeToArray<number>(floorConfig.roomNumbers);
            const groupData = normalizeToArray<any>(floorConfig.groupData);
            
            // Count connections for this floor
            const floorConnections = Object.values((propertySummary as any).flatConnections || {}).filter((conn: any) => 
              parseInt(String(conn.tower1), 10) === towerKeyNum && parseInt(String(conn.floor1), 10) === parseInt(String(floorNum), 10)
            ).length;
            
            // Find connected flats on this floor
            const connectedFlatsOnFloor: string[] = [];
            Object.values((propertySummary as any).flatConnections || {}).forEach((conn: any) => {
              if (parseInt(String(conn.tower1), 10) === towerKeyNum && parseInt(String(conn.floor1), 10) === parseInt(String(floorNum), 10)) {
                connectedFlatsOnFloor.push(`F${conn.flat1 + 1}`);
              }
              if (parseInt(String(conn.tower2), 10) === towerKeyNum && parseInt(String(conn.floor2), 10) === parseInt(String(floorNum), 10)) {
                connectedFlatsOnFloor.push(`F${conn.flat2 + 1}`);
              }
            });
            
            // Find linked floors (floors with similar configurations)
            const linkedFloors = floors.filter(f => {
              if (f === floorNum) return false;
              const otherFloorConfig = tower.floorConfigurations[f];
              return otherFloorConfig && 
                     otherFloorConfig.flatsCount === flatsCount &&
                     JSON.stringify(otherFloorConfig.groupData) === JSON.stringify(groupData);
            });
            
            // Determine floor status
            let floorStatus = 'Normal';
            if (floorConnections > 0) {
              floorStatus = 'Connected';
            } else if (linkedFloors.length > 0) {
              floorStatus = 'Similar';
            }
            
            doc.setDrawColor(229, 231, 235);
            doc.rect(tableStartX, y, tableWidth, 16, 'S');
            
            x = tableStartX;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            
            // Floor number
            doc.text(floorNum.toString(), x + 3, y + 11);
            x += tableCols[0].w;
            
            // Flats count
            doc.text(flatsCount.toString(), x + 3, y + 11);
            x += tableCols[1].w;
            
            // Room numbers
            const safeRooms = normalizeToArray<number>(roomNumbers);
            const roomList = safeRooms.slice(0, 3).map(r => `R${r}`).join(', ') + (safeRooms.length > 3 ? '...' : '');
            doc.text(roomList, x + 3, y + 11);
            x += tableCols[2].w;
            
            // Connections
            doc.text(floorConnections.toString(), x + 3, y + 11);
            x += tableCols[3].w;
            
            // Groups
            const groupList = groupData.length > 0 ? `${groupData.length}` : '0';
            doc.text(groupList, x + 3, y + 11);
            x += tableCols[4].w;
            
            // Connected flats
            const connectedList = connectedFlatsOnFloor.length > 0 ? connectedFlatsOnFloor.join(', ') : 'None';
            doc.text(connectedList, x + 3, y + 11);
            x += tableCols[5].w;
            
            // Status
            doc.setFont('helvetica', 'bold');
            if (floorStatus === 'Connected') {
              doc.setTextColor(0, 128, 0); // Green for connected
            } else if (floorStatus === 'Similar') {
              doc.setTextColor(255, 165, 0); // Orange for similar
            } else {
              doc.setTextColor(100, 100, 100); // Gray for normal
            }
            doc.text(floorStatus, x + 3, y + 11);
            doc.setTextColor(0, 0, 0);
            
            y += 16;
          });
          
          y += 20;
        }
        
      } else {
        // Consistent not configured tower display
        doc.setFillColor(254, 242, 242);
        doc.setDrawColor(252, 165, 165);
        doc.roundedRect(margin, y, pageWidth - margin * 2, 40, 4, 4, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(12);
        doc.setTextColor(153, 27, 27);
        doc.text('Tower not configured - No structure data available', margin + 10, y + 25);
        doc.setTextColor(0, 0, 0);
        y += 50;
      }
    }
    
    addFooter(doc, doc.getNumberOfPages());
  }

  // Per-Tower Floor Catalog: every flat image with directions, structured
  if (Object.keys(towerConfig).length > 0) {
    const towerEntries = Object.entries(towerConfig) as Array<[string, any]>;
    towerEntries.sort(([a], [b]) => Number(a) - Number(b));

    for (const [towerKey, tower] of towerEntries) {
      const floors = Object.keys(tower?.floorConfigurations || {}).sort((a, b) => Number(a) - Number(b));
      for (const floorNum of floors) {
        doc.addPage();
        addHeader(doc, `Tower ${towerKey} • Floor ${floorNum}`, 'Flat Images with Directions');
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 20;
        const topY = 60;
        const cols = 3; // three cards per row for readability
        const gap = 12;
        const cardW = (pageWidth - margin * 2 - gap * (cols - 1));
        const cardWEach = cardW / cols;
        const cardH = 220;
        let x = margin;
        let y = topY;

        const flatsCount = tower?.floorConfigurations?.[floorNum]?.flatsCount || 0;
        for (let flatIndex = 0; flatIndex < flatsCount; flatIndex++) {
          // Page break
          if (y + cardH > pageHeight - margin) {
            addFooter(doc, doc.getNumberOfPages());
            doc.addPage();
            addHeader(doc, `Tower ${towerKey} • Floor ${floorNum}`, 'Flat Images with Directions (cont.)');
            x = margin; y = topY;
          }

          // Card container
          doc.setDrawColor(229, 231, 235);
          doc.roundedRect(x, y, cardWEach, cardH, 6, 6, 'S');

          // Header
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          const label = `Flat ${flatIndex + 1}`;
          doc.text(label, x + 8, y + 16);

          // Image box
          const imgX = x + 8;
          const imgY = y + 22;
          const imgW = cardWEach - 16;
          const imgH = 130;
          const flatId = `${towerKey}_${floorNum}_${flatIndex}`;
          const saved = getSavedFlatAnalysis(flatId);
          if (saved && saved.imageUrl) {
            try { await addImageIntoBox(doc, saved.imageUrl, imgX, imgY, imgW, imgH); } catch {}
          } else {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.text('No image saved', imgX + 4, imgY + 12);
          }

          // Directions list (areas)
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.text('Directions:', x + 8, y + 22 + imgH + 14);
          doc.setFont('helvetica', 'normal');
          const normalized = normalizeAreas(saved?.areas);
          const enriched = computeDirectionsIfMissing(saved, normalized as any);
          const lines: string[] = enriched.slice(0, 6).map(a => `${a.type}: ${a.direction && a.direction !== '-' ? a.direction : 'N/A'}`);
          if (lines.length) {
            const wrapped = doc.splitTextToSize(lines.join('  •  '), cardWEach - 16);
            doc.text(wrapped, x + 8, y + 22 + imgH + 28);
          } else {
            doc.text('—', x + 8, y + 22 + imgH + 28);
          }

          // Advance position
          x += cardWEach + gap;
          if ((flatIndex + 1) % cols === 0) { x = margin; y += cardH + gap; }
        }
        addFooter(doc, doc.getNumberOfPages());
      }
    }
  }

  // Helper function to convert hex to RGB
  function hexToRgb(hex: string) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 139, g: 92, b: 246 };
  }

  // Comprehensive Detailed Information Section (EVERYTHING FROM WEBSITE)
  doc.addPage();
  addHeader(doc, 'Comprehensive Project Details - All Website Data');
  
  let yDetail = 60;
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;

  // 1. Complete Property Details
  yDetail = drawSectionHeader(doc, 'Complete Property Information', yDetail);
  yDetail = addKeyValueRows(doc, [
    { label: 'Project Name', value: (propertySummary as any).projectName || 'N/A' },
    { label: 'Client Name', value: (propertySummary as any).clientName || 'N/A' },
    { label: 'Usage Type', value: (propertySummary as any).usageType || 'N/A' },
    { label: 'Sector / Locality', value: (propertySummary as any).sectorLocality || 'N/A' },
    { label: 'City', value: (propertySummary as any).city || 'N/A' },
    { label: 'State', value: (propertySummary as any).state || 'N/A' },
    { label: 'Country', value: (propertySummary as any).country || 'N/A' },
    { label: 'Latitude', value: (propertySummary as any).latitude || 'N/A' },
    { label: 'Longitude', value: (propertySummary as any).longitude || 'N/A' },
    { label: 'Full Address', value: (propertySummary as any).fullAddress || 'N/A' },
    { label: 'Pin Code', value: (propertySummary as any).pinCode || 'N/A' },
    { label: 'Total Blocks/Towers', value: (propertySummary as any).totalBlocks || 'N/A' },
    { label: 'Project Status', value: (propertySummary as any).projectStatus || 'N/A' },
    { label: 'Construction Type', value: (propertySummary as any).constructionType || 'N/A' },
    { label: 'Completion Date', value: (propertySummary as any).completionDate || 'N/A' },
  ], yDetail + 6);

  // 2. Complete Flat Details
  const flatDetails = (propertySummary as any).flatDetails || {};
  yDetail = drawSectionHeader(doc, 'Complete Flat Information', yDetail + 6);
  yDetail = addKeyValueRows(doc, [
    { label: 'Tower Number', value: flatDetails.towerNo || 'N/A' },
    { label: 'Unit Number', value: flatDetails.unitNo || 'N/A' },
    { label: 'Property Type', value: flatDetails.propertyType || 'N/A' },
    { label: 'Area (Sq. Feet)', value: flatDetails.area || 'N/A' },
    { label: 'Total Floors', value: flatDetails.totalFloors || 'N/A' },
    { label: 'Default Flats per Floor', value: flatDetails.defaultFlatsPerFloor || 'N/A' },
    { label: 'Bedrooms', value: flatDetails.bedrooms || 'N/A' },
    { label: 'Bathrooms', value: flatDetails.bathrooms || 'N/A' },
    { label: 'Balconies', value: flatDetails.balconies || 'N/A' },
    { label: 'Parking Spaces', value: flatDetails.parkingSpaces || 'N/A' },
    { label: 'Facing Direction', value: flatDetails.facingDirection || 'N/A' },
    { label: 'Floor Type', value: flatDetails.floorType || 'N/A' },
    { label: 'Furnishing Status', value: flatDetails.furnishingStatus || 'N/A' },
  ], yDetail + 6);

  // 3. Complete Floor Similarity Details
  const floorSimilarity = (propertySummary as any).floorSimilarity || {};
  yDetail = drawSectionHeader(doc, 'Complete Floor Similarity Configuration', yDetail + 6);
  yDetail = addKeyValueRows(doc, [
    { label: 'All Floors Same', value: floorSimilarity.allFloorsAreSame ? 'Yes' : 'No' },
    { label: 'Default Flats per Floor', value: floorSimilarity.defaultFlatsPerFloor || 'N/A' },
    { label: 'Different Floors Count', value: floorSimilarity.differentFloors?.length || 0 },
    { label: 'Different Floors List', value: floorSimilarity.differentFloors?.join(', ') || 'None' },
    { label: 'Configuration Method', value: floorSimilarity.configurationMethod || 'Manual' },
    { label: 'Last Updated', value: floorSimilarity.lastUpdated || 'N/A' },
  ], yDetail + 6);

  // 4. Complete Floor Numbering Details
  const floorNumbering = (propertySummary as any).floorNumbering || {};
  yDetail = drawSectionHeader(doc, 'Complete Floor Numbering Configuration', yDetail + 6);
  yDetail = addKeyValueRows(doc, [
    { label: 'Total Floors', value: floorNumbering.totalFloors || 'N/A' },
    { label: 'Default Flats per Floor', value: floorNumbering.defaultFlatsPerFloor || 'N/A' },
    { label: 'Numbering System', value: floorNumbering.numberingSystem || 'Sequential' },
    { label: 'Starting Number', value: floorNumbering.startingNumber || '1' },
    { label: 'Numbering Pattern', value: floorNumbering.numberingPattern || 'F1, F2, F3...' },
    { label: 'Custom Numbering', value: floorNumbering.customNumbering ? 'Yes' : 'No' },
  ], yDetail + 6);

  // 5. Complete Tower Configuration Details
  if (Object.keys(towerConfig).length > 0) {
    yDetail = drawSectionHeader(doc, 'Complete Tower Configuration Details', yDetail + 6);
    
    Object.values(towerConfig).forEach((tower: any) => {
      const towerName = tower.towerName || `Tower ${tower.towerNumber}`;
      yDetail = addKeyValueRows(doc, [
        { label: `${towerName} - Status`, value: tower.isConfigured ? '✅ Configured' : '○ Not Configured' },
        { label: `${towerName} - Total Floors`, value: tower.totalFloors || 0 },
        { label: `${towerName} - Flats per Floor`, value: tower.flatsPerFloor || 0 },
        { label: `${towerName} - Total Flats`, value: (tower.totalFloors || 0) * (tower.flatsPerFloor || 0) },
        { label: `${towerName} - Configuration Date`, value: tower.configurationDate || 'N/A' },
        { label: `${towerName} - Last Modified`, value: tower.lastModified || 'N/A' },
      ], yDetail + 6);
    });
  }

  // 6. Complete Room Numbering Details
  const globalRoomNumbers = (propertySummary as any).globalRoomNumbers || {};
  if (Object.keys(globalRoomNumbers).length > 0) {
    yDetail = drawSectionHeader(doc, 'Complete Room Numbering Details', yDetail + 6);
    yDetail = addKeyValueRows(doc, [
      { label: 'Total Rooms Numbered', value: Object.keys(globalRoomNumbers).length },
      { label: 'Numbering System', value: 'Global Sequential (R1, R2, R3...)' },
      { label: 'Auto-Generated', value: 'Yes' },
      { label: 'Unique Across Towers', value: 'Yes' },
      { label: 'Last Generated', value: new Date().toLocaleString() },
    ], yDetail + 6);
  }

  // 7. Complete Flat Connection Details
  const flatConnections = (propertySummary as any).flatConnections || {};
  const connectionGroups = (propertySummary as any).connectionGroups || {};
  if (Object.keys(flatConnections).length > 0 || Object.keys(connectionGroups).length > 0) {
    yDetail = drawSectionHeader(doc, 'Complete Flat Connection Details', yDetail + 6);
    yDetail = addKeyValueRows(doc, [
      { label: 'Total Connections', value: Object.keys(flatConnections).length },
      { label: 'Connection Groups', value: Object.keys(connectionGroups).length },
      { label: 'Connection System', value: 'Interactive Click-to-Connect' },
      { label: 'Connection Types', value: 'Same Flat, Mirror Image, Similar Layout' },
      { label: 'Visual Indicators', value: 'Color-coded groups with connection dots' },
    ], yDetail + 6);
  }

  // 8. Upload Information
  const uploads = (propertySummary as any).uploads || {};
  yDetail = drawSectionHeader(doc, 'Complete Upload Information', yDetail + 6);
  yDetail = addKeyValueRows(doc, [
    { label: 'Flat Template Uploaded', value: uploads.flatTemplate ? 'Yes' : 'No' },
    { label: 'Tower Floor Plan Uploaded', value: uploads.towerFloorPlan ? 'Yes' : 'No' },
    { label: 'Particular Flat Plan Uploaded', value: uploads.particularFlatPlan ? 'Yes' : 'No' },
    { label: 'Total Files Uploaded', value: Object.values(uploads).filter(Boolean).length },
    { label: 'Upload Date', value: uploads.uploadDate || 'N/A' },
  ], yDetail + 6);

  // 9. Analysis Information
  if (analysisReport) {
    yDetail = drawSectionHeader(doc, 'Complete Analysis Information', yDetail + 6);
    yDetail = addKeyValueRows(doc, [
      { label: 'Analysis Completed', value: 'Yes' },
      { label: 'Total Areas Detected', value: analysisReport.areas?.length || 0 },
      { label: 'North Direction', value: analysisReport.north ? 'Detected' : 'Not Detected' },
      { label: 'Direction Rotation', value: analysisReport.directionRotationDeg ? `${analysisReport.directionRotationDeg}°` : 'N/A' },
      { label: 'Guidance Source', value: analysisReport.guidanceSource || 'N/A' },
      { label: 'Analysis Date', value: new Date().toLocaleString() },
    ], yDetail + 6);
  }

  // 10. System Information
  yDetail = drawSectionHeader(doc, 'System & Generation Information', yDetail + 6);
  yDetail = addKeyValueRows(doc, [
    { label: 'Report Generated On', value: new Date().toLocaleString() },
    { label: 'Data Version', value: '3.0' },
    { label: 'PDF Version', value: 'Enhanced Professional' },
    { label: 'Total Pages', value: 'Variable based on data' },
    { label: 'Generated By', value: 'Real Estate Analysis System' },
    { label: 'Report Type', value: 'Comprehensive Project Report' },
  ], yDetail + 6);

  addFooter(doc, doc.getNumberOfPages());

  // Remove separate snapshot page to avoid duplicates. The merged image will be shown on the analysis page.

  // Analysis page with image on right and data on left
  if (analysisReport?.mergedImageDataUrl || analysisCanvas) {
    const exportCanvas = document.createElement('canvas');
    if (analysisCanvas) {
      exportCanvas.width = analysisCanvas.width;
      exportCanvas.height = analysisCanvas.height;
    } else {
      // Fallback sensible size if only provided data URL
      exportCanvas.width = 1200;
      exportCanvas.height = 800;
    }
    const ectx = exportCanvas.getContext('2d');
    let dataUrl = analysisReport?.mergedImageDataUrl || null;
    if (!dataUrl && ectx && analysisCanvas) {
      ectx.drawImage(analysisCanvas, 0, 0);
      if (overlayCanvas) { ectx.drawImage(overlayCanvas, 0, 0); }
      dataUrl = exportCanvas.toDataURL('image/png');
    }
    doc.addPage();
    addHeader(doc, 'Floor Plan Analysis');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const contentTop = 60;
    const gap = 14;
    const rightW = Math.floor((pageWidth - margin * 2) * 0.48);
    const leftW = (pageWidth - margin * 2) - rightW - gap;
    const rightX = margin + leftW + gap;
    // Right: image boxed
    const boxH = pageHeight - contentTop - margin - 10;
    if (dataUrl) {
      doc.setDrawColor(229, 231, 235);
      doc.rect(rightX, contentTop, rightW, boxH, 'S');
      await addImageIntoBox(doc, dataUrl, rightX, contentTop, rightW, boxH);
    }

    // Left: analysis details and table stacked
    let yA = drawSectionHeader(doc, 'Analysis Details', contentTop);
    doc.setFontSize(10);
    const details: string[] = [];
    // Describe North in friendly terms rather than raw XY
    if (analysisReport?.north && analysisReport?.center) {
      const dx = analysisReport.north.x - analysisReport.center.x;
      const dy = analysisReport.north.y - analysisReport.center.y;
      const angle = Math.atan2(dy, dx); // radians
      const labels = ['E','ENE','NE','NNE','N','NNW','NW','WNW','W','WSW','SW','SSW','S','SSE','SE','ESE'];
      let idx = Math.round(((angle + Math.PI) / (2 * Math.PI)) * 16) % 16; // map [-pi,pi] to [0,16)
      const friendlyNorth = labels[idx] || 'N';
      details.push(`North direction: ${friendlyNorth} (tilt applied)`);
    }
    if (typeof analysisReport?.directionRotationDeg === 'number') details.push(`Direction rotation: ${analysisReport.directionRotationDeg}°`);
    if (analysisReport?.guidanceSource) details.push(`Guidance: ${analysisReport.guidanceSource}`);
    if (details.length) { doc.text(details.join('  •  '), margin + 2, yA); yA += 14; }
    if (analysisReport?.areas && analysisReport.areas.length) {
      // Quick headline facts derived from areas
      const counts = analysisReport.areas.reduce<Record<string, number>>((acc, a) => { acc[a.type] = (acc[a.type] || 0) + 1; return acc; }, {});
      const facts = Object.entries(counts).map(([t, n]) => `${t}: ${n}`).join('  •  ');
      if (facts) { doc.setFont('helvetica', 'normal'); doc.text(facts, margin + 2, yA); yA += 14; }
      // Ensure there is enough space in left column; otherwise continue on next page (no image)
      const leftBottom = pageHeight - margin - 10;
      if (yA + 60 > leftBottom) {
        addFooter(doc, doc.getNumberOfPages());
        doc.addPage();
        addHeader(doc, 'Floor Plan Analysis (cont.)');
        yA = 60;
      }
      yA = drawSectionHeader(doc, 'Spaces (Table)', yA + 6);
      const leftX = margin; // left column start
      const leftWidth = leftW; // constrain table to left column width
      yA = drawAnalysisTable(doc, analysisReport.areas, yA + 6, leftX, leftWidth);
    }
    addFooter(doc, doc.getNumberOfPages());
  }

  // Save (guard errors)
  try {
    doc.save(fileName);
  } catch (e) {
    console.error('Failed to save PDF', e);
    throw new Error('PDF generation failed. Please verify images are accessible and try again.');
  }
}

export async function buildAndDownloadJson(options: {
  projectTitle?: string;
  propertySummary?: any;
  uploadedPreviews?: UploadedPreviews;
  analysisReport?: AnalysisReport;
  fileName?: string; // defaults to report.json
}) {
  const {
    projectTitle = 'Floor Plan Report',
    propertySummary,
    uploadedPreviews,
    analysisReport,
    fileName = 'comprehensive-project-data.json',
  } = options;

  // Create comprehensive data structure with ALL website data
  const summary: any = propertySummary ? { ...propertySummary } : {};
  
  // Preserve original uploads metadata (names/sizes/types) so JSON reflects everything entered
  const toMeta = (f: any) => f && typeof File !== 'undefined' && f instanceof File
    ? { name: f.name, size: f.size, type: f.type }
    : (f && f.name ? { name: f.name, size: f.size, type: f.type } : (f ? { present: true } : null));
  
  if (summary && summary.uploads) {
    summary.uploadsMetadata = {
      flatTemplate: toMeta(summary.uploads.flatTemplate),
      towerFloorPlan: toMeta(summary.uploads.towerFloorPlan),
      particularFlatPlan: toMeta(summary.uploads.particularFlatPlan),
    };
  }

  // Avoid embedding large base64 in JSON
  const safeAnalysis: any = analysisReport ? { ...analysisReport } : undefined;
  if (safeAnalysis && safeAnalysis.mergedImageDataUrl) {
    safeAnalysis.mergedImageDataUrl = '[embedded-in-pdf-only]';
  }

  // Create comprehensive JSON structure with ALL data
  const comprehensiveData = {
    // Project Information
    projectInfo: {
      projectTitle,
      createdAt: new Date().toISOString(),
      dataVersion: '3.0',
      exportType: 'Comprehensive Project Data',
      generatedBy: 'Real Estate Analysis System'
    },

    // Complete Property Details
    propertyDetails: {
      basicInfo: {
        projectName: summary?.projectName || null,
        clientName: summary?.clientName || null,
        usageType: summary?.usageType || null,
        sectorLocality: summary?.sectorLocality || null,
        city: summary?.city || null,
        state: summary?.state || null,
        country: summary?.country || null,
        latitude: summary?.latitude || null,
        longitude: summary?.longitude || null,
        fullAddress: summary?.fullAddress || null,
        pinCode: summary?.pinCode || null,
        totalBlocks: summary?.totalBlocks || null,
        projectStatus: summary?.projectStatus || null,
        constructionType: summary?.constructionType || null,
        completionDate: summary?.completionDate || null
      },
      
      flatDetails: {
        towerNo: summary?.flatDetails?.towerNo || null,
        unitNo: summary?.flatDetails?.unitNo || null,
        propertyType: summary?.flatDetails?.propertyType || null,
        area: summary?.flatDetails?.area || null,
        totalFloors: summary?.flatDetails?.totalFloors || null,
        defaultFlatsPerFloor: summary?.flatDetails?.defaultFlatsPerFloor || null,
        bedrooms: summary?.flatDetails?.bedrooms || null,
        bathrooms: summary?.flatDetails?.bathrooms || null,
        balconies: summary?.flatDetails?.balconies || null,
        parkingSpaces: summary?.flatDetails?.parkingSpaces || null,
        facingDirection: summary?.flatDetails?.facingDirection || null,
        floorType: summary?.flatDetails?.floorType || null,
        furnishingStatus: summary?.flatDetails?.furnishingStatus || null
      }
    },

    // Complete Floor Similarity Configuration
    floorSimilarity: {
      configuration: {
        allFloorsAreSame: summary?.floorSimilarity?.allFloorsAreSame || false,
        defaultFlatsPerFloor: summary?.floorSimilarity?.defaultFlatsPerFloor || null,
        differentFloors: summary?.floorSimilarity?.differentFloors || [],
        configurationMethod: summary?.floorSimilarity?.configurationMethod || 'Manual',
        lastUpdated: summary?.floorSimilarity?.lastUpdated || null
      },
      
      floorConfigurations: summary?.floorSimilarity?.floorConfigurations || {},
      flatGroups: summary?.floorSimilarity?.flatGroups || {}
    },

    // Complete Floor Numbering Configuration
    floorNumbering: {
      configuration: {
        totalFloors: summary?.floorNumbering?.totalFloors || null,
        defaultFlatsPerFloor: summary?.floorNumbering?.defaultFlatsPerFloor || null,
        numberingSystem: summary?.floorNumbering?.numberingSystem || 'Sequential',
        startingNumber: summary?.floorNumbering?.startingNumber || '1',
        numberingPattern: summary?.floorNumbering?.numberingPattern || 'F1, F2, F3...',
        customNumbering: summary?.floorNumbering?.customNumbering || false
      },
      
      floorNumberings: summary?.floorNumbering?.floorNumberings || {}
    },

    // Complete Tower Configuration (NEW)
    towerConfiguration: {
      overview: {
        totalTowers: Object.keys(summary?.towerConfiguration || {}).length,
        configuredTowers: Object.values(summary?.towerConfiguration || {}).filter((tower: any) => tower.isConfigured).length,
        configurationStatus: Object.values(summary?.towerConfiguration || {}).every((tower: any) => tower.isConfigured) ? 'Complete' : 'Partial'
      },
      
      towers: summary?.towerConfiguration || {}
    },

    // Complete Room Numbering System (NEW)
    roomNumbering: {
      system: {
        totalRoomsNumbered: Object.keys(summary?.globalRoomNumbers || {}).length,
        numberingSystem: 'Global Sequential (R1, R2, R3...)',
        autoGenerated: true,
        uniqueAcrossTowers: true,
        lastGenerated: new Date().toISOString()
      },
      
      roomNumbers: summary?.globalRoomNumbers || {},
      
      // Organized by tower
      roomsByTower: (() => {
        const roomsByTower: Record<string, Array<{flat: string, room: number}>> = {};
        Object.entries(summary?.globalRoomNumbers || {}).forEach(([flatId, roomNumber]) => {
          const [tower, floor, flat] = flatId.split('_');
          const towerKey = `Tower ${tower}`;
          if (!roomsByTower[towerKey]) roomsByTower[towerKey] = [];
          roomsByTower[towerKey].push({
            flat: `F${floor}F${parseInt(flat) + 1}`,
            room: roomNumber as number
          });
        });
        
        // Sort rooms by number within each tower
        Object.keys(roomsByTower).forEach(tower => {
          roomsByTower[tower].sort((a, b) => a.room - b.room);
        });
        
        return roomsByTower;
      })()
    },

    // Complete Flat Connections & Grouping (NEW)
    flatConnections: {
      overview: {
        totalConnections: Object.keys(summary?.flatConnections || {}).length,
        connectionGroups: Object.keys(summary?.connectionGroups || {}).length,
        connectionSystem: 'Interactive Click-to-Connect',
        connectionTypes: ['Same Flat', 'Mirror Image', 'Similar Layout'],
        visualIndicators: 'Color-coded groups with connection dots'
      },
      
      connections: summary?.flatConnections || {},
      connectionGroups: summary?.connectionGroups || {},
      
      // Organized by tower
      connectionsByTower: (() => {
        const connectionsByTower: Record<string, any[]> = {};
        Object.values(summary?.flatConnections || {}).forEach((conn: any) => {
          const towerKey = `Tower ${conn.tower1}`;
          if (!connectionsByTower[towerKey]) connectionsByTower[towerKey] = [];
          connectionsByTower[towerKey].push(conn);
        });
        return connectionsByTower;
      })()
    },

    // Complete Upload Information
    uploads: {
      files: {
        flatTemplate: summary?.uploads?.flatTemplate ? 'Uploaded' : 'Not Uploaded',
        towerFloorPlan: summary?.uploads?.towerFloorPlan ? 'Uploaded' : 'Not Uploaded',
        particularFlatPlan: summary?.uploads?.particularFlatPlan ? 'Uploaded' : 'Not Uploaded'
      },
      
      metadata: summary?.uploadsMetadata || {},
      totalFilesUploaded: Object.values(summary?.uploads || {}).filter(Boolean).length,
      uploadDate: summary?.uploads?.uploadDate || null
    },

    // Complete Analysis Information
    analysis: {
      completed: !!analysisReport,
      totalAreasDetected: analysisReport?.areas?.length || 0,
      northDirection: analysisReport?.north ? 'Detected' : 'Not Detected',
      directionRotation: analysisReport?.directionRotationDeg ? `${analysisReport.directionRotationDeg}°` : null,
      guidanceSource: analysisReport?.guidanceSource || null,
      analysisDate: new Date().toISOString(),
      
      // Area analysis
      areas: analysisReport?.areas || [],
      areaCounts: (() => {
        const counts: Record<string, number> = {};
        (analysisReport?.areas || []).forEach((area: any) => {
          counts[area.type] = (counts[area.type] || 0) + 1;
        });
        return counts;
      })()
    },

    // System Information
    systemInfo: {
      reportGeneratedOn: new Date().toISOString(),
      dataVersion: '3.0',
      jsonVersion: 'Enhanced Comprehensive',
      generatedBy: 'Real Estate Analysis System',
      reportType: 'Comprehensive Project Data Export',
      totalDataPoints: (() => {
        let count = 0;
        count += Object.keys(summary?.globalRoomNumbers || {}).length; // Room numbers
        count += Object.keys(summary?.flatConnections || {}).length; // Connections
        count += Object.keys(summary?.connectionGroups || {}).length; // Groups
        count += Object.keys(summary?.towerConfiguration || {}).length; // Towers
        count += (analysisReport?.areas || []).length; // Analysis areas
        return count;
      })()
    },

    // Legacy compatibility (keeping original structure for backward compatibility)
    legacy: {
      propertySummary: summary,
      floorSimilarity: summary?.floorSimilarity || undefined,
      floorNumbering: summary?.floorNumbering || undefined,
      analysisReport: safeAnalysis
    }
  };

  const blob = new Blob([JSON.stringify(comprehensiveData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default {
  buildAndDownloadReport,
  buildAndDownloadJson,
};


