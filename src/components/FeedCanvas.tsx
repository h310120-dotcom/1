import React, { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Trash2, Palette, PenTool, Sticker, Plus, Loader2, X } from 'lucide-react';
import { removeBackground } from '@imgly/background-removal';

interface Point {
  x: number;
  y: number;
}

interface DrawingData {
  type?: 'line' | 'sticker';
  x0: number;
  y0: number;
  x1?: number;
  y1?: number;
  color?: string;
  size?: number;
  sticker?: string;
}

interface CursorData {
  id: string;
  x: number;
  y: number;
  color: string;
}

export default function FeedCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [mode, setMode] = useState<'draw' | 'sticker'>('draw');
  const [currentSticker, setCurrentSticker] = useState<string>('⭐');
  const [customStickers, setCustomStickers] = useState<string[]>([]);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const STICKERS = ['⭐', '🔥', '💖', '👀', '🚀', '🎉'];
  const [color, setColor] = useState('#3b82f6'); // Default blue
  const [brushSize, setBrushSize] = useState(3);
  const [cursors, setCursors] = useState<Record<string, CursorData>>({});
  
  // Refs for tracking drawing state without triggering re-renders
  const currentPos = useRef<Point>({ x: 0, y: 0 });
  const lastEmitTime = useRef<number>(0);
  const THROTTLE_MS = 1000 / 25; // 25 fps

  useEffect(() => {
    // Initialize Socket.io connection
    const newSocket = io();
    setSocket(newSocket);

    // Setup canvas context
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle incoming drawing data
    newSocket.on('drawing-data', (data: DrawingData) => {
      if (data.type === 'sticker') {
        drawSticker(ctx, data.x0, data.y0, data.sticker!, data.size!, false);
      } else {
        drawLine(ctx, data.x0, data.y0, data.x1!, data.y1!, data.color!, data.size!, false);
      }
    });

    // Handle incoming cursor movements
    newSocket.on('cursor-move', (data: CursorData) => {
      setCursors(prev => ({ ...prev, [data.id]: data }));
    });

    // Handle cursor removal on disconnect
    newSocket.on('cursor-remove', (id: string) => {
      setCursors(prev => {
        const newCursors = { ...prev };
        delete newCursors[id];
        return newCursors;
      });
    });

    // Handle clear canvas
    newSocket.on('clear-canvas', () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    });

    // Resize canvas to fit container
    const resizeCanvas = () => {
      if (containerRef.current && canvas) {
        // Save current drawing
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        if (tempCtx) tempCtx.drawImage(canvas, 0, 0);

        // Resize
        canvas.width = containerRef.current.clientWidth;
        canvas.height = 300; // Fixed height for the feed

        // Restore drawing
        ctx.drawImage(tempCanvas, 0, 0);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      newSocket.disconnect();
    };
  }, []);

  const drawLine = (
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    strokeColor: string,
    lineWidth: number,
    emit: boolean
  ) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.closePath();

    if (!emit || !socket) return;

    const now = Date.now();
    // Throttle emissions
    if (now - lastEmitTime.current > THROTTLE_MS) {
      socket.emit('drawing-data', { type: 'line', x0, y0, x1, y1, color: strokeColor, size: lineWidth });
      lastEmitTime.current = now;
    }
  };

  const drawSticker = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    sticker: string,
    size: number,
    emit: boolean
  ) => {
    // Check if it's a custom image (base64 data URL)
    if (sticker.startsWith('data:image/')) {
      const img = new Image();
      img.onload = () => {
        // Calculate dimensions based on brush size
        const targetSize = size * 10 + 30;
        const aspect = img.width / img.height;
        let w = targetSize;
        let h = targetSize / aspect;
        if (aspect < 1) {
          h = targetSize;
          w = targetSize * aspect;
        }
        ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
      };
      img.src = sticker;
    } else {
      // Draw emoji
      ctx.font = `${size * 4 + 16}px Arial`; // Scale emoji size based on brush size
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sticker, x, y);
    }

    if (!emit || !socket) return;
    socket.emit('drawing-data', { type: 'sticker', x0: x, y0: y, sticker, size });
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent): Point | null => {
    if (!canvasRef.current) return null;
    const rect = canvasRef.current.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const onMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    const pos = getCoordinates(e);
    if (!pos) return;

    if (mode === 'sticker') {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          drawSticker(ctx, pos.x, pos.y, currentSticker, brushSize, true);
        }
      }
      return;
    }

    setIsDrawing(true);
    currentPos.current = pos;
  };

  const onMouseUp = (e: React.MouseEvent | React.TouchEvent) => {
    if (mode === 'sticker') return;
    if (!isDrawing) return;
    setIsDrawing(false);
    
    // Emit the final line segment to ensure completeness
    const pos = getCoordinates(e);
    if (pos && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        drawLine(ctx, currentPos.current.x, currentPos.current.y, pos.x, pos.y, color, brushSize, true);
        // Force emit the final point regardless of throttle
        socket?.emit('drawing-data', { 
          type: 'line',
          x0: currentPos.current.x, 
          y0: currentPos.current.y, 
          x1: pos.x, 
          y1: pos.y, 
          color, 
          size: brushSize 
        });
      }
    }
  };

  const onMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    const pos = getCoordinates(e);
    if (!pos) return;

    // Emit cursor position for other users to see
    if (socket) {
      const now = Date.now();
      if (now - lastEmitTime.current > THROTTLE_MS) {
        socket.emit('cursor-move', { x: pos.x, y: pos.y, color });
      }
    }

    if (mode === 'sticker') return;
    if (!isDrawing) return;

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        drawLine(ctx, currentPos.current.x, currentPos.current.y, pos.x, pos.y, color, brushSize, true);
        currentPos.current = pos;
      }
    }
  };

  const handleClear = () => {
    if (socket) {
      socket.emit('clear-canvas');
    }
  };

  const handleDeleteSticker = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    const stickerToDelete = customStickers[index];
    setCustomStickers(prev => prev.filter((_, i) => i !== index));
    if (currentSticker === stickerToDelete) {
      setCurrentSticker(STICKERS[0]); // Reset to default star
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Limit size to 5MB
    if (file.size > 5 * 1024 * 1024) {
      alert('Image is too large! Please choose an image under 5MB.');
      return;
    }

    setIsProcessingImage(true);

    try {
      // Remove background
      const blob = await removeBackground(file);
      
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setCustomStickers(prev => [...prev, dataUrl]);
        setCurrentSticker(dataUrl);
        setIsProcessingImage(false);
      };
      reader.readAsDataURL(blob);
    } catch (error) {
      console.error("Background removal failed:", error);
      // Fallback to original image
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setCustomStickers(prev => [...prev, dataUrl]);
        setCurrentSticker(dataUrl);
        setIsProcessingImage(false);
      };
      reader.readAsDataURL(file);
    }
    
    // Reset input so the same file can be uploaded again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Prevent scrolling when touching the canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const preventScroll = (e: TouchEvent) => {
      e.preventDefault();
    };

    canvas.addEventListener('touchstart', preventScroll, { passive: false });
    canvas.addEventListener('touchmove', preventScroll, { passive: false });

    return () => {
      canvas.removeEventListener('touchstart', preventScroll);
      canvas.removeEventListener('touchmove', preventScroll);
    };
  }, []);

  return (
    <div className="bg-white rounded-2xl brutal-border brutal-shadow overflow-hidden mb-8" ref={containerRef}>
      {/* Header */}
      <div className="bg-slate-50 border-b-2 border-black p-3 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <Palette className="w-5 h-5 text-sky-500" />
          Live Co-op Canvas
        </div>
        <div className="text-xs font-bold text-slate-500 bg-slate-200 px-2 py-1 rounded-full">
          {Object.keys(cursors).length + 1} Online
        </div>
      </div>

      {/* Canvas Area */}
      <div className="relative bg-slate-100 cursor-crosshair">
        <canvas
          ref={canvasRef}
          onMouseDown={onMouseDown}
          onMouseUp={onMouseUp}
          onMouseOut={onMouseUp}
          onMouseMove={onMouseMove}
          onTouchStart={onMouseDown}
          onTouchEnd={onMouseUp}
          onTouchCancel={onMouseUp}
          onTouchMove={onMouseMove}
          className="block w-full touch-none"
        />
        
        {/* Render other users' cursors */}
        {Object.values(cursors).map(cursor => (
          <div
            key={cursor.id}
            className="absolute pointer-events-none transition-all duration-75 ease-linear"
            style={{
              left: cursor.x,
              top: cursor.y,
              transform: 'translate(-50%, -50%)'
            }}
          >
            <div 
              className="w-3 h-3 rounded-full border-2 border-white shadow-sm"
              style={{ backgroundColor: cursor.color }}
            />
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="p-3 bg-white flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          {/* Mode Toggle */}
          <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setMode('draw')}
              className={`no-cursor p-1.5 rounded-md transition-colors ${mode === 'draw' ? 'bg-white shadow-sm text-sky-500' : 'text-slate-500 hover:text-slate-700'}`}
              title="Draw"
            >
              <PenTool className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMode('sticker')}
              className={`no-cursor p-1.5 rounded-md transition-colors ${mode === 'sticker' ? 'bg-white shadow-sm text-sky-500' : 'text-slate-500 hover:text-slate-700'}`}
              title="Stickers"
            >
              <Sticker className="w-4 h-4" />
            </button>
          </div>

          <div className="w-px h-6 bg-slate-200" />

          {/* Colors or Stickers based on mode */}
          {mode === 'draw' ? (
            <div className="flex gap-2">
              {['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#000000'].map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  data-cursor-text="COLOR"
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${color === c ? 'scale-125 border-slate-800' : 'border-transparent hover:scale-110'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          ) : (
            <div className="flex gap-2 items-center">
              {STICKERS.map(s => (
                <button
                  key={s}
                  onClick={() => setCurrentSticker(s)}
                  className={`no-cursor w-6 h-6 flex items-center justify-center text-lg transition-transform ${currentSticker === s ? 'scale-125 drop-shadow-md' : 'hover:scale-110 opacity-70 hover:opacity-100'}`}
                >
                  {s}
                </button>
              ))}
              
              {/* Custom Uploaded Stickers */}
              {customStickers.map((s, i) => (
                <div key={i} className="relative group">
                  <button
                    onClick={() => setCurrentSticker(s)}
                    className={`no-cursor w-8 h-8 flex items-center justify-center transition-transform ${currentSticker === s ? 'scale-110 drop-shadow-md ring-2 ring-sky-400 rounded-sm' : 'hover:scale-105 opacity-80 hover:opacity-100'}`}
                  >
                    <img src={s} alt="custom sticker" className="w-full h-full object-contain" />
                  </button>
                  <button
                    onClick={(e) => handleDeleteSticker(e, i)}
                    data-cursor-text="REMOVE"
                    className="absolute -top-2 -right-2 w-4 h-4 bg-rose-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-rose-600 z-10"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {/* Upload Button */}
              <button
                onClick={() => !isProcessingImage && fileInputRef.current?.click()}
                data-cursor-text={isProcessingImage ? "PROCESSING" : "UPLOAD"}
                disabled={isProcessingImage}
                className={`w-6 h-6 flex items-center justify-center rounded-full transition-colors ml-1 ${isProcessingImage ? 'bg-sky-100 text-sky-500 cursor-wait' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
              >
                {isProcessingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              </button>
              <input 
                type="file" 
                accept="image/*" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
              />
            </div>
          )}

          <div className="w-px h-6 bg-slate-200" />

          {/* Brush Size */}
          <div className="flex items-center gap-2 text-slate-600">
            <PenTool className="w-4 h-4" />
            <input 
              type="range" 
              min="1" 
              max="20" 
              value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value))}
              data-cursor-text="SIZE"
              className="w-24 accent-slate-800 cursor-none"
            />
          </div>
        </div>

        {/* Clear Button (Admin only conceptually, but available to all for demo) */}
        <button 
          onClick={handleClear}
          data-cursor-text="DELETE"
          className="flex items-center gap-1 text-xs font-bold text-rose-500 hover:text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          Clear Canvas
        </button>
      </div>
    </div>
  );
}
