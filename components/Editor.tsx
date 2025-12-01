




import React, { useState, useRef } from 'react';
import { Platform, PostState, TextStyle, LayoutPositions } from '../types';
import { 
  Instagram, 
  Facebook, 
  Youtube,
  Smartphone,
  Wand2, 
  Image as ImageIcon, 
  MapPin, 
  Calendar, 
  Clock,
  Type,
  User,
  Upload,
  Loader2,
  Layers,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  Frame,
  Trash2,
  History,
  Eye,
  EyeOff,
  MoveHorizontal,
  MoveVertical,
  Download,
  Palette,
  Baseline,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ALargeSmall,
  Highlighter,
  X,
  Move,
  RectangleVertical,
  Lock,
  Unlock
} from 'lucide-react';
import { generateCaption, generateImage } from '../services/gemini';

interface EditorProps {
  post: PostState;
  onChange: (updates: Partial<PostState>) => void;
  onPositionChange: (platform: Platform, element: keyof LayoutPositions, axis: 'x' | 'y', value: number) => void;
  onLockToggle: (platform: Platform, element: keyof LayoutPositions, axis: 'lockedX' | 'lockedY') => void;
  
  // Controlled State Props
  textStudioOpen: boolean;
  setTextStudioOpen: (open: boolean) => void;
  activeTextElement: keyof LayoutPositions;
  setActiveTextElement: (element: keyof LayoutPositions) => void;
}

