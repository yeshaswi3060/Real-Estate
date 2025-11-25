import React, { useEffect, useRef, useState } from 'react';
import { dominantDirectionForRect as resolveDominantDirection, pointToDirection as resolvePointDirection } from '../utils/direction';
import pdfService from '../services/pdfService';
import { loadGuidanceFromOutputCsv, loadGuidanceFromLocal } from '../utils/guidanceLoader';
import type { GuidanceMap } from '../types/guidance';
import './ImageAnalysisPage.css';

interface ImageAnalysisPageProps {
  onNext?: (data: any) => void;
  onBack?: () => void;
  propertyData?: any;
}

export const ImageAnalysisPage: React.FC<ImageAnalysisPageProps> = ({ onNext, onBack, propertyData }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(true); // Start with drawer open
  const [loadError, setLoadError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>('Upload an image to get started');
  const [hasImage, setHasImage] = useState<boolean>(false);
  const [baseImg, setBaseImg] = useState<HTMLImageElement | null>(null);
  const [showCenter, setShowCenter] = useState<boolean>(false);
  const [northPos, setNorthPos] = useState<{ x: number; y: number } | null>(null);
  const [northFixed, setNorthFixed] = useState<boolean>(false);
  const [isDraggingNorth, setIsDraggingNorth] = useState<boolean>(false);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [annotateOn, setAnnotateOn] = useState<boolean>(false);
  const [brushColor, setBrushColor] = useState<string>('#e11d48');
  const [brushSize, setBrushSize] = useState<number>(6);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [isSelectingWall, setIsSelectingWall] = useState<boolean>(false);
  const [wallPoints, setWallPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [wallCentroid, setWallCentroid] = useState<{ x: number; y: number } | null>(null);
  const [progressStage, setProgressStage] = useState<'idle' | 'wall' | 'center' | 'north'>('idle');
  const [showDirections, setShowDirections] = useState<boolean>(false);
  const [directionRotationDeg, setDirectionRotationDeg] = useState<number>(0);
  const [numBedrooms, setNumBedrooms] = useState<number>(0);
  const [numBathrooms, setNumBathrooms] = useState<number>(0);
  const [numHalls, setNumHalls] = useState<number>(0);
  const [numStudyRooms, setNumStudyRooms] = useState<number>(0);
  const [numPujaRooms, setNumPujaRooms] = useState<number>(0);
  const [numToilets, setNumToilets] = useState<number>(0);
  const [, setShowRoomPlanner] = useState<boolean>(false);
  type AreaType = 'Bedroom' | 'Bathroom' | 'Hall' | 'Study' | 'Puja' | 'Toilet' | 'GasStove' | 'DiningTable' | 'ToiletFixture' | 'Kitchen' | 'Balcony' | 'Entrance';
  type Area = {
    key: string; // e.g., Bedroom-1
    type: AreaType;
    color: string; // rgba string
    rect: { x: number; y: number; w: number; h: number };
    fixed: boolean;
    stageIndex: number; // at which stage it was created
    meta?: {
      seatDirection?: string; // for ToiletFixture: one of 16 directions
    };
  };
  const [areas, setAreas] = useState<Area[]>([]);
  const [activeAreaKey, setActiveAreaKey] = useState<string | null>(null);
  // Drag/resize interactions for areas
  const [isAreaDragging, setIsAreaDragging] = useState<boolean>(false);
  const areaDragModeRef = useRef<'move' | 'resize' | null>(null);
  const areaResizeHandleRef = useRef<'nw' | 'ne' | 'sw' | 'se' | null>(null);
  const areaDragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [toolStage, setToolStage] = useState<1 | 2 | 3>(1);
  const [numGasStoves, setNumGasStoves] = useState<number>(0);
  const [numToiletFixtures, setNumToiletFixtures] = useState<number>(0);
  const [numDiningTables, setNumDiningTables] = useState<number>(0);
  const [numKitchens, setNumKitchens] = useState<number>(0);
  const [numBalconies, setNumBalconies] = useState<number>(0);
  const [numEntrances, setNumEntrances] = useState<number>(0);
  const [guidanceUrl, setGuidanceUrl] = useState<string>('');
  const [guidance, setGuidance] = useState<GuidanceMap>({});
  const [guidanceStatus, setGuidanceStatus] = useState<string>('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  
  // Tower Configuration and Flat Tracking
  const [showTowerConfig, setShowTowerConfig] = useState<boolean>(false);
  const [currentFlat, setCurrentFlat] = useState<{tower: number, floor: number, flat: number} | null>(null);
  const [completedFlats, setCompletedFlats] = useState<Set<string>>(new Set());
  // Backwards-compat simple indicator, plus full connection map for grouping
  const [connectedFlats, setConnectedFlats] = useState<Set<string>>(new Set());
  const [connectionMap, setConnectionMap] = useState<Record<string, Array<string>>>({});
  const [connectingMode, setConnectingMode] = useState<boolean>(false);
  const [selectedForConnection, setSelectedForConnection] = useState<string | null>(null);
  const [towerConfigurations, setTowerConfigurations] = useState<any>({});
  const [currentTowerDisplay, setCurrentTowerDisplay] = useState<number>(1);
  const [previewFlatId, setPreviewFlatId] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<any | null>(null);
  // Manual connect UI state (Tools panel)
  const [manualConnectOpen, setManualConnectOpen] = useState<boolean>(false);
  const [manualSameTower, setManualSameTower] = useState<boolean>(true);
  const [mcSrcTower, setMcSrcTower] = useState<string>('1');
  const [mcSrcFloor, setMcSrcFloor] = useState<string>('1');
  const [mcSrcFlat, setMcSrcFlat] = useState<string>('0');
  const [mcTgtTower, setMcTgtTower] = useState<string>('1');
  const [mcTgtFloor, setMcTgtFloor] = useState<string>('1');
  const [mcTgtFlat, setMcTgtFlat] = useState<string>('1');
  const [manualApplyAll, setManualApplyAll] = useState<boolean>(false);
  const [connectToast, setConnectToast] = useState<string>('');

  const fileToObjectUrl = (f: File | null | undefined): string | null => {
    try {
      if (!f) return null;
      if (typeof window === 'undefined' || !window.URL || !window.URL.createObjectURL) return null;
      if (!f.type || !f.type.startsWith('image/')) return null;
      return URL.createObjectURL(f);
    } catch {
      return null;
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setIsGeneratingPdf(true);
      const uploads: any = (propertyData as any)?.uploads || {};
      const urls: Array<string> = [];
      const uploadedPreviews = {
        flatTemplate: fileToObjectUrl(uploads.flatTemplate),
        towerFloorPlan: fileToObjectUrl(uploads.towerFloorPlan),
        particularFlatPlan: fileToObjectUrl(uploads.particularFlatPlan),
      };
      Object.values(uploadedPreviews).forEach((u) => { if (u) urls.push(u); });

      await pdfService.buildAndDownloadReport({
        projectTitle: (propertyData as any)?.projectName || 'Floor Plan Report',
        propertySummary: propertyData as any,
        uploadedPreviews,
        analysisCanvas: canvasRef.current,
        overlayCanvas: overlayCanvasRef.current,
        fileName: 'combined-floor-plan-report.pdf',
      });

      // Revoke created object URLs
      urls.forEach((u) => URL.revokeObjectURL(u));
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Helper functions for tower configuration
  const getTotalFlats = () => {
    let total = 0;
    Object.entries(towerConfigurations).forEach(([towerNumber, towerConfig]: [string, any]) => {
      if (towerConfig.floorConfigurations) {
        Object.entries(towerConfig.floorConfigurations).forEach(([floorNumber, floorConfig]: [string, any]) => {
          total += floorConfig.flatsCount || 0;
        });
      }
    });
    return total;
  };
  const getTowerNumbers = (): Array<string> => {
    return Object.keys(towerConfigurations).sort((a, b) => parseInt(a) - parseInt(b));
  };
  const getFloorNumbers = (towerNumStr: string): Array<string> => {
    const t = towerConfigurations[towerNumStr];
    if (!t || !t.floorConfigurations) return [];
    return Object.keys(t.floorConfigurations).sort((a, b) => parseInt(a) - parseInt(b));
  };
  const getFlatsCountFor = (towerNumStr: string, floorNumStr: string): number => {
    const t = towerConfigurations[towerNumStr];
    const fc = t?.floorConfigurations?.[floorNumStr];
    return Math.max(fc?.flatsCount || 0, 0);
  };
  const handleManualConnect = () => {
    // Single flat connect (pair-only)
    if (!manualApplyAll) {
      const sId = `${mcSrcTower}_${mcSrcFloor}_${parseInt(mcSrcFlat, 10)}`;
      const tId = `${manualSameTower ? mcSrcTower : mcTgtTower}_${mcTgtFloor}_${parseInt(mcTgtFlat, 10)}`;
      connectFlatsPair(sId, tId);
      return;
    }
    // Bulk connect: apply to all matching floors/flats across towers
    const sourceTower = mcSrcTower;
    const targetTower = manualSameTower ? mcSrcTower : mcTgtTower;
    if (!towerConfigurations[sourceTower] || !towerConfigurations[targetTower]) return;
    const srcFloors = getFloorNumbers(sourceTower);
    const tgtFloors = new Set(getFloorNumbers(targetTower));
    srcFloors.forEach((floorNumStr) => {
      if (!tgtFloors.has(floorNumStr)) return;
      const srcCount = getFlatsCountFor(sourceTower, floorNumStr);
      const tgtCount = getFlatsCountFor(targetTower, floorNumStr);
      const pairCount = Math.min(srcCount, tgtCount);
      for (let i = 0; i < pairCount; i++) {
        const sId = `${sourceTower}_${floorNumStr}_${i}`;
        const tId = `${targetTower}_${floorNumStr}_${i}`;
        connectFlatsPair(sId, tId);
      }
    });
  };

  const getFlatAnalysisData = (flatId: string) => {
    try {
      const savedData = localStorage.getItem(`flat_analysis_${flatId}`);
      return savedData ? JSON.parse(savedData) : null;
    } catch (error) {
      console.error('Error loading flat analysis data:', error);
      return null;
    }
  };

  const getCurrentFlatId = (): string | null => {
    if (!currentFlat) return null;
    return `${currentFlat.tower}_${currentFlat.floor}_${currentFlat.flat}`;
  };

  const buildCurrentAnalysisPayload = (): any => {
    const canvas = canvasRef.current;
    const overlay = overlayCanvasRef.current;
    let imageUrl: string | null = null;
    try {
      if (canvas) {
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = canvas.width;
        exportCanvas.height = canvas.height;
        const ectx = exportCanvas.getContext('2d');
        if (ectx) {
          ectx.drawImage(canvas, 0, 0);
          if (overlay) ectx.drawImage(overlay, 0, 0);
          imageUrl = exportCanvas.toDataURL('image/png');
        }
      }
    } catch {}
    // Compute and embed directions for each area at save-time for reliable PDF rendering
    let computedAreas = areas;
    try {
      if (northPos && areas && areas.length) {
        const centerX = wallCentroid ? wallCentroid.x : (baseImg?.width ? Math.round(baseImg.width / 2) : 0);
        const centerY = wallCentroid ? wallCentroid.y : (baseImg?.height ? Math.round(baseImg.height / 2) : 0);
        computedAreas = areas.map(a => ({
          ...a,
          direction: resolveDominantDirection(a.rect, { center: { x: centerX, y: centerY }, north: northPos, rotationDeg: directionRotationDeg })
        }));
      }
    } catch {}
    return { imageUrl, areas: computedAreas, northPos, wallPoints, wallCentroid, directionRotationDeg };
  };

  // Helpers for connections
  const getConnectedIds = (flatId: string): Array<string> => {
    return Array.from(new Set(connectionMap[flatId] || []));
  };

  const persistConnectionMap = (nextMap: Record<string, Array<string>>) => {
    try {
      localStorage.setItem('flat_connections_v1', JSON.stringify(nextMap));
    } catch {}
  };

  const loadConnectionMap = () => {
    try {
      const raw = localStorage.getItem('flat_connections_v1');
      if (!raw) return;
      const obj = JSON.parse(raw) as Record<string, Array<string>>;
      setConnectionMap(obj);
      // maintain legacy indicator set
      const s = new Set<string>();
      Object.entries(obj).forEach(([k, v]) => { if ((v || []).length) { s.add(k); v.forEach(id => s.add(id)); } });
      setConnectedFlats(s);
    } catch {}
  };

  const connectFlats = (flatId1: string, flatId2: string) => {
    // Merge groups: union neighbors of both + each other
    const g1 = new Set(getConnectedIds(flatId1));
    const g2 = new Set(getConnectedIds(flatId2));
    g1.add(flatId2);
    g2.add(flatId1);
    const union = new Set<string>([flatId1, flatId2, ...Array.from(g1), ...Array.from(g2)]);

    const nextMap: Record<string, Array<string>> = { ...connectionMap };
    union.forEach(id => {
      nextMap[id] = Array.from(new Set([ ...union ].filter(x => x !== id)));
    });
    setConnectionMap(nextMap);
    persistConnectionMap(nextMap);

    // Legacy indicator set
    const newConnectedFlats = new Set(connectedFlats);
    union.forEach(id => newConnectedFlats.add(id));
    setConnectedFlats(newConnectedFlats);

    // Build source payload: prefer current canvas if source is open; else saved data; else any from group
    let payload: any | null = null;
    const currId = getCurrentFlatId();
    if (currId && currId === flatId1) payload = buildCurrentAnalysisPayload();
    if (!payload || !payload.imageUrl) payload = getFlatAnalysisData(flatId1);
    if (!payload) {
      for (const id of union) {
        const d = getFlatAnalysisData(id);
        if (d) { payload = d; break; }
      }
    }
    // Persist to all members including connections list
    if (payload) {
      union.forEach(id => {
        const connections = Array.from(new Set([ ...union ].filter(x => x !== id)));
        const toSave = { ...payload, connections };
        try { localStorage.setItem(`flat_analysis_${id}`, JSON.stringify(toSave)); } catch {}
      });
    }

    setSelectedForConnection(null);
    setConnectingMode(false);
    try {
      setConnectToast(`Connected ${union.size} flat(s)`);
      setTimeout(() => setConnectToast(''), 2500);
    } catch {}
  };

  // Manual pair-only connect: Only link the two selected flats with each other.
  const connectFlatsPair = (sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const nextMap: Record<string, Array<string>> = { ...connectionMap };

    // Remove existing links referencing these ids to ensure pair-only result
    Object.keys(nextMap).forEach((k) => {
      if (k === sourceId || k === targetId) return;
      const arr = nextMap[k] || [];
      const filtered = arr.filter(x => x !== sourceId && x !== targetId);
      if (filtered.length !== arr.length) nextMap[k] = filtered;
    });

    nextMap[sourceId] = [targetId];
    nextMap[targetId] = [sourceId];
    setConnectionMap(nextMap);
    persistConnectionMap(nextMap);

    // Legacy indicator set (only mark the two as connected)
    const s = new Set(connectedFlats);
    s.add(sourceId); s.add(targetId);
    setConnectedFlats(s);

    // Build payload from source (prefer current canvas if source is open)
    let payload: any | null = null;
    const currId = getCurrentFlatId();
    if (currId && currId === sourceId) payload = buildCurrentAnalysisPayload();
    if (!payload || !payload.imageUrl) payload = getFlatAnalysisData(sourceId);
    if (payload) {
      const srcConnections = [targetId];
      try { localStorage.setItem(`flat_analysis_${sourceId}`, JSON.stringify({ ...payload, connections: srcConnections })); } catch {}
      const tgtConnections = [sourceId];
      try { localStorage.setItem(`flat_analysis_${targetId}`, JSON.stringify({ ...payload, connections: tgtConnections })); } catch {}
    }

    try {
      setConnectToast(`Connected: ${sourceId} ⇄ ${targetId}`);
      setTimeout(() => setConnectToast(''), 2500);
    } catch {}
  };

  const getTotalTowers = () => {
    return Object.keys(towerConfigurations).length;
  };

  const getCurrentTowerData = () => {
    return towerConfigurations[currentTowerDisplay];
  };

  const goToNextTower = () => {
    const totalTowers = getTotalTowers();
    if (currentTowerDisplay < totalTowers) {
      setCurrentTowerDisplay(currentTowerDisplay + 1);
    }
  };

  const goToPreviousTower = () => {
    if (currentTowerDisplay > 1) {
      setCurrentTowerDisplay(currentTowerDisplay - 1);
    }
  };

  // Build list of all flats in deterministic order and helpers for completion flow
  const getAllFlatsInOrder = (): Array<{ tower: number; floor: number; flat: number }> => {
    const all: Array<{ tower: number; floor: number; flat: number }> = [];
    const towerNums = Object.keys(towerConfigurations).map(n => parseInt(n, 10)).sort((a, b) => a - b);
    for (const t of towerNums) {
      const floors = (towerConfigurations as any)[t]?.floorConfigurations || {};
      const floorNums = Object.keys(floors).map(n => parseInt(n, 10)).sort((a, b) => a - b);
      for (const f of floorNums) {
        const cnt = floors[f]?.flatsCount || 0;
        for (let i = 0; i < cnt; i++) all.push({ tower: t, floor: f, flat: i });
      }
    }
    return all;
  };

  const findNextFlat = (curr: { tower: number; floor: number; flat: number } | null) => {
    const all = getAllFlatsInOrder();
    if (!curr) return all[0] || null;
    const idx = all.findIndex(f => f.tower === curr.tower && f.floor === curr.floor && f.flat === curr.flat);
    return idx >= 0 && idx + 1 < all.length ? all[idx + 1] : null;
  };

  const markCompleteAndNext = () => {
    if (!currentFlat) return;
    const flatId = `${currentFlat.tower}_${currentFlat.floor}_${currentFlat.flat}`;
    try {
      const canvas = canvasRef.current;
      const overlay = overlayCanvasRef.current;
      let imageUrl: string | null = null;
      if (canvas) {
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = canvas.width;
        exportCanvas.height = canvas.height;
        const ectx = exportCanvas.getContext('2d');
        if (ectx) {
          ectx.drawImage(canvas, 0, 0);
          if (overlay) ectx.drawImage(overlay, 0, 0);
          imageUrl = exportCanvas.toDataURL('image/png');
        }
      }
      const connections = getConnectedIds(flatId);
      const payload = { imageUrl, areas, northPos, wallPoints, wallCentroid, connections };
      localStorage.setItem(`flat_analysis_${flatId}`, JSON.stringify(payload));

      // If this flat is in a connection group, propagate its analysis to the group
      const group = new Set<string>([flatId, ...getConnectedIds(flatId)]);
      if (group.size > 1) {
        group.forEach(id => {
          if (id !== flatId) {
            const toSave = { ...payload, connections: Array.from(new Set([ ...group ].filter(x => x !== id))) };
            try { localStorage.setItem(`flat_analysis_${id}`, JSON.stringify(toSave)); } catch {}
          }
        });
      }
    } catch {}

    const s = new Set(completedFlats);
    s.add(flatId);
    setCompletedFlats(s);

    const next = findNextFlat(currentFlat);
    // Always prepare a fresh canvas for the next action (no auto-load)
    if (fileInputRef.current) fileInputRef.current.value = '';
    setPreviewFlatId(null);
    setPreviewData(null as any);
    if (next) {
      setCurrentFlat(next);
      setTimeout(() => resetFloorPlanAnalysis(false), 50);
    } else {
      // If no next flat, just reset current analysis to allow a new upload
      setTimeout(() => resetFloorPlanAnalysis(false), 50);
    }
  };

  const openPreview = (flatId: string) => {
    const data = getFlatAnalysisData(flatId);
    if (data) {
      setPreviewData(data);
      setPreviewFlatId(flatId);
    }
  };

  const resetFloorPlanAnalysis = (loadSavedData = false) => {
    if (loadSavedData && currentFlat) {
      // Try to load saved data for this flat
      const flatId = `${currentFlat.tower}_${currentFlat.floor}_${currentFlat.flat}`;
      // If connected, prefer any connected flat that already has analysis saved
      let savedData = getFlatAnalysisData(flatId);
      if (!savedData) {
        const connected = getConnectedIds(flatId);
        for (const cid of connected) {
          const d = getFlatAnalysisData(cid);
          if (d) { savedData = d; break; }
        }
      }
      if (savedData) {
        console.log('Loading saved data for flat:', flatId, savedData);
        // Restore the analysis state from saved data
        if (savedData.imageUrl) {
          // Load the image
          const img = new Image();
          img.onload = () => {
            setBaseImg(img);
            setHasImage(true);
            // Restore other saved data
            if (savedData.areas) setAreas(savedData.areas);
            if (savedData.northPos) setNorthPos(savedData.northPos);
            if (savedData.wallPoints) setWallPoints(savedData.wallPoints);
            if (savedData.wallCentroid) setWallCentroid(savedData.wallCentroid);
          };
          img.src = savedData.imageUrl;
        }
        return;
      }
    }
    
    // Reset all analysis states
    setHasImage(false);
    setBaseImg(null);
    setAreas([]);
    setNorthPos(null);
    setWallPoints([]);
    setWallCentroid(null);
    setShowCenter(false);
    setShowDirections(false);
    setProgressStage('idle');
  };

  const findFirstFlat = (towerConfigs: any) => {
    for (const [towerNumber, towerConfig] of Object.entries(towerConfigs)) {
      const tc = towerConfig as any;
      if (tc.floorConfigurations) {
        for (const [floorNumber, floorConfig] of Object.entries(tc.floorConfigurations)) {
          const fc = floorConfig as any;
          if (fc.flatsCount && fc.flatsCount > 0) {
            return {
              tower: parseInt(towerNumber),
              floor: parseInt(floorNumber),
              flat: 0
            };
          }
        }
      }
    }
    return null;
  };

  const createBasicTowerConfig = (propertyData: any) => {
    if (!propertyData) return null;
    
    const totalTowers = parseInt(propertyData?.totalBlocks || propertyData?.flatDetails?.towerNo || 1);
    const totalFloors = parseInt(propertyData?.flatDetails?.totalFloors || 1);
    const defaultFlatsPerFloor = parseInt(propertyData?.flatDetails?.defaultFlatsPerFloor || 4);
    
    console.log('Creating basic config - towers:', totalTowers, 'floors:', totalFloors, 'flats per floor:', defaultFlatsPerFloor);
    
    const basicConfig: any = {};
    
    for (let towerNum = 1; towerNum <= totalTowers; towerNum++) {
      basicConfig[towerNum] = {
        towerName: `Tower ${towerNum}`,
        floorConfigurations: {}
      };
      
      for (let floorNum = 1; floorNum <= totalFloors; floorNum++) {
        basicConfig[towerNum].floorConfigurations[floorNum] = {
          flatsCount: defaultFlatsPerFloor,
          roomNumbers: {}
        };
        
        // Create room numbers - ensure at least 4 flats per floor
        const flatsToCreate = Math.max(defaultFlatsPerFloor, 4);
        for (let flatIndex = 0; flatIndex < flatsToCreate; flatIndex++) {
          basicConfig[towerNum].floorConfigurations[floorNum].roomNumbers[flatIndex] = `R${flatIndex + 1}`;
        }
        basicConfig[towerNum].floorConfigurations[floorNum].flatsCount = flatsToCreate;
      }
    }
    
    return basicConfig;
  };

  const typePrefix = (t: AreaType): string => ({ Bedroom: 'B', Bathroom: 'Ba', Hall: 'H', Study: 'S', Puja: 'P', Toilet: 'T', GasStove: 'GS', DiningTable: 'DT', ToiletFixture: 'TF', Kitchen: 'K', Balcony: 'BL', Entrance: 'EN' }[t]);
  const buildAreaLabel = (a: Area): string => {
    const parts = a.key.split('-');
    return `${typePrefix(a.type)}${parts[1] || ''}`;
  };
  const typeColor = (t: AreaType): string => (
    {
      Bedroom: 'rgba(99,102,241,0.25)',
      Bathroom: 'rgba(16,185,129,0.25)',
      Hall: 'rgba(234,179,8,0.25)',
      Study: 'rgba(59,130,246,0.25)',
      Puja: 'rgba(236,72,153,0.25)',
      Toilet: 'rgba(239,68,68,0.25)',
      GasStove: 'rgba(20,184,166,0.25)',
      DiningTable: 'rgba(168,85,247,0.25)',
      ToiletFixture: 'rgba(251,146,60,0.25)',
      Kitchen: 'rgba(14,165,233,0.25)',
      Balcony: 'rgba(107,114,128,0.20)',
      Entrance: 'rgba(34,197,94,0.25)'
    }[t] || 'rgba(148,163,184,0.2)'
  );
  const ensureArea = (type: AreaType, index: number) => {
    const key = `${type}-${index}`;
    setAreas(prev => {
      if (prev.find(a => a.key === key)) return prev;
      const canvas = canvasRef.current;
      const w = canvas?.width || 800;
      const h = canvas?.height || 600;
      const rectW = Math.max(60, Math.round(w * 0.15));
      const rectH = Math.max(40, Math.round(h * 0.12));
      const newArea: Area = {
        key,
        type,
        color: typeColor(type),
        rect: { x: Math.round(w / 2 - rectW / 2), y: Math.round(h / 2 - rectH / 2), w: rectW, h: rectH },
        fixed: false,
        stageIndex: toolStage,
        meta: {},
      };
      return [...prev, newArea];
    });
    setActiveAreaKey(key);
    setShowRoomPlanner(true);
  };
  const undoStack = useRef<Array<{
    showCenter: boolean;
    northPos: { x: number; y: number } | null;
    northFixed: boolean;
    wallPoints: Array<{ x: number; y: number }>;
    wallCentroid: { x: number; y: number } | null;
    showDirections: boolean;
    directionRotationDeg: number;
    overlayImage: ImageData | null;
  }>>([]);
  const redoStack = useRef<typeof undoStack.current>([]);

  const captureState = (): typeof undoStack.current[number] => {
    const overlay = overlayCanvasRef.current;
    let overlayImage: ImageData | null = null;
    try {
      if (overlay && overlay.width > 0 && overlay.height > 0) {
        const octx = overlay.getContext('2d');
        if (octx) overlayImage = octx.getImageData(0, 0, overlay.width, overlay.height);
      }
    } catch {}
    return {
      showCenter,
      northPos,
      northFixed,
      wallPoints: [...wallPoints],
      wallCentroid: wallCentroid ? { ...wallCentroid } : null,
      showDirections,
      directionRotationDeg,
      overlayImage,
    };
  };

  const restoreState = (s: typeof undoStack.current[number]) => {
    setShowCenter(s.showCenter);
    setNorthPos(s.northPos ? { ...s.northPos } : null);
    setNorthFixed(s.northFixed);
    setWallPoints([...s.wallPoints]);
    setWallCentroid(s.wallCentroid ? { ...s.wallCentroid } : null);
    setShowDirections(s.showDirections);
    setDirectionRotationDeg(s.directionRotationDeg);
    const overlay = overlayCanvasRef.current;
    if (overlay) {
      const octx = overlay.getContext('2d');
      if (octx) {
        octx.clearRect(0, 0, overlay.width, overlay.height);
        if (s.overlayImage) {
          try { octx.putImageData(s.overlayImage, 0, 0); } catch {}
        }
      }
    }
    redraw();
  };

  const pushHistory = () => {
    undoStack.current.push(captureState());
    redoStack.current = [];
  };

  const computePolygonCentroid = (points: Array<{ x: number; y: number }>): { x: number; y: number } | null => {
    if (points.length < 3) return null;
    let areaTwice = 0;
    let cxSum = 0;
    let cySum = 0;
    for (let i = 0; i < points.length; i++) {
      const p0 = points[i];
      const p1 = points[(i + 1) % points.length];
      const cross = p0.x * p1.y - p1.x * p0.y;
      areaTwice += cross;
      cxSum += (p0.x + p1.x) * cross;
      cySum += (p0.y + p1.y) * cross;
    }
    if (areaTwice === 0) return null;
    const cx = cxSum / (3 * areaTwice);
    const cy = cySum / (3 * areaTwice);
    return { x: Math.round(cx), y: Math.round(cy) };
  };

  // Ensure points are in a consistent clockwise order before centroid computation
  const orderPointsClockwise = (points: Array<{ x: number; y: number }>): Array<{ x: number; y: number }> => {
    if (points.length <= 2) return points;
    const avg = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
    const cx = avg.x / points.length;
    const cy = avg.y / points.length;
    return [...points].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  };

  const drawBase = (img: HTMLImageElement) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = img.width;
    const h = img.height;
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0);
    setInfo(`${w}×${h}`);
    const overlay = overlayCanvasRef.current;
    if (overlay) {
      overlay.width = w;
      overlay.height = h;
      overlay.style.width = `${w}px`;
      overlay.style.height = `${h}px`;
    }
  };

  const drawOverlays = (
    ctx: CanvasRenderingContext2D,
    drawW: number,
    drawH: number,
    opts?: { pointsOverride?: Array<{ x: number; y: number }> }
  ) => {
    if (showCenter) {
      const cx = wallCentroid ? wallCentroid.x : Math.round(drawW / 2);
      const cy = wallCentroid ? wallCentroid.y : Math.round(drawH / 2);
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (northPos && !showDirections) {
      ctx.save();
      // anchor dot at exact north vector tip
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(northPos.x, northPos.y, 6, 0, Math.PI * 2);
      ctx.fill();

      // place the big 'N' between two rays (sector label position)
      const centerX = wallCentroid ? wallCentroid.x : Math.round(drawW / 2);
      const centerY = wallCentroid ? wallCentroid.y : Math.round(drawH / 2);
      const vx = northPos.x - centerX;
      const vy = northPos.y - centerY;
      const northAngle = Math.atan2(vy, vx);
      const step = (Math.PI * 2) / 16;
      const angLabel = northAngle + step / 2; // between North ray and next ray
      const padding = 20;
      const cosA = Math.cos(angLabel);
      const sinA = Math.sin(angLabel);
      const dxMax = cosA > 0 ? (drawW - padding - centerX) / cosA : (padding - centerX) / cosA;
      const dyMax = sinA > 0 ? (drawH - padding - centerY) / sinA : (padding - centerY) / sinA;
      const dMax = Math.min(Math.abs(dxMax), Math.abs(dyMax));
      const labelDist = Math.max(30, Math.min(dMax - 10, Math.min(drawW, drawH) * 0.35));
      const lx = centerX + cosA * labelDist;
      const ly = centerY + sinA * labelDist;

      ctx.font = 'bold 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText('N', lx, ly);
      ctx.fillStyle = '#111827';
      ctx.fillText('N', lx, ly);
      ctx.restore();
    }

    // Draw 16-direction compass aligned to user-defined North
    if (showDirections && northPos) {
      const centerX = wallCentroid ? wallCentroid.x : Math.round(drawW / 2);
      const centerY = wallCentroid ? wallCentroid.y : Math.round(drawH / 2);
      const vx = northPos.x - centerX;
      const vy = northPos.y - centerY;
      const northAngle = Math.atan2(vy, vx);
      const labels = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
      const step = (Math.PI * 2) / 16;
      // Very large radius to extend rays well beyond canvas; canvas will clip
      const radius = Math.max(drawW, drawH) * 2;
      const rotationRad = (directionRotationDeg || 0) * Math.PI / 180; // positive = clockwise
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(17,24,39,0.9)';
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 16; i++) {
        // Apply rotation to ALL rays, including North
        const ang = northAngle + i * step - rotationRad;
        const ex = centerX + Math.cos(ang) * radius;
        const ey = centerY + Math.sin(ang) * radius;
        // haloed line
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        // label placement
        // Place label between adjacent rays using midpoint angle
        const angLabel = ang + step / 2;
        // label midway along the line (between center and edge), clamped inside
        const padding = 20;
        const cosA = Math.cos(angLabel);
        const sinA = Math.sin(angLabel);
        const dxMax = cosA > 0 ? (drawW - padding - centerX) / cosA : (padding - centerX) / cosA;
        const dyMax = sinA > 0 ? (drawH - padding - centerY) / sinA : (padding - centerY) / sinA;
        const dMax = Math.min(Math.abs(dxMax), Math.abs(dyMax));
        const labelDist = Math.max(30, Math.min(dMax - 10, Math.min(drawW, drawH) * 0.35));
        const lx = centerX + cosA * labelDist;
        const ly = centerY + sinA * labelDist;
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 4;
        ctx.strokeText(labels[i], lx, ly);
        ctx.fillStyle = '#111827';
        ctx.fillText(labels[i], lx, ly);
        ctx.restore();
      }
      ctx.restore();
    }

    const pointsToDraw = opts?.pointsOverride ?? wallPoints;
    if (pointsToDraw.length > 0) {
      ctx.save();
      ctx.fillStyle = '#000000';
      for (const p of pointsToDraw) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw room/equipment areas on top of everything else
    if (areas.length > 0) {
      ctx.save();
      for (const a of areas) {
        const { x, y, w, h } = a.rect;
        // dim older stage areas when current stage > their stage
        const isDimmed = a.stageIndex < toolStage;
        const rgba = a.color.replace(/rgba\(([^)]+)\)/, (_match: string, inner: string) => {
          const parts = inner.split(',').map((s: string) => s.trim());
          const alpha = Math.max(0.1, Math.min(1, (parseFloat(parts[3] || '0.25')) * (isDimmed ? 0.5 : 1)));
          return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha})`;
        });
        // fill
        ctx.fillStyle = rgba;
        ctx.fillRect(x, y, w, h);
        // border
        ctx.lineWidth = activeAreaKey === a.key ? 3 : 1.5;
        ctx.strokeStyle = activeAreaKey === a.key ? '#111827' : 'rgba(17,24,39,0.7)';
        ctx.strokeRect(x, y, w, h);
        // draw very thin cross diagonals to indicate center reference
        ctx.save();
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = 'rgba(17,24,39,0.35)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y + h);
        ctx.moveTo(x + w, y);
        ctx.lineTo(x, y + h);
        ctx.stroke();
        ctx.restore();
        // draw tiny center dot
        ctx.save();
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // center label
        const label = buildAreaLabel(a);
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 3;
        ctx.strokeText(label, x + w / 2, y + h / 2);
        ctx.restore();
        ctx.fillStyle = '#111827';
        ctx.fillText(label, x + w / 2, y + h / 2);
        // Corner direction label (computed from rectangle center, strict sector binning)
        if (northPos) {
          const dir = resolveDominantDirection(a.rect, {
            center: { x: wallCentroid ? wallCentroid.x : Math.round(drawW / 2), y: wallCentroid ? wallCentroid.y : Math.round(drawH / 2) },
            north: northPos,
            rotationDeg: directionRotationDeg,
          });
          const text = String(dir);
          ctx.save();
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          const paddingX = 6;
          const paddingY = 3;
          const tw = ctx.measureText(text).width;
          const bx = x + 2;
          const by = y + 2;
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.fillRect(bx, by, tw + paddingX * 2, 16);
          ctx.fillStyle = '#111827';
          ctx.fillText(text, bx + paddingX, by + paddingY);
          ctx.restore();
        }
      }
      ctx.restore();
    }
  };

  const redraw = (pointsOverride?: Array<{ x: number; y: number }>) => {
    const canvas = canvasRef.current;
    if (!canvas || !baseImg) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const drawW = baseImg.width;
    const drawH = baseImg.height;
    canvas.width = drawW;
    canvas.height = drawH;
    ctx.clearRect(0, 0, drawW, drawH);
    ctx.drawImage(baseImg, 0, 0);
    drawOverlays(ctx, drawW, drawH, pointsOverride ? { pointsOverride } : undefined);
    const overlay = overlayCanvasRef.current;
    if (overlay) {
      overlay.style.width = `${drawW}px`;
      overlay.style.height = `${drawH}px`;
    }
  };

  // Ensure overlays (N, center, wall points, directions) redraw as soon as state changes
  useEffect(() => {
    redraw();
  }, [northPos, showCenter, wallPoints, wallCentroid, showDirections]);

  // Redraw when areas or selection changes so newly added rooms appear immediately
  useEffect(() => {
    redraw();
  }, [areas, activeAreaKey]);

  // Initialize tower configurations from property data
  useEffect(() => {
    console.log('ImageAnalysisPage - propertyData:', propertyData);
    if (propertyData?.towerConfiguration) {
      console.log('Loading tower configuration:', propertyData.towerConfiguration);
      setTowerConfigurations(propertyData.towerConfiguration);
      
      // Auto-start with the first flat if no current flat is set
      if (!currentFlat) {
        const firstFlat = findFirstFlat(propertyData.towerConfiguration);
        if (firstFlat) {
          setCurrentFlat(firstFlat);
        }
      }
    } else {
      console.log('No tower configuration found in propertyData');
      // Try to create a basic configuration from other data
      const basicConfig = createBasicTowerConfig(propertyData);
      if (basicConfig) {
        console.log('Created basic tower configuration:', basicConfig);
        setTowerConfigurations(basicConfig);
      }
    }
    // Load persisted connections
    loadConnectionMap();
  }, [propertyData]);

  // Hit testing helpers for room areas
  const hitTestArea = (x: number, y: number): Area | null => {
    for (let i = areas.length - 1; i >= 0; i--) {
      const a = areas[i];
      const { x: ax, y: ay, w, h } = a.rect;
      if (x >= ax && x <= ax + w && y >= ay && y <= ay + h) return a;
    }
    return null;
  };

  const hitTestResizeHandle = (a: Area, x: number, y: number): 'nw' | 'ne' | 'sw' | 'se' | null => {
    const handleSize = 10;
    const { x: ax, y: ay, w, h } = a.rect;
    const handles = [
      { key: 'nw' as const, hx: ax, hy: ay },
      { key: 'ne' as const, hx: ax + w, hy: ay },
      { key: 'sw' as const, hx: ax, hy: ay + h },
      { key: 'se' as const, hx: ax + w, hy: ay + h },
    ];
    for (const hdl of handles) {
      if (Math.abs(x - hdl.hx) <= handleSize && Math.abs(y - hdl.hy) <= handleSize) return hdl.key;
    }
    return null;
  };

  // Manual selection highlight ids for overlay grid
  const manualSrcId = manualConnectOpen ? `${mcSrcTower}_${mcSrcFloor}_${parseInt(mcSrcFlat, 10)}` : null;
  const manualTgtTower = manualSameTower ? mcSrcTower : mcTgtTower;
  const manualTgtId = manualConnectOpen ? `${manualTgtTower}_${mcTgtFloor}_${parseInt(mcTgtFlat, 10)}` : null;

  return (
    <div className="image-analysis-page h-screen w-screen overflow-hidden bg-gradient-to-br">
      <div className="max-w-[1200px] mx-auto px-4 py-4 h-full flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <button
              aria-label="Toggle sidebar"
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="flex flex-col justify-center items-center w-10 h-10 rounded-lg border border-gray-200 bg-white hover:bg-gray-50"
            >
              <span className="block w-5 h-0.5 bg-gray-800 mb-1"></span>
              <span className="block w-5 h-0.5 bg-gray-800 mb-1"></span>
              <span className="block w-5 h-0.5 bg-gray-800"></span>
            </button>
            
            <button
              onClick={() => {
                console.log('Arrow button clicked!');
                console.log('Current showTowerConfig:', showTowerConfig);
                console.log('Tower configurations:', towerConfigurations);
                setShowTowerConfig(!showTowerConfig);
              }}
              className={`relative flex items-center justify-center w-14 h-14 rounded-xl border-3 transition-all duration-200 shadow-lg hover:shadow-xl ${
                showTowerConfig 
                  ? 'border-green-500 bg-green-100 hover:bg-green-200' 
                  : 'border-blue-500 bg-blue-100 hover:bg-blue-200'
              }`}
              title="Show/Hide Tower Configuration"
              style={{ 
                borderWidth: '3px',
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                transform: 'scale(1.05)'
              }}
            >
              <svg className={`w-7 h-7 ${showTowerConfig ? 'text-green-700' : 'text-blue-700'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
              </svg>
              {showTowerConfig && (
                <div className="absolute -top-2 -right-2 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
              )}
            </button>
            
            <button
              onClick={() => setShowTowerConfig(!showTowerConfig)}
              className={`ml-1 px-3 py-2 rounded-lg font-semibold transition-colors duration-200 ${
                showTowerConfig ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {showTowerConfig ? 'Hide Tower Structure' : 'Show Tower Structure'}
            </button>
            
            <div>
              <h1 className="text-xl font-bold text-gray-800">Floor Plan Analysis</h1>
              <p className="text-gray-600 text-sm">
                {currentFlat ? 
                  `Analyzing: Tower ${currentFlat.tower}, Floor ${currentFlat.floor}, Flat ${currentFlat.flat + 1}` : 
                  'Upload and analyze your floor plan image.'
                }
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (undoStack.current.length === 0) return;
                const curr = captureState();
                const prev = undoStack.current.pop()!;
                redoStack.current.push(curr);
                restoreState(prev);
              }}
              className="bg-white border border-gray-300 text-gray-800 px-3 py-2 rounded-lg font-semibold transition-colors duration-200 hover:bg-gray-50"
              title="Undo"
            >
              Undo
            </button>
            <button
              onClick={() => {
                if (redoStack.current.length === 0) return;
                const curr = captureState();
                const next = redoStack.current.pop()!;
                undoStack.current.push(curr);
                restoreState(next);
              }}
              className="bg-white border border-gray-300 text-gray-800 px-3 py-2 rounded-lg font-semibold transition-colors duration-200 hover:bg-gray-50"
              title="Redo"
            >
              Redo
            </button>
            <button
              onClick={() => setAnnotateOn(!annotateOn)}
              className={`px-3 py-2 rounded-lg font-semibold transition-colors duration-200 border ${annotateOn ? 'bg-yellow-500 hover:bg-yellow-600 text-white border-yellow-600' : 'bg-white hover:bg-gray-50 text-gray-800 border-gray-200'}`}
              title="Toggle brush"
            >
              Brush
            </button>
            <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg px-2 py-1">
              <button aria-label="Red" className={`w-5 h-5 rounded-full border ${brushColor === '#e11d48' ? 'ring-2 ring-offset-1 ring-pink-400' : ''}`} style={{ backgroundColor: '#e11d48' }} onClick={() => setBrushColor('#e11d48')}></button>
              <button aria-label="Blue" className={`w-5 h-5 rounded-full border ${brushColor === '#2563eb' ? 'ring-2 ring-offset-1 ring-blue-400' : ''}`} style={{ backgroundColor: '#2563eb' }} onClick={() => setBrushColor('#2563eb')}></button>
              <button aria-label="Green" className={`w-5 h-5 rounded-full border ${brushColor === '#059669' ? 'ring-2 ring-offset-1 ring-emerald-400' : ''}`} style={{ backgroundColor: '#059669' }} onClick={() => setBrushColor('#059669')}></button>
              <button aria-label="Black" className={`w-5 h-5 rounded-full border ${brushColor === '#111827' ? 'ring-2 ring-offset-1 ring-gray-400' : ''}`} style={{ backgroundColor: '#111827' }} onClick={() => setBrushColor('#111827')}></button>
            </div>
            <div className="flex items-center bg-white border border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-700">
              <span className="mr-2">Size</span>
              <input type="range" min={2} max={24} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} />
            </div>
            {onBack && (
              <button
                onClick={onBack}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors duration-200"
              >
                ← Back
              </button>
            )}
            <button
              onClick={markCompleteAndNext}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors duration-200"
              title="Mark current flat complete and move to next"
            >
              Mark Complete & Next
            </button>
            {onNext && (
              <button
                onClick={() => {
                  // Build merged analysis image and capture analysis details for final PDF
                  const canvas = canvasRef.current;
                  const overlay = overlayCanvasRef.current;
                  let mergedUrl: string | null = null;
                  if (canvas) {
                    const exportCanvas = document.createElement('canvas');
                    exportCanvas.width = canvas.width;
                    exportCanvas.height = canvas.height;
                    const ectx = exportCanvas.getContext('2d');
                    if (ectx) {
                      ectx.drawImage(canvas, 0, 0);
                      if (overlay) ectx.drawImage(overlay, 0, 0);
                      mergedUrl = exportCanvas.toDataURL('image/png');
                    }
                  }

                  const centerX = wallCentroid ? wallCentroid.x : (baseImg?.width ? Math.round(baseImg.width / 2) : 0);
                  const centerY = wallCentroid ? wallCentroid.y : (baseImg?.height ? Math.round(baseImg.height / 2) : 0);
                  // Use shared util for direction resolution

                  const analysisAreas = areas.map(a => {
                    const dir = northPos ? resolveDominantDirection(a.rect, { center: { x: centerX, y: centerY }, north: northPos, rotationDeg: directionRotationDeg }) : '-';
                    // Try to map to guidance keys
                    const rt = ((): string | null => {
                      switch (a.type) {
                        case 'ToiletFixture': return 'toilet';
                        case 'DiningTable': return 'dinning_hall';
                        case 'Bedroom': return 'bedroom';
                        case 'Bathroom': return 'toilet';
                        case 'Toilet': return 'toilet';
                        case 'Hall': return (guidance['drawing_room']? 'drawing_room' : 'hall');
                        case 'Study': return 'study_room';
                        case 'Puja': return 'temple';
                        case 'GasStove': return 'kitchen';
                        case 'Kitchen': return 'kitchen';
                        case 'Balcony': return null;
                        case 'Entrance': return 'main_entrance';
                        default: return null;
                      }
                    })();
                    const entry = (rt && dir && (guidance as any)[rt] && (guidance as any)[rt][dir]) ? (guidance as any)[rt][dir] : null;
                    return {
                      key: a.key,
                      type: a.type,
                      rect: a.rect,
                      direction: dir,
                      effects: entry?.effect || [],
                      remedies: entry?.remedies_primary || [],
                    };
                  });

                  const analysisReport = {
                    mergedImageDataUrl: mergedUrl,
                    center: { x: centerX, y: centerY },
                    north: northPos,
                    directionRotationDeg,
                    areas: analysisAreas,
                    guidanceSource: guidanceUrl ? 'remote' : 'local-or-default',
                  };

                  const nextData = { ...(propertyData as any), analysisReport };
                  onNext(nextData);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors duration-200"
              >
                Continue →
              </button>
            )}
            {/* PDF download removed as per request */}
          </div>
        </div>

        {/* Tower Structure - Fullscreen Overlay */}
        {showTowerConfig && (
          <div className="tower-overlay">
            <div className="tower-overlay-content tower-skeleton-inline">
              {connectToast && (
                <div className="fixed left-1/2 -translate-x-1/2 top-4 bg-emerald-600 text-white px-4 py-2 rounded-lg shadow-lg z-[1001]">
                  {connectToast}
                </div>
              )}
              <button
                onClick={() => setShowTowerConfig(false)}
                className="tower-overlay-close"
                aria-label="Close Tower Structure"
              >
                ×
              </button>
              <div className="mb-8 bg-white rounded-2xl border-2 border-gray-200 p-8">
            <div className="flex justify-between items-center mb-6 tower-inline-header">
              <div>
                <h2 className="text-3xl font-bold text-gray-800 mb-2">Tower Configuration</h2>
                <p className="text-sm text-gray-600">
                  Click on any flat to select it for analysis • Connect similar flats to share floor plans
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-gray-600 bg-gray-100 px-3 py-2 rounded-lg">
                  Progress: {completedFlats.size} / {getTotalFlats()} flats completed
                </div>
                <div className="w-40 bg-gray-200 rounded-full h-3">
                  <div 
                    className="bg-gradient-to-r from-green-400 to-green-600 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${getTotalFlats() > 0 ? (completedFlats.size / getTotalFlats()) * 100 : 0}%` }}
                  ></div>
                </div>
                <button
                  onClick={() => {
                    setConnectingMode(!connectingMode);
                    setSelectedForConnection(null);
                  }}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    connectingMode 
                      ? 'bg-red-500 hover:bg-red-600 text-white' 
                      : 'bg-purple-500 hover:bg-purple-600 text-white'
                  }`}
                >
                  {connectingMode ? '❌ Cancel Connect' : '🔗 Connect Flats'}
                </button>
                <button
                  onClick={() => setShowTowerConfig(false)}
                  className="text-gray-500 hover:text-gray-700 text-3xl hover:bg-gray-100 rounded-full w-10 h-10 flex items-center justify-center transition-colors"
                >
                  ×
                </button>
              </div>
            </div>
            
            {/* Connecting Mode Instructions */}
            {connectingMode && (
              <div className="mb-4 p-4 bg-purple-50 border-2 border-purple-200 rounded-lg">
                <div className="flex items-center gap-2 text-purple-700">
                  <div className="text-lg">🔗</div>
                  <div>
                    <div className="font-semibold">Connecting Mode Active</div>
                    <div className="text-sm">
                      {selectedForConnection 
                        ? `Selected: ${selectedForConnection}. Click another flat to connect them.`
                        : 'Click on a flat to select it, then click another flat to connect them.'
                      }
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {Object.keys(towerConfigurations).length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🏢</div>
                <p className="text-gray-500 text-xl mb-2">No tower configuration found</p>
                <p className="text-gray-400">Please complete the Tower Configuration step first</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 tower-inline-grid">
                {Object.entries(towerConfigurations).map(([towerNumber, towerConfig]: [string, any]) => (
                  <div key={towerNumber} className="border-2 border-gray-200 rounded-2xl p-6 bg-gradient-to-br from-gray-50 to-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                    <h3 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
                      <span className="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm">T{towerNumber}</span>
                      Tower {towerNumber}
                    </h3>
                    <div className="space-y-3">
                      {towerConfig.floorConfigurations && Object.entries(towerConfig.floorConfigurations).map(([floorNumber, floorConfig]: [string, any]) => (
                        <div key={floorNumber} className="border border-gray-200 rounded-xl p-5 bg-white shadow-md hover:shadow-lg transition-shadow analysis-floor">
                          <h4 className="font-semibold text-sm mb-3 text-gray-700 flex items-center gap-2">
                            <span className="bg-gray-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs floor-chip">F{floorNumber}</span>
                            Floor {floorNumber}
                          </h4>
                          <div className="grid grid-cols-2 gap-3">
                            {Array.from({ length: Math.max(floorConfig.flatsCount || 0, 4) }, (_, flatIndex) => {
                              const flatId = `${towerNumber}_${floorNumber}_${flatIndex}`;
                              const isCompleted = completedFlats.has(flatId);
                              const isCurrent = currentFlat?.tower === parseInt(towerNumber) && 
                                               currentFlat?.floor === parseInt(floorNumber) && 
                                               currentFlat?.flat === flatIndex;
                              const roomNumber = floorConfig.roomNumbers?.[flatIndex] || `F${flatIndex + 1}`;
                              const isConnected = connectedFlats.has(flatId);
                              const isSelectedForConnection = selectedForConnection === flatId;
                              const analysisData = isCompleted ? getFlatAnalysisData(flatId) : null;
                              
                              const handleFlatClick = () => {
                                if (connectingMode) {
                                  if (selectedForConnection === null) {
                                    setSelectedForConnection(flatId);
                                  } else if (selectedForConnection !== flatId) {
                                    connectFlats(selectedForConnection, flatId);
                                  }
                                } else {
                                  setCurrentFlat({
                                    tower: parseInt(towerNumber),
                                    floor: parseInt(floorNumber),
                                    flat: flatIndex
                                  });
                                  setTimeout(() => {
                                    resetFloorPlanAnalysis(true);
                                  }, 100);
                                }
                              };
                              
                              const isManualSrc = manualSrcId === flatId;
                              const isManualTgt = manualTgtId === flatId;
                              return (
                                <div
                                  key={flatIndex}
                                  className={`relative rounded-xl border-2 transition-all duration-200 hover:scale-105 cursor-pointer flat-card ${
                                    isCurrent 
                                      ? 'bg-blue-500 text-white border-blue-600 shadow-lg ring-2 ring-blue-300' 
                                      : isCompleted 
                                        ? 'bg-green-50 text-green-800 border-green-300 hover:bg-green-100' 
                                        : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
                                  } ${isSelectedForConnection ? 'ring-4 ring-purple-400' : ''} ${connectingMode ? 'hover:ring-2 hover:ring-purple-300' : ''} ${isManualSrc ? 'manual-selected-src' : ''} ${isManualTgt ? 'manual-selected-tgt' : ''}`}
                                >
                                  <button
                                    onClick={handleFlatClick}
                                    className="w-full p-3 text-left analysis-flat"
                                  >
                                    {/* Flat Header */}
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="font-bold text-sm room-chip">{roomNumber}</div>
                                      <div className="flex items-center gap-1">
                                        {isManualSrc && (
                                          <span className="select-badge src">SRC</span>
                                        )}
                                        {isManualTgt && !isManualSrc && (
                                          <span className="select-badge tgt">TGT</span>
                                        )}
                                        {isConnected && (
                                          <div className="w-2 h-2 bg-purple-500 rounded-full connected-dot" title="Connected"></div>
                                        )}
                                        {isCompleted && (
                                          <div className="text-green-600 text-xs" title="Completed">✓</div>
                                        )}
                                      </div>
                                    </div>
                                    
                                    {/* Status */}
                                    <div className="text-xs mb-2 font-medium">
                                      {isCurrent ? (
                                        <span className="status-badge status-current">CURRENT</span>
                                      ) : isCompleted ? (
                                        <span className="status-badge status-completed">COMPLETED</span>
                                      ) : (
                                        <span className="status-badge status-pending">PENDING</span>
                                      )}
                                    </div>
                                    
                                    {/* Preview and Analysis Info */}
                                    {isCompleted && analysisData && (
                                      <div className="space-y-2">
                                        {/* Preview Image */}
                                        {analysisData.imageUrl && (
                                          <div className="w-full h-16 bg-gray-200 rounded-lg overflow-hidden">
                                            <img 
                                              src={analysisData.imageUrl} 
                                              alt={`${roomNumber} preview`}
                                              className="w-full h-full object-cover"
                                            />
                                          </div>
                                        )}
                                        
                                        {/* Direction and Area Info */}
                                        {analysisData.areas && Object.keys(analysisData.areas).length > 0 && (
                                          <div className="text-xs space-y-1">
                                            <div className="font-semibold text-gray-600">Areas:</div>
                                            {Object.entries(analysisData.areas).slice(0, 3).map(([areaName, areaData]: [string, any]) => (
                                              <div key={areaName} className="flex justify-between">
                                                <span className="truncate">{areaName}:</span>
                                                <span className="font-medium">{areaData.direction || 'N/A'}</span>
                                              </div>
                                            ))}
                                            {Object.keys(analysisData.areas).length > 3 && (
                                              <div className="text-gray-500">+{Object.keys(analysisData.areas).length - 3} more</div>
                                            )}
                                          </div>
                                        )}

                                        {/* Linked flats info */}
                                        {Array.isArray(analysisData.connections) && analysisData.connections.length > 0 && (
                                          <div className="text-[11px] text-gray-600">
                                            <span className="font-semibold">Linked:</span> {analysisData.connections.join(', ')}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                    
                                    {/* Connecting Mode Indicator */}
                                    {connectingMode && (
                                      <div className="absolute inset-0 bg-purple-100 bg-opacity-50 rounded-xl flex items-center justify-center">
                                        <div className="text-purple-600 text-xs font-semibold">
                                          {isSelectedForConnection ? 'SELECTED' : 'CLICK TO CONNECT'}
                                        </div>
                                      </div>
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-1 min-h-0">
          <div className={`${drawerOpen ? 'w-64' : 'w-0'} transition-all duration-200 overflow-hidden mr-4`}>
            <div className="sidebar h-full">
              <h2 className="text-sm font-semibold text-gray-800 mb-3">Tools</h2>
                <div className="space-y-2 text-sm text-gray-700">
                <div className="button-group">
                  {toolStage === 1 && (
                    <>
                  <button
                    disabled={!hasImage || !(progressStage === 'idle' || progressStage === 'wall')}
                    onClick={() => {
                      setIsSelectingWall(true);
                      setWallPoints([]);
                      setWallCentroid(null);
                      setShowCenter(false);
                      setAnnotateOn(false);
                      setProgressStage('wall');
                    }}
                    className="tool-button bg-gray-900"
                    title="Click multiple points to define wall boundary"
                  >
                    Get Wall
                  </button>
                  
                  <button
                    disabled={!hasImage || !(progressStage === 'wall' && wallPoints.length >= 3)}
                    onClick={() => {
                      if (!baseImg || wallPoints.length < 3) return;
                      // Calculate center from current wall points
                      const ordered = orderPointsClockwise(wallPoints);
                      const centroidA = computePolygonCentroid(ordered);
                      let centroid = centroidA;
                      if (!centroid) {
                        // Fallback to average if area collapses to zero
                        const avg = ordered.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
                        centroid = { x: Math.round(avg.x / ordered.length), y: Math.round(avg.y / ordered.length) };
                      }
                      setWallCentroid(centroid);
                      setShowCenter(true);
                      setIsSelectingWall(false);
                      setInfo(`${baseImg.width}×${baseImg.height} • center=(${centroid.x},${centroid.y}) • ${wallPoints.length} points`);
                      redraw();
                      setProgressStage('center');
                      setShowDirections(false);
                      pushHistory();
                    }}
                    className="tool-button bg-blue-600"
                    title="Calculate center from selected wall points (minimum 3 points required)"
                  >
                    Get Center
                  </button>
                  <button
                    disabled={!hasImage || !(progressStage === 'wall' && wallPoints.length > 0)}
                    onClick={() => {
                      setWallPoints([]);
                      setWallCentroid(null);
                      setShowCenter(false);
                      const overlay = overlayCanvasRef.current;
                      if (overlay) {
                        const octx = overlay.getContext('2d');
                        if (octx) octx.clearRect(0, 0, overlay.width, overlay.height);
                      }
                      redraw();
                      setInfo('Wall points cleared. Click on the image to start selecting points again.');
                      pushHistory();
                    }}
                    className="tool-button bg-red-600"
                    title="Clear all selected wall points"
                  >
                    Clear Points
                  </button>
                  <button
                    disabled={!hasImage || progressStage !== 'center'}
                    onClick={() => {
                      if (!baseImg) return;
                      // Enter North placement mode; user will click to place
                      setNorthPos(null);
                      setNorthFixed(false);
                      setInfo('Click on the image to place North, then drag to adjust.');
                      setTimeout(() => redraw(), 0);
                      setProgressStage('north');
                      setShowDirections(false);
                      pushHistory();
                    }}
                    className="tool-button bg-indigo-600"
                  >
                    Get North
                  </button>
                  <button
                    type="button"
                    disabled={!hasImage || !northPos || northFixed}
                    onClick={() => {
                      setNorthFixed(true);
                      setIsDraggingNorth(false);
                      pushHistory();
                    }}
                    className="tool-button bg-gray-700"
                    title="Fix North position"
                  >
                    Fix
                  </button>
                  <button
                    type="button"
                    disabled={!hasImage || !northPos}
                    onClick={() => {
                      setShowDirections(true);
                      setNorthFixed(true);
                      redraw();
                      pushHistory();
                    }}
                    className="tool-button bg-purple-700"
                    title="Show 16 directions from center aligned to North"
                  >
                    Get Directions (16)
                  </button>
                  <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg px-2 py-1">
                    <span className="text-xs text-gray-700">Rotate</span>
                    <input
                      type="number"
                      className="w-20 border rounded px-1 py-0.5 text-sm"
                      value={directionRotationDeg}
                      onChange={(e) => setDirectionRotationDeg(Number(e.target.value || 0))}
                    />
                    <span className="text-xs text-gray-500">deg</span>
                    <button
                      className="ml-1 bg-white border border-gray-300 px-2 py-1 rounded text-sm hover:bg-gray-50"
                      onClick={() => { setNorthFixed(true); redraw(); pushHistory(); }}
                    >
                      Apply
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={!hasImage}
                    onClick={() => setToolStage(2)}
                    className="w-full bg-teal-700 disabled:bg-gray-300 disabled:text-gray-600 hover:bg-teal-800 text-white px-3 py-2 rounded-lg font-medium transition-colors duration-200"
                  >
                    Next
                  </button>
                    </>
                  )}
                  {toolStage === 2 && (
                    <>
                  <button
                    type="button"
                    disabled={!hasImage}
                    onClick={() => {
                      const canvas = canvasRef.current;
                      if (!canvas) return;
                      const overlay = overlayCanvasRef.current;
                      const exportCanvas = document.createElement('canvas');
                      exportCanvas.width = canvas.width;
                      exportCanvas.height = canvas.height;
                      const ectx = exportCanvas.getContext('2d');
                      if (!ectx) return;
                      ectx.drawImage(canvas, 0, 0);
                      if (overlay) {
                        ectx.drawImage(overlay, 0, 0);
                      }
                      const url = exportCanvas.toDataURL('image/png');
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'floor-plan-analysis.png';
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }}
                    className="bg-emerald-600 disabled:bg-gray-300 disabled:text-gray-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-lg font-medium transition-colors duration-200"
                    title="Save canvas as PNG"
                  >
                    Save
                  </button>
                  {/* Room counts */}
                  <div className="w-full grid grid-cols-2 gap-2 mt-2">
                    <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                      <span>Bedrooms</span>
                      <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numBedrooms} onChange={(e) => setNumBedrooms(Number(e.target.value || 0))} />
                    </label>
                    <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                      <span>Bathrooms</span>
                      <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numBathrooms} onChange={(e) => setNumBathrooms(Number(e.target.value || 0))} />
                    </label>
                    <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                      <span>Halls</span>
                      <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numHalls} onChange={(e) => setNumHalls(Number(e.target.value || 0))} />
                    </label>
                    <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                      <span>Study Rooms</span>
                      <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numStudyRooms} onChange={(e) => setNumStudyRooms(Number(e.target.value || 0))} />
                    </label>
                    <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                      <span>Puja House</span>
                      <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numPujaRooms} onChange={(e) => setNumPujaRooms(Number(e.target.value || 0))} />
                    </label>
                    <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                      <span>Toilets</span>
                      <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numToilets} onChange={(e) => setNumToilets(Number(e.target.value || 0))} />
                    </label>
                    <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                      <span>Kitchens</span>
                      <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numKitchens} onChange={(e) => setNumKitchens(Number(e.target.value || 0))} />
                    </label>
                    <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                      <span>Balconies</span>
                      <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numBalconies} onChange={(e) => setNumBalconies(Number(e.target.value || 0))} />
                    </label>
                    <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                      <span>Main Entrances</span>
                      <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numEntrances} onChange={(e) => setNumEntrances(Number(e.target.value || 0))} />
                    </label>
                  </div>
                  <div className="w-full grid grid-cols-2 gap-2 mt-2">
                    {Array.from({ length: numBedrooms }).map((_, i) => (
                      <button key={`Bedroom-${i+1}`} onClick={() => ensureArea('Bedroom', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Bedroom {i+1}</button>
                    ))}
                    {Array.from({ length: numBathrooms }).map((_, i) => (
                      <button key={`Bathroom-${i+1}`} onClick={() => ensureArea('Bathroom', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Bathroom {i+1}</button>
                    ))}
                    {Array.from({ length: numHalls }).map((_, i) => (
                      <button key={`Hall-${i+1}`} onClick={() => ensureArea('Hall', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Hall {i+1}</button>
                    ))}
                    {Array.from({ length: numStudyRooms }).map((_, i) => (
                      <button key={`Study-${i+1}`} onClick={() => ensureArea('Study', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Study {i+1}</button>
                    ))}
                    {Array.from({ length: numPujaRooms }).map((_, i) => (
                      <button key={`Puja-${i+1}`} onClick={() => ensureArea('Puja', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Puja House {i+1}</button>
                    ))}
                    {Array.from({ length: numToilets }).map((_, i) => (
                      <button key={`Toilet-${i+1}`} onClick={() => ensureArea('Toilet', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Toilet {i+1}</button>
                    ))}
                    {Array.from({ length: numKitchens }).map((_, i) => (
                      <button key={`Kitchen-${i+1}`} onClick={() => ensureArea('Kitchen', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Kitchen {i+1}</button>
                    ))}
                    {Array.from({ length: numBalconies }).map((_, i) => (
                      <button key={`Balcony-${i+1}`} onClick={() => ensureArea('Balcony', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Balcony {i+1}</button>
                    ))}
                    {Array.from({ length: numEntrances }).map((_, i) => (
                      <button key={`Entrance-${i+1}`} onClick={() => ensureArea('Entrance', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Main Entrance {i+1}</button>
                    ))}
                  </div>
                  <div className="flex gap-2 w-full mt-2">
                    <button
                      type="button"
                      className="flex-1 bg-white border border-gray-300 text-gray-800 px-3 py-2 rounded-lg font-medium hover:bg-gray-50"
                      onClick={() => setToolStage(1)}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      className="flex-1 bg-teal-700 text-white px-3 py-2 rounded-lg font-medium hover:bg-teal-800"
                      onClick={() => setToolStage(3)}
                    >
                      Next
                    </button>
                  </div>
                    </>
                  )}
                  {toolStage === 3 && (
                    <>
                    <div className="w-full bg-white/70 border border-gray-200 rounded-lg p-2">
                      <div className="text-xs text-gray-700 mb-1">Guidance Source (Output CSV URL)</div>
                      <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                          <input
                            value={guidanceUrl}
                            onChange={(e) => setGuidanceUrl(e.target.value)}
                            placeholder="https://docs.google.com/spreadsheets/.../export?format=csv&gid=..."
                            className="min-w-0 flex-1 border rounded px-2 py-1 text-xs"
                          />
                          <button
                            className="shrink-0 bg-gray-800 text-white px-2 py-1 rounded text-xs"
                            onClick={async () => {
                              try {
                                setGuidanceStatus('Loading...');
                                const map = await loadGuidanceFromOutputCsv(guidanceUrl);
                                setGuidance(map);
                                const roomTypes = Object.keys(map);
                                const dirsCount = roomTypes.reduce((acc, rt) => acc + Object.keys(map[rt] || {}).length, 0);
                                setGuidanceStatus(`Loaded ${roomTypes.length} types, ${dirsCount} directions`);
                              } catch {}
                            }}
                          >
                            Load
                          </button>
                        </div>
                        <button
                          className="w-full bg-white border border-gray-300 text-gray-800 px-2 py-1 rounded text-xs"
                          onClick={async () => {
                            setGuidanceStatus('Loading local data...');
                            const map = await loadGuidanceFromLocal();
                            setGuidance(map);
                            const roomTypes = Object.keys(map);
                            const dirsCount = roomTypes.reduce((acc, rt) => acc + Object.keys(map[rt] || {}).length, 0);
                            setGuidanceStatus(`Loaded ${roomTypes.length} local types, ${dirsCount} directions`);
                          }}
                        >
                          Load Local
                        </button>
                      </div>
                      {guidanceStatus && <div className="text-[11px] text-gray-600 mt-1">{guidanceStatus}</div>}
                    </div>
                    <div className="w-full grid grid-cols-2 gap-2 mt-2">
                      <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                        <span>Gas Stoves</span>
                        <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numGasStoves} onChange={(e) => setNumGasStoves(Number(e.target.value || 0))} />
                      </label>
                      <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                        <span>Toilet Fixtures</span>
                        <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numToiletFixtures} onChange={(e) => setNumToiletFixtures(Number(e.target.value || 0))} />
                      </label>
                      <label className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700">
                        <span>Dining Tables</span>
                        <input type="number" className="w-16 border rounded px-1 py-0.5 text-xs ml-2" value={numDiningTables} onChange={(e) => setNumDiningTables(Number(e.target.value || 0))} />
                      </label>
                    </div>
                    <div className="w-full grid grid-cols-2 gap-2 mt-2">
                      {Array.from({ length: numGasStoves }).map((_, i) => (
                        <button key={`GasStove-${i+1}`} onClick={() => ensureArea('GasStove', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Gas Stove {i+1}</button>
                      ))}
                      {Array.from({ length: numToiletFixtures }).map((_, i) => (
                        <button key={`ToiletFixture-${i+1}`} onClick={() => ensureArea('ToiletFixture', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Toilet {i+1}</button>
                      ))}
                      {Array.from({ length: numDiningTables }).map((_, i) => (
                        <button key={`DiningTable-${i+1}`} onClick={() => ensureArea('DiningTable', i+1)} className="bg-white border hover:bg-gray-50 border-gray-200 rounded-lg px-2 py-1 text-sm text-gray-800 text-left">Dining Table {i+1}</button>
                      ))}
                    </div>
                    <div className="flex gap-2 w-full mt-2">
                      <button
                        type="button"
                        className="flex-1 bg-white border border-gray-300 text-gray-800 px-3 py-2 rounded-lg font-medium hover:bg-gray-50"
                        onClick={() => setToolStage(2)}
                      >
                        Back
                      </button>
                    </div>
                    </>
                  )}
                </div>
              {/* Manual Connect Section */}
              <div className="mt-4 border rounded-lg p-3 bg-white/70">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-semibold text-gray-800 text-sm">Connect Flats (manual)</div>
                  <button className="text-xs px-2 py-1 rounded border" onClick={() => setManualConnectOpen(!manualConnectOpen)}>
                    {manualConnectOpen ? 'Hide' : 'Show'}
                  </button>
                </div>
                {manualConnectOpen && (
                  <div className="space-y-2 text-xs">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={manualSameTower} onChange={(e) => setManualSameTower(e.target.checked)} />
                      Towers are similar (same tower)
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={manualApplyAll} onChange={(e) => setManualApplyAll(e.target.checked)} />
                      Apply to all matching flats on same floors
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="font-semibold mb-1">Source</div>
                        <div className="space-y-1">
                          <select className="w-full border rounded px-1 py-1" value={mcSrcTower} onChange={(e) => { setMcSrcTower(e.target.value); setMcSrcFloor('1'); setMcSrcFlat('0'); }}>
                            {getTowerNumbers().map(t => (<option key={t} value={t}>Tower {t}</option>))}
                          </select>
                          <select className="w-full border rounded px-1 py-1" value={mcSrcFloor} onChange={(e) => { setMcSrcFloor(e.target.value); setMcSrcFlat('0'); }}>
                            {getFloorNumbers(mcSrcTower).map(f => (<option key={f} value={f}>Floor {f}</option>))}
                          </select>
                          <select className="w-full border rounded px-1 py-1" value={mcSrcFlat} onChange={(e) => setMcSrcFlat(e.target.value)}>
                            {Array.from({ length: getFlatsCountFor(mcSrcTower, mcSrcFloor) }).map((_, i) => (<option key={i} value={i}>{`Flat ${i + 1}`}</option>))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <div className="font-semibold mb-1">Target</div>
                        <div className="space-y-1">
                          <select className="w-full border rounded px-1 py-1" value={manualSameTower ? mcSrcTower : mcTgtTower} onChange={(e) => setMcTgtTower(e.target.value)} disabled={manualSameTower}>
                            {getTowerNumbers().map(t => (<option key={t} value={t}>Tower {t}</option>))}
                          </select>
                          <select className="w-full border rounded px-1 py-1" value={mcTgtFloor} onChange={(e) => setMcTgtFloor(e.target.value)}>
                            {getFloorNumbers(manualSameTower ? mcSrcTower : mcTgtTower).map(f => (<option key={f} value={f}>Floor {f}</option>))}
                          </select>
                          <select className="w-full border rounded px-1 py-1" value={mcTgtFlat} onChange={(e) => setMcTgtFlat(e.target.value)}>
                            {Array.from({ length: getFlatsCountFor(manualSameTower ? mcSrcTower : mcTgtTower, mcTgtFloor) }).map((_, i) => (<option key={i} value={i}>{`Flat ${i + 1}`}</option>))}
                          </select>
                        </div>
                      </div>
                    </div>
                    <button className="tool-button w-full" onClick={handleManualConnect}>Connect Selected</button>
                  </div>
                )}
              </div>
              </div>
            </div>
          </div>

          <div className="flex-1 min-w-0 min-h-0">
            <div className="main-content h-full">

              {!hasImage && (
                <div className="upload-area">
                  <div className="upload-icon">🏠</div>
                  <h2 className="text-xl font-semibold text-gray-800 mb-2">No Floor Plan Loaded</h2>
                  <p className="text-gray-600 mb-4">Upload a floor plan image to start the analysis</p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="upload-button"
                  >
                    📁 Upload Floor Plan Image
                  </button>
                </div>
              )}
              {loadError && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-3 py-2 rounded-lg text-xs mb-3">{loadError}</div>
              )}
              <div ref={containerRef} className="w-full h-full relative overflow-auto">
                <canvas
                  ref={canvasRef}
                  className="block"
                  onMouseDown={(e) => {
                    // If North not set yet but stage is north, place it at click
                    const canvas = canvasRef.current;
                    if (!canvas) return;
                    const rect = canvas.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    if (progressStage === 'north' && !northFixed) {
                      if (!northPos) {
                        setNorthPos({ x, y });
                        pushHistory();
                        return;
                      }
                      // If exists, start drag regardless of hit radius for easier UX
                      dragOffsetRef.current = { dx: x - northPos.x, dy: y - northPos.y };
                      setIsDraggingNorth(true);
                      return;
                    }
                    // Area interactions (enabled from stage 2 onwards)
                    if (toolStage >= 2 && areas.length > 0) {
                      const a = hitTestArea(x, y);
                      if (a) {
                        setActiveAreaKey(a.key);
                        const handle = hitTestResizeHandle(a, x, y);
                        if (handle) {
                          areaDragModeRef.current = 'resize';
                          areaResizeHandleRef.current = handle;
                          setIsAreaDragging(true);
                          pushHistory();
                          return;
                        }
                        areaDragModeRef.current = 'move';
                        areaResizeHandleRef.current = null;
                        areaDragOffsetRef.current = { dx: x - a.rect.x, dy: y - a.rect.y };
                        setIsAreaDragging(true);
                        pushHistory();
                        return;
                      } else {
                        setActiveAreaKey(null);
                      }
                    }
                  }}
                  onMouseMove={(e) => {
                    const canvas = canvasRef.current;
                    if (!canvas) return;
                    const rect = canvas.getBoundingClientRect();
                    const mx = e.clientX - rect.left;
                    const my = e.clientY - rect.top;
                    if (isDraggingNorth && baseImg && northPos) {
                      const x = mx - dragOffsetRef.current.dx;
                      const y = my - dragOffsetRef.current.dy;
                      const clampedX = Math.max(0, Math.min(baseImg.width, x));
                      const clampedY = Math.max(0, Math.min(baseImg.height, y));
                      setNorthPos({ x: clampedX, y: clampedY });
                      redraw();
                      return;
                    }
                    if (toolStage >= 2 && isAreaDragging && activeAreaKey) {
                      setAreas(prev => prev.map(area => {
                        if (area.key !== activeAreaKey) return area;
                        const r = { ...area.rect };
                        if (areaDragModeRef.current === 'move') {
                          r.x = Math.round(mx - areaDragOffsetRef.current.dx);
                          r.y = Math.round(my - areaDragOffsetRef.current.dy);
                        } else if (areaDragModeRef.current === 'resize' && areaResizeHandleRef.current) {
                          const minW = 30;
                          const minH = 20;
                          switch (areaResizeHandleRef.current) {
                            case 'nw': r.w += r.x - mx; r.h += r.y - my; r.x = mx; r.y = my; break;
                            case 'ne': r.w = mx - r.x; r.h += r.y - my; r.y = my; break;
                            case 'sw': r.w += r.x - mx; r.x = mx; r.h = my - r.y; break;
                            case 'se': r.w = mx - r.x; r.h = my - r.y; break;
                          }
                          r.w = Math.max(minW, r.w);
                          r.h = Math.max(minH, r.h);
                        }
                        return { ...area, rect: r };
                      }));
                      redraw();
                    }
                  }}
                  onMouseUp={() => {
                    if (isDraggingNorth) { setIsDraggingNorth(false); pushHistory(); }
                    if (isAreaDragging) { setIsAreaDragging(false); areaDragModeRef.current = null; areaResizeHandleRef.current = null; pushHistory(); }
                  }}
                  onMouseLeave={() => {
                    if (isDraggingNorth) setIsDraggingNorth(false);
                    if (isAreaDragging) { setIsAreaDragging(false); areaDragModeRef.current = null; areaResizeHandleRef.current = null; }
                  }}
                />
                {hasImage && (
                  <div className="absolute left-3 bottom-3 text-gray-700/70 text-xs bg-white/70 px-2 py-0.5 rounded border border-white/60 select-none">
                    floor plan analysis
                  </div>
                )}
                <canvas
                  ref={overlayCanvasRef}
                  className="absolute top-0 left-0"
                  style={{ pointerEvents: annotateOn || isSelectingWall ? 'auto' : 'none' }}
                  onMouseDown={(e) => {
                    if (!baseImg) return;
                    if (isSelectingWall) {
                      const overlay = overlayCanvasRef.current;
                      if (!overlay) return;
                      const rect = overlay.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      const y = e.clientY - rect.top;
                      const next = [...wallPoints, { x: Math.round(x), y: Math.round(y) }];
                      setWallPoints(next);
                      const octx = overlay.getContext('2d');
                      if (octx) {
                        octx.clearRect(0, 0, overlay.width, overlay.height);
                      }
                      // Draw wall points in the order they were clicked for feedback
                      redraw(next);
                      setInfo(`${next.length} points selected. Click "Get Center" when ready (minimum 3 points required).`);
                      pushHistory();
                      return;
                    }
                    if (!annotateOn) return;
                    const overlay = overlayCanvasRef.current;
                    if (!overlay) return;
                    const rect = overlay.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    setIsDrawing(true);
                    lastPointRef.current = { x, y };
                  }}
                  onMouseMove={(e) => {
                    if (!baseImg) return;
                    if (isSelectingWall) return;
                    if (!isDrawing) return;
                    const overlay = overlayCanvasRef.current;
                    if (!overlay) return;
                    const ctx = overlay.getContext('2d');
                    if (!ctx) return;
                    const rect = overlay.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    const last = lastPointRef.current;
                    if (!last) { lastPointRef.current = { x, y }; return; }
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.strokeStyle = brushColor;
                    ctx.lineWidth = brushSize;
                    ctx.beginPath();
                    ctx.moveTo(last.x, last.y);
                    ctx.lineTo(x, y);
                    ctx.stroke();
                    lastPointRef.current = { x, y };
                  }}
                  onMouseUp={() => { if (!isSelectingWall) { setIsDrawing(false); lastPointRef.current = null; } }}
                  onMouseLeave={() => { if (!isSelectingWall) { setIsDrawing(false); lastPointRef.current = null; } }}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    console.log('File input changed!', e.target.files);
                    setLoadError(null);
                    const file = e.target.files?.[0];
                    if (!file) {
                      console.log('No file selected');
                      return;
                    }
                    
                    console.log('File selected:', file.name, file.type, file.size);
                    
                    if (!file.type.startsWith('image/')) {
                      setLoadError('Only image files are allowed');
                      console.log('Invalid file type');
                      return;
                    }
                    
                    console.log('Reading file...');
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      console.log('File read successfully');
                      const dataUrl = event.target?.result as string;
                      const img2 = new Image();
                      img2.onload = () => {
                        console.log('Image loaded:', img2.width, 'x', img2.height);
                        const canvas = canvasRef.current;
                        if (!canvas) {
                          console.log('Canvas not found');
                          return;
                        }
                        const ctx = canvas.getContext('2d');
                        if (!ctx) {
                          console.log('Canvas context not found');
                          return;
                        }
                        const w = img2.width;
                        const h = img2.height;
                        canvas.width = w;
                        canvas.height = h;
                        ctx.clearRect(0, 0, w, h);
                        ctx.drawImage(img2, 0, 0);
                        setBaseImg(img2);
                        setInfo(`${w}×${h} - Image loaded successfully!`);
                        setHasImage(true);
                        setShowCenter(false);
                        setNorthPos(null);
                        setNorthFixed(false);
                        setWallPoints([]);
                        setWallCentroid(null);
                        setProgressStage('idle');
                        const overlay = overlayCanvasRef.current;
                        if (overlay) {
                          overlay.width = w;
                          overlay.height = h;
                          overlay.style.width = `${w}px`;
                          overlay.style.height = `${h}px`;
                        }
                        // seed history at image load
                        pushHistory();
                        console.log('Image processing complete!');
                      };
                      img2.onerror = (error) => {
                        console.log('Image load error:', error);
                        setLoadError('Failed to load image');
                      };
                      img2.src = dataUrl;
                    };
                    reader.onerror = (error) => {
                      console.log('File read error:', error);
                      setLoadError('Failed to read file');
                    };
                    reader.readAsDataURL(file);
                    // Don't clear the input value immediately
                    setTimeout(() => {
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }, 100);
                  }}
                />
                {hasImage && info && (
                  <div className="absolute top-3 right-3 text-xs text-gray-600 bg-white/80 px-2 py-1 rounded border">
                    {info}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Preview Modal */}
        {previewFlatId && previewData && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-2xl w-[90vw] max-w-4xl max-h-[90vh] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b">
                <div className="font-semibold text-gray-800">Preview • {(previewFlatId ?? '').replaceAll('_', ' / ')}</div>
                <button className="text-2xl leading-none px-2 hover:text-gray-700" onClick={() => { setPreviewFlatId(null); setPreviewData(null); }}>×</button>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-auto">
                <div className="rounded-lg border bg-gray-50 overflow-hidden">
                  {previewData.imageUrl ? (
                    <img src={previewData.imageUrl} alt="Flat preview" className="w-full h-full object-contain" />
                  ) : (
                    <div className="p-8 text-center text-gray-500">No image snapshot saved</div>
                  )}
                </div>
                <div className="rounded-lg border p-3">
                  <div className="font-semibold mb-2 text-gray-700">Areas & Directions</div>
                  {previewData.areas && Array.isArray(previewData.areas) && previewData.areas.length > 0 ? (
                    <div className="space-y-1 text-sm">
                      {previewData.areas.slice(0, 20).map((a: any) => (
                        <div key={a.key} className="flex justify-between border-b py-1">
                          <span className="text-gray-700">{a.key}</span>
                          <span className="font-medium">{a.direction || 'N/A'}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-gray-500">No areas saved</div>
                  )}
                </div>
              </div>
              <div className="px-4 py-3 border-t flex justify-end">
                <button className="bg-gray-800 text-white px-4 py-2 rounded-lg" onClick={() => { setPreviewFlatId(null); setPreviewData(null); }}>Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageAnalysisPage;