const SingleAxisControl = ({ 
  value, 
  onChange, 
  icon: Icon, 
  label,
  accentClass,
  max = 100,
  isLocked = false,
  onToggleLock
}: { 
  value: number; 
  onChange: (val: number) => void; 
  icon?: React.ElementType; 
  label: string;
  accentClass: string;
  max?: number;
  isLocked?: boolean;
  onToggleLock?: () => void;
}) => {
  return (
    <div className="flex items-center gap-2 flex-1 min-w-0">
      {Icon && <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${isLocked ? 'text-gray-300' : 'text-gray-400'}`} />}
      <input 
        type="range" 
        min="0" 
        max={max} 
        step="0.1"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        disabled={isLocked}
        className={`w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer hover:accent-opacity-80 focus:outline-none focus:ring-2 focus:ring-opacity-20 ${accentClass} ${isLocked ? 'opacity-50 cursor-not-allowed grayscale' : ''}`}
        title={label}
      />
      <input
        type="number"
        min="0"
        max={max}
        step="0.1"
        value={value}
        disabled={isLocked}
        onChange={(e) => {
          const val = parseFloat(e.target.value);
          if (!isNaN(val)) onChange(val);
        }}
        className={`w-10 text-[10px] text-right font-mono text-gray-600 border border-gray-200 rounded px-1 py-0.5 focus:ring-1 focus:ring-indigo-500 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none bg-white/50 ${isLocked ? 'opacity-50 text-gray-400' : ''}`}
      />
      {onToggleLock && (
        <button 
          onClick={onToggleLock}
          className={`p-1 rounded hover:bg-gray-200 transition-colors ${isLocked ? 'text-indigo-500 bg-indigo-50' : 'text-gray-400'}`}
          title={isLocked ? "Posizione bloccata" : "Sblocca posizione"}
        >
          {isLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
        </button>
      )}
    </div>
  );
};

const VisibilityToggle = ({ 
  itemKey, 
  visible, 
  onToggle 
}: { 
  itemKey: string; 
  visible: boolean; 
  onToggle: () => void 
}) => (
  <button
    onClick={onToggle}
    className={`p-1.5 rounded-md transition-colors ${
      visible 
        ? 'text-indigo-600 hover:bg-indigo-50' 
        : 'text-gray-300 hover:text-gray-400'
    }`}
    title={visible ? "Nascondi nella grafica" : "Mostra nella grafica"}
  >
    {visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
  </button>
);

const TextStudio = ({ 
  post, 
  onClose,
  onChange,
  onPositionChange,
  onLockToggle,
  activeTab,
  onTabChange
}: { 
  post: PostState; 
  onClose: () => void;
  onChange: (updates: Partial<PostState>) => void;
  onPositionChange: (platform: Platform, element: keyof LayoutPositions, axis: 'x' | 'y', value: number) => void;
  onLockToggle: (platform: Platform, element: keyof LayoutPositions, axis: 'lockedX' | 'lockedY') => void;
  activeTab: keyof LayoutPositions;
  onTabChange: (tab: keyof LayoutPositions) => void;
}) => {

  const updateStyle = (key: keyof TextStyle, value: any) => {
    // Need to cast activeTab to the key of textStyles because LayoutPositions keys match textStyles keys
    const styleKey = activeTab as keyof PostState['textStyles'];
    
    onChange({
      textStyles: {
        ...post.textStyles,
        [styleKey]: {
          ...post.textStyles[styleKey],
          [key]: value
        }
      }
    });
  };

  const currentStyle = post.textStyles[activeTab as keyof PostState['textStyles']];
  const currentPos = post.elementPositions[post.platform][activeTab];

  const fonts = [
    { name: 'Inter', label: 'Modern Sans' },
    { name: 'Montserrat', label: 'Bold Geometric' },
    { name: 'Playfair Display', label: 'Elegant Serif' },
    { name: 'Roboto Mono', label: 'Monospace' },
    { name: 'Oswald', label: 'Condensed' },
    { name: 'Merriweather', label: 'Classic Serif' },
  ];

  const elements = [
    { id: 'title', label: 'Titolo' },
    { id: 'subtitle', label: 'Sottotitolo' },
    { id: 'caption', label: 'Didascalia' },
    { id: 'date', label: 'Data' },
    { id: 'time', label: 'Ora' },
    { id: 'location', label: 'Luogo' },
  ];

  return (
    <div className="absolute inset-0 bg-white z-50 flex flex-col animate-in slide-in-from-left-5 fade-in duration-300">
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
         <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-600 rounded-lg text-white">
               <Type className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Text Studio</h3>
              <p className="text-xs text-gray-500">Editor tipografico professionale</p>
            </div>
         </div>
         <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X className="w-5 h-5 text-gray-500" />
         </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
         <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {elements.map(el => (
              <button
                key={el.id}
                onClick={() => onTabChange(el.id as any)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all border ${
                  activeTab === el.id 
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' 
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {el.label}
              </button>
            ))}
         </div>

         <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Font Family</label>
            <div className="grid grid-cols-2 gap-2">
               {fonts.map(font => (
                 <button
                   key={font.name}
                   onClick={() => updateStyle('fontFamily', font.name)}
                   className={`p-3 text-left border rounded-lg transition-all ${
                     currentStyle.fontFamily === font.name 
                       ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-200' 
                       : 'border-gray-200 hover:border-gray-300'
                   }`}
                 >
                    <span className="block text-sm" style={{ fontFamily: font.name }}>{font.name}</span>
                    <span className="text-[10px] text-gray-400">{font.label}</span>
                 </button>
               ))}
            </div>
         </div>

         <div className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
            <div className="space-y-2">
               <div className="flex justify-between text-xs font-semibold text-gray-500">
                 <span className="flex items-center gap-1"><ALargeSmall className="w-3 h-3" /> Dimensione</span>
                 <span>{currentStyle.fontSize.toFixed(1)}</span>
               </div>
               <SingleAxisControl 
                  value={currentStyle.fontSize} 
                  onChange={(val) => updateStyle('fontSize', val)} 
                  label="Font Size" 
                  accentClass="accent-indigo-600"
                  max={15}
                  icon={undefined as any}
               />
            </div>
            
            {/* Fine Tuning Positioning Block */}
            <div className="pt-2 border-t border-gray-200 mt-2">
               <div className="flex justify-between text-xs font-semibold text-gray-500 mb-2">
                 <span className="flex items-center gap-1"><Move className="w-3 h-3" /> Posizionamento Fine</span>
               </div>
               <div className="flex flex-col gap-3">
                  <SingleAxisControl 
                    value={currentPos.x}
                    onChange={(val) => onPositionChange(post.platform, activeTab, 'x', val)}
                    icon={MoveHorizontal}
                    label={`X: ${currentPos.x.toFixed(1)}%`}
                    accentClass="accent-indigo-500"
                    isLocked={currentPos.lockedX}
                    onToggleLock={() => onLockToggle(post.platform, activeTab, 'lockedX')}
                  />
                  <SingleAxisControl 
                    value={currentPos.y}
                    onChange={(val) => onPositionChange(post.platform, activeTab, 'y', val)}
                    icon={MoveVertical}
                    label={`Y: ${currentPos.y.toFixed(1)}%`}
                    accentClass="accent-blue-700"
                    isLocked={currentPos.lockedY}
                    onToggleLock={() => onLockToggle(post.platform, activeTab, 'lockedY')}
                  />
               </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-gray-200 mt-2">
               <div className="flex bg-white rounded-lg border border-gray-200 p-1 shadow-sm">
                  <button 
                    onClick={() => updateStyle('isBold', !currentStyle.isBold)}
                    className={`p-2 rounded transition-colors ${currentStyle.isBold ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:bg-gray-50'}`}
                    title="Grassetto"
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => updateStyle('isItalic', !currentStyle.isItalic)}
                    className={`p-2 rounded transition-colors ${currentStyle.isItalic ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:bg-gray-50'}`}
                    title="Corsivo"
                  >
                    <Italic className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => updateStyle('isUppercase', !currentStyle.isUppercase)}
                    className={`p-2 rounded transition-colors ${currentStyle.isUppercase ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:bg-gray-50'}`}
                    title="Maiuscolo"
                  >
                    <span className="text-xs font-bold">AA</span>
                  </button>
               </div>

               <div className="flex bg-white rounded-lg border border-gray-200 p-1 shadow-sm">
                  <button 
                    onClick={() => updateStyle('textAlign', 'left')}
                    className={`p-2 rounded transition-colors ${currentStyle.textAlign === 'left' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:bg-gray-50'}`}
                  >
                    <AlignLeft className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => updateStyle('textAlign', 'center')}
                    className={`p-2 rounded transition-colors ${currentStyle.textAlign === 'center' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:bg-gray-50'}`}
                  >
                    <AlignCenter className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => updateStyle('textAlign', 'right')}
                    className={`p-2 rounded transition-colors ${currentStyle.textAlign === 'right' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:bg-gray-50'}`}
                  >
                    <AlignRight className="w-4 h-4" />
                  </button>
               </div>
            </div>
         </div>

         <div className="space-y-4">
             <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Colori & Effetti</label>
             
             <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <span className="flex items-center gap-2 text-sm text-gray-700">
                  <Palette className="w-4 h-4 text-gray-400" /> Colore Testo
                </span>
                <div className="flex items-center gap-2">
                   <input 
                     type="color" 
                     value={currentStyle.color} 
                     onChange={(e) => updateStyle('color', e.target.value)}
                     className="w-8 h-8 rounded cursor-pointer border-none bg-transparent"
                   />
                   <span className="text-xs font-mono text-gray-500 uppercase">{currentStyle.color}</span>
                </div>
             </div>

             <div className="p-3 border border-gray-200 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-gray-700">
                    <Highlighter className="w-4 h-4 text-gray-400" /> Bordo (Outline)
                  </span>
                  <input 
                     type="color" 
                     value={currentStyle.shadowColor} 
                     onChange={(e) => updateStyle('shadowColor', e.target.value)}
                     className="w-6 h-6 rounded cursor-pointer border-none bg-transparent"
                   />
                </div>
                <div className="pt-1">
                   <SingleAxisControl 
                      value={currentStyle.shadowWidth} 
                      onChange={(val) => updateStyle('shadowWidth', val)} 
                      label="Spessore Bordo" 
                      accentClass="accent-pink-500"
                      max={4}
                      icon={undefined as any}
                   />
                </div>
             </div>
         </div>
      </div>
    </div>
  );
};

const Editor: React.FC<EditorProps> = ({ 
  post, 
  onChange, 
  onPositionChange,
  onLockToggle,
  textStudioOpen,
  setTextStudioOpen,
  activeTextElement,
  setActiveTextElement
}) => {
  const [isGeneratingText, setIsGeneratingText] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isGeneratingMask, setIsGeneratingMask] = useState(false);
  
  const [promptTopic, setPromptTopic] = useState('');
  const [imagePrompt, setImagePrompt] = useState('');
  const [maskPrompt, setMaskPrompt] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const maskInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'image' | 'maskImage') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (field === 'maskImage') {
           onChange({ [field]: reader.result as string });
        } else {
           onChange({ [field]: reader.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const getAspectRatio = (): string => {
    switch(post.platform) {
      case Platform.YouTube: return "16:9";
      case Platform.Stories: return "9:16";
      case Platform.Facebook: return "4:3";
      case Platform.InstagramPortrait: return "4:5";
      case Platform.Instagram:
      default: return "1:1";
    }
  };

  const handleGenerateCaption = async () => {
    if (!promptTopic) return;
    setIsGeneratingText(true);
    try {
      const caption = await generateCaption(post.platform, promptTopic, 'Professional but engaging');
      onChange({ caption });
    } catch (error) {
      alert("Errore durante la generazione del testo. Controlla la tua API Key.");
    } finally {
      setIsGeneratingText(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!imagePrompt) return;
    setIsGeneratingImage(true);
    try {
      const aspectRatio = getAspectRatio();
      const imageBase64 = await generateImage(imagePrompt, aspectRatio);
      onChange({ 
        image: imageBase64,
        generatedImagesHistory: [imageBase64, ...post.generatedImagesHistory]
      });
    } catch (error: any) {
      console.error(error);
      alert(`Errore generazione immagine: ${error.message}`);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleDownloadImage = () => {
    if (!post.image) return;
    const link = document.createElement('a');
    link.href = post.image;
    link.download = `generated-image-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteHistoryImage = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    const newHistory = [...post.generatedImagesHistory];
    newHistory.splice(index, 1);
    onChange({ generatedImagesHistory: newHistory });
  };

  const processMaskTransparency = (base64Image: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(base64Image);
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        let minX = canvas.width;
        let minY = canvas.height;
        let maxX = 0;
        let maxY = 0;
        let foundContent = false;

        for (let y = 0; y < canvas.height; y++) {
          for (let x = 0; x < canvas.width; x++) {
            const i = (y * canvas.width + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            const isGreenScreen = g > 150 && g > r + 60 && g > b + 60;

            if (isGreenScreen) {
              data[i + 3] = 0; // Alpha = 0 (Trasparente)
            } else {
              foundContent = true;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (!foundContent) {
           resolve(base64Image);
           return;
        }

        ctx.putImageData(imageData, 0, 0);

        const cropWidth = maxX - minX + 1;
        const cropHeight = maxY - minY + 1;
        
        if (cropWidth <= 1 || cropHeight <= 1) {
             resolve(canvas.toDataURL('image/png'));
             return;
        }

        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = cropWidth;
        cropCanvas.height = cropHeight;
        const cropCtx = cropCanvas.getContext('2d');
        
        if (cropCtx) {
            cropCtx.drawImage(canvas, minX, minY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
            resolve(cropCanvas.toDataURL('image/png'));
        } else {
            resolve(canvas.toDataURL('image/png'));
        }
      };
      img.onerror = (e) => reject(e);
      img.src = base64Image;
    });
  };

  const handleGenerateMask = async () => {
    if (!maskPrompt) return;
    setIsGeneratingMask(true);
    try {
      const aspectRatio = getAspectRatio();
      const framePrompt = `A high contrast graphic frame border, ${maskPrompt}. The design must be extremely close to the edges of the image. Center must be filled with solid bright lime green color (Hex #00FF00). Isolated on a solid bright lime green background. Flat vector style, no shadows.`;
      const rawImageBase64 = await generateImage(framePrompt, aspectRatio);
      const processedMask = await processMaskTransparency(rawImageBase64);
      onChange({ maskImage: processedMask });
    } catch (error: any) {
      alert(`Errore durante la generazione della cornice: ${error.message}`);
    } finally {
      setIsGeneratingMask(false);
    }
  };

  const toggleVisibility = (key: keyof typeof post.visibleElements) => {
    onChange({
      visibleElements: {
        ...post.visibleElements,
        [key]: !post.visibleElements[key]
      }
    });
  };

  // Funzione wrapper che applica la posizione alla piattaforma corrente
  const applyPositionPreset = (position: 'top' | 'center' | 'bottom') => {
    let newPositions: LayoutPositions;

    if (position === 'top') {
      newPositions = {
        title: { x: 50, y: 15 },
        subtitle: { x: 50, y: 20 },
        caption: { x: 50, y: 30 },
        date: { x: 40, y: 8 },
        time: { x: 60, y: 8 },
        location: { x: 50, y: 40 }
      };
    } else if (position === 'center') {
      newPositions = {
        title: { x: 50, y: 40 },
        subtitle: { x: 50, y: 45 },
        caption: { x: 50, y: 55 },
        date: { x: 40, y: 30 },
        time: { x: 60, y: 30 },
        location: { x: 50, y: 65 }
      };
    } else {
      // Bottom
      newPositions = {
        title: { x: 50, y: 75 },
        subtitle: { x: 50, y: 80 },
        caption: { x: 50, y: 88 },
        date: { x: 40, y: 92 },
        time: { x: 60, y: 92 },
        location: { x: 50, y: 68 }
      };
    }
    
    // Aggiorniamo l'intero oggetto elementPositions per la piattaforma corrente
    onChange({
      overlayPosition: position,
      elementPositions: {
          ...post.elementPositions,
          [post.platform]: newPositions
      }
    });
  };

  const platforms = [
    { id: Platform.Instagram, icon: Instagram, color: 'text-pink-600', label: 'Instagram' },
    { id: Platform.InstagramPortrait, icon: RectangleVertical, color: 'text-pink-500', label: 'IG Portrait' },
    { id: Platform.Facebook, icon: Facebook, color: 'text-blue-600', label: 'Facebook' },
    { id: Platform.YouTube, icon: Youtube, color: 'text-red-600', label: 'YouTube' },
    { id: Platform.Stories, icon: Smartphone, color: 'text-purple-600', label: 'Storie' },
  ];

  return (
    <div className="h-full bg-white border-r border-gray-200 overflow-y-auto no-scrollbar shadow-xl z-10 flex flex-col relative">
      
      {textStudioOpen && (
        <TextStudio 
          post={post} 
          onClose={() => setTextStudioOpen(false)} 
          onChange={onChange}
          onPositionChange={onPositionChange}
          onLockToggle={onLockToggle}
          activeTab={activeTextElement}
          onTabChange={setActiveTextElement}
        />
      )}

      <div className="flex-1 p-6 space-y-8 pb-20">
        
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <span className="bg-gradient-to-r from-indigo-500 to-purple-600 text-transparent bg-clip-text">SocialStudio</span>
          </h2>
          <p className="text-sm text-gray-500 mt-1">Crea post e locandine per i social.</p>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">1. Piattaforma</label>
          <div className="grid grid-cols-5 gap-1">
            {platforms.map((p) => (
              <button
                key={p.id}
                onClick={() => onChange({ platform: p.id })}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-200 ${
                  post.platform === p.id
                    ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-200'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
                title={p.label}
              >
                <p.icon className={`w-5 h-5 mb-1 ${p.color}`} />
                <span className="text-[9px] font-medium text-gray-600 truncate w-full text-center">{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">2. Immagine</label>
          <div className="p-4 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
            {!post.image ? (
              <div className="text-center space-y-3">
                <div className="flex justify-center">
                  <ImageIcon className="w-10 h-10 text-gray-300" />
                </div>
                <div className="text-sm text-gray-500">
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="text-indigo-600 font-semibold hover:text-indigo-700"
                  >
                    Carica foto
                  </button>
                  <span className="mx-1">o</span>
                  <span className="text-gray-400">genera con AI</span>
                </div>
              </div>
            ) : (
              <div className="relative group">
                <img src={post.image} alt="Upload preview" className="w-full h-48 object-cover rounded-lg shadow-sm" />
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={handleDownloadImage}
                      className="p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                      title="Scarica sorgente"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => onChange({ image: null })}
                      className="p-1.5 bg-black/50 text-white rounded-full hover:bg-red-500 transition-colors"
                      title="Rimuovi"
                    >
                      <Upload className="w-4 h-4" />
                    </button>
                </div>
              </div>
            )}
            <input 
              ref={fileInputRef} 
              type="file" 
              accept="image/*" 
              onChange={(e) => handleFileChange(e, 'image')} 
              className="hidden" 
            />
          </div>
          
          <div className="space-y-2 mt-2">
            <div className="flex gap-2">
              <input 
                type="text"
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                placeholder="Descrivi immagine per l'AI..."
                className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <button
                onClick={handleGenerateImage}
                disabled={isGeneratingImage || !imagePrompt}
                className="px-3 py-2 bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-lg disabled:opacity-50 hover:shadow-md transition-all"
              >
                {isGeneratingImage ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
              </button>
            </div>

            {post.generatedImagesHistory.length > 0 && (
              <div className="relative pt-2">
                <div className="text-[10px] text-gray-400 font-medium mb-1 flex items-center gap-1">
                   <History className="w-3 h-3" /> Cronologia generazioni
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar snap-x">
                  {post.generatedImagesHistory.map((img, idx) => (
                    <div key={idx} className="relative group flex-shrink-0 snap-start">
                        <button
                          onClick={() => onChange({ image: img })}
                          className={`w-16 h-16 rounded-md overflow-hidden border-2 transition-all ${post.image === img ? 'border-indigo-600 ring-1 ring-indigo-200' : 'border-gray-200 hover:border-gray-300'}`}
                        >
                          <img src={img} alt={`History ${idx}`} className="w-full h-full object-cover" />
                        </button>
                        <button 
                          onClick={(e) => handleDeleteHistoryImage(e, idx)}
                          className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110"
                          title="Elimina"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
             3. Cornice & Branding
             {post.maskImage && <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">Attiva</span>}
          </label>
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-3">
             {post.maskImage ? (
                <div className="flex items-center gap-3">
                    <img src={post.maskImage} className="w-12 h-12 rounded border bg-white object-contain" alt="Frame" />
                    <div className="flex-1 text-xs text-gray-600">Maschera applicata</div>
                    <button 
                      onClick={() => onChange({ maskImage: null })}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                </div>
             ) : (
                <div className="text-center py-2 border border-dashed border-gray-300 rounded-lg hover:bg-slate-100 cursor-pointer" onClick={() => maskInputRef.current?.click()}>
                   <div className="flex flex-col items-center gap-1 text-gray-500">
                      <Frame className="w-5 h-5" />
                      <span className="text-xs font-medium">Carica PNG (con trasparenza)</span>
                   </div>
                </div>
             )}
             <input 
              ref={maskInputRef} 
              type="file" 
              accept="image/png,image/*" 
              onChange={(e) => handleFileChange(e, 'maskImage')} 
              className="hidden" 
             />

             <div className="flex gap-2">
                <input 
                  type="text"
                  value={maskPrompt}
                  onChange={(e) => setMaskPrompt(e.target.value)}
                  placeholder="Genera bordo (es. cornice minimal nera)"
                  className="flex-1 px-3 py-2 text-xs border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <button
                  onClick={handleGenerateMask}
                  disabled={isGeneratingMask || !maskPrompt}
                  className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg disabled:opacity-50 hover:bg-indigo-200 transition-all"
                >
                  {isGeneratingMask ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                </button>
             </div>
          </div>
        </div>

        <div className="space-y-4">
           <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">4. Dettagli & Testi</label>
              <button 
                 onClick={() => setTextStudioOpen(true)}
                 className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-pink-500 to-indigo-600 text-white rounded-full text-[10px] font-bold shadow-sm hover:shadow-md transition-all hover:scale-110"
              >
                 <Type className="w-3 h-3" />
                 TEXT STUDIO
              </button>
           </div>

          <div className="space-y-1">
             <div className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <Type className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={post.title}
                    onChange={(e) => onChange({ title: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                    placeholder="Titolo principale"
                  />
                </div>
                <VisibilityToggle 
                  itemKey="title" 
                  visible={post.visibleElements.title}
                  onToggle={() => toggleVisibility('title')}
                />
             </div>
          </div>

          <div className="space-y-1">
             <div className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <Baseline className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={post.subtitle}
                    onChange={(e) => onChange({ subtitle: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                    placeholder="Sottotitolo"
                  />
                </div>
                <VisibilityToggle 
                  itemKey="subtitle" 
                  visible={post.visibleElements.subtitle}
                  onToggle={() => toggleVisibility('subtitle')}
                />
             </div>
          </div>

          <div className="flex flex-col gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
            <div className="space-y-1">
              <label className="text-[10px] text-gray-500 uppercase font-semibold">Data</label>
              <div className="relative flex items-center gap-1">
                <div className="relative flex-1">
                    <Calendar className="absolute left-2.5 top-2 w-3.5 h-3.5 text-gray-400" />
                    <input
                    type="date"
                    value={post.date}
                    onChange={(e) => onChange({ date: e.target.value })}
                    className="w-full pl-8 pr-2 py-1.5 text-xs border border-gray-200 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                </div>
                <VisibilityToggle 
                  itemKey="date" 
                  visible={post.visibleElements.date}
                  onToggle={() => toggleVisibility('date')}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-gray-500 uppercase font-semibold">Ora</label>
               <div className="relative flex items-center gap-1">
                <div className="relative flex-1">
                    <Clock className="absolute left-2.5 top-2 w-3.5 h-3.5 text-gray-400" />
                    <input
                    type="time"
                    value={post.time}
                    onChange={(e) => onChange({ time: e.target.value })}
                    className="w-full pl-8 pr-2 py-1.5 text-xs border border-gray-200 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                </div>
                <VisibilityToggle 
                  itemKey="time" 
                  visible={post.visibleElements.time}
                  onToggle={() => toggleVisibility('time')}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-gray-500 uppercase font-semibold">Luogo</label>
               <div className="relative flex items-center gap-1">
                <div className="relative flex-1">
                    <MapPin className="absolute left-2.5 top-2 w-3.5 h-3.5 text-gray-400" />
                    <input
                    type="text"
                    value={post.location}
                    onChange={(e) => onChange({ location: e.target.value })}
                    className="w-full pl-8 pr-2 py-1.5 text-xs border border-gray-200 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Inserisci luogo"
                    />
                </div>
                <VisibilityToggle 
                  itemKey="location" 
                  visible={post.visibleElements.location}
                  onToggle={() => toggleVisibility('location')}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
                 <input 
                    type="text" 
                    value={promptTopic}
                    onChange={(e) => setPromptTopic(e.target.value)}
                    placeholder="Argomento post..."
                    className="flex-1 bg-white px-3 py-1.5 text-xs rounded-md border border-gray-200 focus:ring-1 focus:ring-indigo-500 outline-none"
                 />
                 <button 
                    onClick={handleGenerateCaption}
                    disabled={isGeneratingText || !promptTopic}
                    className="flex items-center gap-1 px-3 py-1.5 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-md hover:bg-indigo-200 disabled:opacity-50 transition-colors"
                 >
                    {isGeneratingText ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                    <span>AI</span>
                 </button>
                 <VisibilityToggle 
                   itemKey="caption" 
                   visible={post.visibleElements.caption}
                   onToggle={() => toggleVisibility('caption')}
                 />
            </div>
            <textarea
              value={post.caption}
              onChange={(e) => onChange({ caption: e.target.value })}
              rows={4}
              className="w-full p-3 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none transition-all"
              placeholder="Didascalia del post..."
            />
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  Stampa su Immagine
                </label>
                <span className="text-xs text-gray-500">Mostra titolo e dettagli sulla foto</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={post.showOverlay}
                  onChange={(e) => onChange({ showOverlay: e.target.checked })}
                  className="sr-only peer" 
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
          </div>

          {post.showOverlay && (
            <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 space-y-4 animate-in fade-in slide-in-from-top-2">
              <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase text-gray-500 font-semibold mb-1 block">Colore Testo Default</label>
                    <div className="flex gap-2">
                        <div className="flex bg-white rounded-md border border-gray-200 p-1 flex-1">
                            <button 
                              onClick={() => onChange({ overlayColor: '#ffffff' })}
                              className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors ${post.overlayColor === '#ffffff' ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}
                            >
                              Bianco
                            </button>
                            <button 
                              onClick={() => onChange({ overlayColor: '#000000' })}
                              className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors ${post.overlayColor === '#000000' ? 'bg-gray-100 text-black shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}
                            >
                              Nero
                            </button>
                        </div>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-gray-500 font-semibold mb-1 block">Posizione Globale</label>
                    <div className="flex bg-white rounded-md border border-gray-200 p-1">
                        <button 
                          onClick={() => applyPositionPreset('top')}
                          className={`flex-1 flex justify-center py-1.5 rounded transition-colors ${post.overlayPosition === 'top' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-400 hover:bg-gray-50'}`}
                          title="Sposta tutto in alto"
                        >
                          <AlignVerticalJustifyStart className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => applyPositionPreset('center')}
                          className={`flex-1 flex justify-center py-1.5 rounded transition-colors ${post.overlayPosition === 'center' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-400 hover:bg-gray-50'}`}
                          title="Sposta tutto al centro"
                        >
                          <AlignVerticalJustifyCenter className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => applyPositionPreset('bottom')}
                          className={`flex-1 flex justify-center py-1.5 rounded transition-colors ${post.overlayPosition === 'bottom' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-400 hover:bg-gray-50'}`}
                          title="Sposta tutto in basso"
                        >
                          <AlignVerticalJustifyEnd className="w-4 h-4" />
                        </button>
                    </div>
                  </div>
              </div>
              
              <div>
                  <label className="text-[10px] uppercase text-gray-500 font-semibold mb-1 flex justify-between">
                    <span>Sfondo Sfumato</span>
                    <span>{post.overlayOpacity}%</span>
                  </label>
                  <input 
                    type="range" 
                    min="0" 
                    max="90" 
                    value={post.overlayOpacity} 
                    onChange={(e) => onChange({ overlayOpacity: parseInt(e.target.value) })}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-gray-200">
           <details className="group">
              <summary className="flex cursor-pointer items-center justify-between text-xs font-semibold text-gray-400 uppercase tracking-wider list-none">
                 <span>5. Autore & Account</span>
                 <User className="w-4 h-4 group-open:rotate-180 transition-transform" />
              </summary>
              <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="space-y-1">
                    <label className="text-xs text-gray-500">Nome</label>
                    <input
                      type="text"
                      value={post.authorName}
                      onChange={(e) => onChange({ authorName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-gray-500">Handle (@)</label>
                    <input
                      type="text"
                      value={post.authorHandle}
                      onChange={(e) => onChange({ authorHandle: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg outline-none"
                    />
                  </div>
              </div>
           </details>
        </div>
      </div>
    </div>
  );
};

export default Editor;