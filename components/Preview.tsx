





import React, { useState, useRef, useEffect } from 'react';
import { Platform, PostState, TextStyle, LayoutPositions } from '../types';
import { 
  Heart, 
  MessageCircle, 
  Send, 
  Bookmark, 
  MoreHorizontal, 
  Share2, 
  ThumbsUp, 
  MessageSquare, 
  Youtube, 
  Globe, 
  MapPin, 
  Clock,
  Calendar,
  Download,
  Loader2,
  Check,
  Instagram,
  Facebook,
  Move
} from 'lucide-react';
import html2canvas from 'html2canvas';

interface PreviewProps {
  post: PostState;
  onPositionChange: (platform: Platform, element: keyof LayoutPositions, axis: 'x' | 'y', value: number) => void;
  onSelectElement: (element: keyof LayoutPositions) => void;
}

const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};

const formatTime = (timeStr: string) => {
    if (!timeStr) return '';
    return timeStr;
}

// Convert Text Style Object to CSS Properties
const getCssForText = (style: TextStyle) => {
    // Generate Outline using text-shadow stack (better html2canvas support than text-stroke)
    let textShadow = 'none';
    if (style.shadowWidth > 0) {
      const color = style.shadowColor;
      const w = style.shadowWidth * 0.5; // Scale factor
      textShadow = `
        ${w}px ${w}px 0 ${color},
        -${w}px ${w}px 0 ${color},
        ${w}px -${w}px 0 ${color},
        -${w}px -${w}px 0 ${color},
        ${w}px 0px 0 ${color},
        -${w}px 0px 0 ${color},
        0px ${w}px 0 ${color},
        0px -${w}px 0 ${color}
      `;
    }

    return {
      fontFamily: style.fontFamily,
      fontSize: `${style.fontSize}cqw`, // Container Query Width Unit
      color: style.color,
      fontWeight: style.isBold ? 800 : 400,
      fontStyle: style.isItalic ? 'italic' : 'normal',
      textTransform: style.isUppercase ? 'uppercase' : 'none',
      textAlign: style.textAlign,
      textShadow: textShadow,
      lineHeight: 1.2,
      pointerEvents: 'none', // Important: let clicks pass through to the draggable container
      userSelect: 'none'
    } as React.CSSProperties;
};

interface DraggableElementProps {
    id: keyof LayoutPositions;
    children: React.ReactNode;
    containerRef: React.RefObject<HTMLDivElement>;
    post: PostState;
    onPositionChange: (platform: Platform, element: keyof LayoutPositions, axis: 'x' | 'y', value: number) => void;
    onSelectElement: (element: keyof LayoutPositions) => void;
    isExporting: boolean;
}

const DraggableElement: React.FC<DraggableElementProps> = ({ 
    id, 
    children, 
    containerRef,
    post,
    onPositionChange,
    onSelectElement,
    isExporting
}) => {
    const pos = post.elementPositions[post.platform][id];
    const [isDragging, setIsDragging] = useState(false);
    
    const handleMouseDown = (e: React.MouseEvent) => {
        if (isExporting) return; // Disable drag during export
        
        // Select Element immediately on interaction
        onSelectElement(id);
        
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);

        const container = containerRef.current;
        if (!container) return;
        const containerRect = container.getBoundingClientRect();

        const moveHandler = (moveEvent: MouseEvent) => {
            const newXPct = ((moveEvent.clientX - containerRect.left) / containerRect.width) * 100;
            const newYPct = ((moveEvent.clientY - containerRect.top) / containerRect.height) * 100;

            // Clamp values
            const clampedX = Math.max(0, Math.min(100, newXPct));
            const clampedY = Math.max(0, Math.min(100, newYPct));

            if (!pos.lockedX) {
                onPositionChange(post.platform, id, 'x', clampedX);
            }
            if (!pos.lockedY) {
                onPositionChange(post.platform, id, 'y', clampedY);
            }
        };

        const upHandler = () => {
            setIsDragging(false);
            window.removeEventListener('mousemove', moveHandler);
            window.removeEventListener('mouseup', upHandler);
        };

        window.addEventListener('mousemove', moveHandler);
        window.addEventListener('mouseup', upHandler);
    };

    return (
        <div
            onMouseDown={handleMouseDown}
            style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: 'translate(-50%, -50%)',
                position: 'absolute',
                width: 'max-content',
                maxWidth: '90%',
                cursor: isExporting ? 'default' : (isDragging ? 'grabbing' : 'grab'),
                touchAction: 'none'
            }}
            className={`group transition-none ${!isExporting ? 'hover:z-50' : ''}`}
        >
            {/* Visual Helper: Dashed border on hover */}
            {!isExporting && (
                <div className={`absolute -inset-2 border-2 border-dashed border-white/50 rounded-lg opacity-0 group-hover:opacity-100 ${isDragging ? 'opacity-100 border-indigo-400' : ''} transition-opacity pointer-events-none`}>
                   <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-black/75 text-white text-[9px] px-1.5 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap">
                      Sposta & Modifica
                   </div>
                </div>
            )}
            {children}
        </div>
    );
};

interface OverlayElementWrapperProps {
    id: keyof LayoutPositions;
    children: React.ReactNode;
    post: PostState;
    containerRef: React.RefObject<HTMLDivElement>;
    onPositionChange: (platform: Platform, element: keyof LayoutPositions, axis: 'x' | 'y', value: number) => void;
    onSelectElement: (element: keyof LayoutPositions) => void;
    isExporting: boolean;
    isInteractive: boolean;
}

const OverlayElementWrapper: React.FC<OverlayElementWrapperProps> = ({
    id,
    children,
    post,
    containerRef,
    onPositionChange,
    onSelectElement,
    isExporting,
    isInteractive
}) => {
    if (isInteractive) {
        return (
            <DraggableElement 
                id={id} 
                containerRef={containerRef}
                post={post}
                onPositionChange={onPositionChange}
                onSelectElement={onSelectElement}
                isExporting={isExporting}
            >
                {children}
            </DraggableElement>
        );
    }

    // Fallback for static rendering (export mode)
    const pos = post.elementPositions[post.platform][id];
    return (
        <div style={{
            left: `${pos.x}%`,
            top: `${pos.y}%`,
            transform: 'translate(-50%, -50%)',
            position: 'absolute',
            width: 'max-content',
            maxWidth: '90%'
        }}>
            {children}
        </div>
    );
};

interface ImageWithOverlayProps {
    post: PostState;
    onPositionChange: (platform: Platform, element: keyof LayoutPositions, axis: 'x' | 'y', value: number) => void;
    onSelectElement: (element: keyof LayoutPositions) => void;
    isExporting: boolean;
    className?: string; 
    aspectClass?: string;
    style?: React.CSSProperties;
    isInteractive?: boolean;
}

const ImageWithOverlay: React.FC<ImageWithOverlayProps> = ({ 
    post,
    onPositionChange,
    onSelectElement,
    isExporting,
    className, 
    aspectClass, 
    style,
    isInteractive = false 
}) => {
    const containerRef = useRef<HTMLDivElement>(null);

    const showTitle = post.title && post.visibleElements.title;
    const showSubtitle = post.subtitle && post.visibleElements.subtitle;
    const showCaption = post.caption && post.visibleElements.caption;
    const showDate = post.date && post.visibleElements.date;
    const showTime = post.time && post.visibleElements.time;
    const showLocation = post.location && post.visibleElements.location;

    if (!post.image) {
      return (
        <div className={`w-full h-full flex items-center justify-center text-gray-400 bg-gray-50 ${className} ${aspectClass || 'aspect-square'}`}>
           <div className="text-center">
             <p className="text-sm font-medium">Nessuna Immagine</p>
             <p className="text-xs opacity-70">Carica una foto per iniziare</p>
           </div>
        </div>
      );
    }

    let gradientClass = `linear-gradient(to top, rgba(0,0,0,${post.overlayOpacity/100 + 0.1}) 0%, rgba(0,0,0,0) 80%)`;
    if (post.overlayPosition === 'center') {
        gradientClass = `radial-gradient(circle, rgba(0,0,0,${post.overlayOpacity/100}) 0%, rgba(0,0,0,0) 100%)`;
    } else if (post.overlayPosition === 'top') {
        gradientClass = `linear-gradient(to bottom, rgba(0,0,0,${post.overlayOpacity/100 + 0.1}) 0%, rgba(0,0,0,0) 80%)`;
    }

    const bgStyle = post.overlayColor === '#ffffff' 
        ? { background: gradientClass }
        : { backgroundColor: `rgba(255,255,255, ${post.overlayOpacity / 100})` };
    
    const containerStyle: React.CSSProperties = {
        backgroundImage: `url(${post.image})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        width: '100%',
        // Height is determined by aspect-ratio class or explicit style prop
        containerType: 'inline-size',
        ...style
    };

    const pillStyleBase = { 
        backgroundColor: 'rgba(255,255,255,0.2)',
        backdropFilter: 'blur(4px)',
        padding: '0.2em 0.5em',
        borderRadius: '0.2em'
    };

    return (
      <div 
        ref={containerRef}
        className={`relative w-full overflow-hidden ${aspectClass || ''} ${className || ''}`}
        style={containerStyle}
      >
        {post.maskImage && (
            <div 
              style={{
                backgroundImage: `url(${post.maskImage})`,
                backgroundSize: '100% 100%',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
              }}
              className="absolute inset-0 z-10 pointer-events-none" 
            />
        )}

        {post.showOverlay && (
             <div 
                className="absolute inset-0 z-15 pointer-events-none transition-all duration-300" 
                style={bgStyle}
             />
        )}

        {/* DRAGGABLE CONTENT LAYERS */}
        {post.showOverlay && (
            <div className="absolute inset-0 z-20">
                {showTitle && (
                    <OverlayElementWrapper 
                        id="title"
                        post={post}
                        containerRef={containerRef}
                        onPositionChange={onPositionChange}
                        onSelectElement={onSelectElement}
                        isExporting={isExporting}
                        isInteractive={isInteractive}
                    >
                        <h2 style={getCssForText(post.textStyles.title)}>
                            {post.title}
                        </h2>
                    </OverlayElementWrapper>
                )}
                {showSubtitle && (
                    <OverlayElementWrapper 
                        id="subtitle"
                        post={post}
                        containerRef={containerRef}
                        onPositionChange={onPositionChange}
                        onSelectElement={onSelectElement}
                        isExporting={isExporting}
                        isInteractive={isInteractive}
                    >
                        <h3 style={getCssForText(post.textStyles.subtitle)}>
                            {post.subtitle}
                        </h3>
                    </OverlayElementWrapper>
                )}
                {showCaption && (
                    <OverlayElementWrapper 
                        id="caption"
                        post={post}
                        containerRef={containerRef}
                        onPositionChange={onPositionChange}
                        onSelectElement={onSelectElement}
                        isExporting={isExporting}
                        isInteractive={isInteractive}
                    >
                        <p style={getCssForText(post.textStyles.caption)}>
                            {post.caption}
                        </p>
                    </OverlayElementWrapper>
                )}
                {showDate && (
                    <OverlayElementWrapper 
                        id="date"
                        post={post}
                        containerRef={containerRef}
                        onPositionChange={onPositionChange}
                        onSelectElement={onSelectElement}
                        isExporting={isExporting}
                        isInteractive={isInteractive}
                    >
                        <span style={{...getCssForText(post.textStyles.date), ...pillStyleBase}} className="flex items-center gap-[0.4em]">
                            <Calendar style={{ width: '1em', height: '1em' }} />
                            {formatDate(post.date)}
                        </span>
                    </OverlayElementWrapper>
                )}
                {showTime && (
                    <OverlayElementWrapper 
                        id="time"
                        post={post}
                        containerRef={containerRef}
                        onPositionChange={onPositionChange}
                        onSelectElement={onSelectElement}
                        isExporting={isExporting}
                        isInteractive={isInteractive}
                    >
                        <span style={{...getCssForText(post.textStyles.time), ...pillStyleBase}} className="flex items-center gap-[0.4em]">
                            <Clock style={{ width: '1em', height: '1em' }} />
                            {formatTime(post.time)}
                        </span>
                    </OverlayElementWrapper>
                )}
                {showLocation && (
                    <OverlayElementWrapper 
                        id="location"
                        post={post}
                        containerRef={containerRef}
                        onPositionChange={onPositionChange}
                        onSelectElement={onSelectElement}
                        isExporting={isExporting}
                        isInteractive={isInteractive}
                    >
                        <div style={getCssForText(post.textStyles.location)} className="flex items-center justify-center gap-[0.3em]">
                            <MapPin style={{ width: '1em', height: '1em' }} />
                            <span>{post.location}</span>
                        </div>
                    </OverlayElementWrapper>
                )}
            </div>
        )}
      </div>
    );
};

const Preview: React.FC<PreviewProps> = ({ post, onPositionChange, onSelectElement }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [lastAction, setLastAction] = useState<string | null>(null);

  const getExportDimensions = () => {
    switch (post.platform) {
      case Platform.Stories:
        return { width: 1080, height: 1920 }; 
      case Platform.YouTube:
        return { width: 1920, height: 1080 }; 
      case Platform.Facebook:
        return { width: 1200, height: 900 }; 
      case Platform.InstagramPortrait:
        return { width: 1080, height: 1350 };
      case Platform.Instagram:
      default:
        return { width: 1080, height: 1080 }; 
    }
  };

  const handleExport = async (action: 'download' | 'share' | 'open_link', url?: string) => {
     if (!post.image) return;
     
     const node = document.getElementById('high-res-export-node');
     if (!node) {
        alert("Impossibile generare l'immagine ad alta risoluzione.");
        return;
     }

     setIsExporting(true);
     setLastAction(null);

     try {
       const canvas = await html2canvas(node, {
         scale: 1, 
         useCORS: true,
         backgroundColor: null,
         logging: false,
         scrollX: 0,
         scrollY: 0,
         onclone: (clonedDoc) => {
             const clonedNode = clonedDoc.getElementById('high-res-export-node');
             if (clonedNode) {
                 clonedNode.style.display = 'block';
                 clonedNode.style.visibility = 'visible';
             }
         }
       });

       const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png', 1.0));
       if (!blob) throw new Error("Creazione file fallita");

       const platformName = post.platform.replace(/\s+/g, '');
       const dateStr = new Date().toISOString().split('T')[0];
       const dims = getExportDimensions();
       const fileName = `${platformName}_HD_${dims.width}x${dims.height}_${dateStr}.png`;

       if (action === 'download' || action === 'open_link') {
         const link = document.createElement('a');
         link.href = URL.createObjectURL(blob);
         link.download = fileName;
         document.body.appendChild(link);
         link.click();
         document.body.removeChild(link);
         
         if (action === 'open_link' && url) {
             window.open(url, '_blank');
         }
         setLastAction("Scaricato in HD");
       } else if (action === 'share') {
         const file = new File([blob], fileName, { type: 'image/png' });
         if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
                files: [file],
                title: post.title,
                text: post.caption
            });
            setLastAction("Condiviso");
         } else {
            alert("Condivisione non supportata su questo dispositivo.");
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = fileName;
            link.click();
         }
       }

     } catch (err) {
       console.error(err);
       alert("Errore durante l'esportazione HD: " + (err as Error).message);
     } finally {
       setIsExporting(false);
       setTimeout(() => setLastAction(null), 3000);
     }
  };

  const renderInstagramHeader = () => (
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 to-purple-600 p-[2px]">
            <div className="w-full h-full rounded-full bg-white p-[2px]">
               <img 
                 src={post.authorAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.authorHandle}`} 
                 alt="avatar" 
                 className="w-full h-full rounded-full object-cover" 
               />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-gray-900 leading-tight">{post.authorHandle}</span>
            {post.location && !post.showOverlay && <span className="text-xs text-gray-500 leading-tight">{post.location}</span>}
          </div>
        </div>
        <MoreHorizontal className="w-5 h-5 text-gray-600" />
      </div>
  );

  const renderInstagramFooter = () => (
      <div className="p-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <Heart className="w-6 h-6 text-gray-800 hover:text-gray-500 cursor-pointer" />
            <MessageCircle className="w-6 h-6 text-gray-800 hover:text-gray-500 cursor-pointer -rotate-90" />
            <Send className="w-6 h-6 text-gray-800 hover:text-gray-500 cursor-pointer" />
          </div>
          <Bookmark className="w-6 h-6 text-gray-800 hover:text-gray-500 cursor-pointer" />
        </div>
        
        <div className="space-y-1">
          <p className="text-sm font-semibold text-gray-900">{post.likes.toLocaleString()} Mi piace</p>
          <div className="text-sm text-gray-900">
            <span className="font-semibold mr-2">{post.authorHandle}</span>
            <span className="whitespace-pre-wrap">{post.caption}</span>
          </div>
          <p className="text-xs text-gray-500 uppercase mt-2">
            {formatDate(post.date) || '1 GIORNO FA'}
          </p>
        </div>
      </div>
  );

  const renderInstagram = () => (
    <div className="bg-white border border-gray-200 rounded-sm max-w-md w-full shadow-sm mx-auto">
      {renderInstagramHeader()}
      <ImageWithOverlay 
        aspectClass="aspect-square" 
        isInteractive={true} 
        post={post}
        onPositionChange={onPositionChange}
        onSelectElement={onSelectElement}
        isExporting={isExporting}
      />
      {renderInstagramFooter()}
    </div>
  );

  const renderInstagramPortrait = () => (
    <div className="bg-white border border-gray-200 rounded-sm max-w-md w-full shadow-sm mx-auto">
      {renderInstagramHeader()}
      <ImageWithOverlay 
        aspectClass="aspect-[4/5]" 
        isInteractive={true} 
        post={post}
        onPositionChange={onPositionChange}
        onSelectElement={onSelectElement}
        isExporting={isExporting}
      />
      {renderInstagramFooter()}
    </div>
  );

  const renderFacebook = () => (
    <div className="bg-white border border-gray-200 rounded-lg max-w-md w-full shadow-sm mx-auto">
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img 
            src={post.authorAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.authorHandle}`} 
            alt="avatar" 
            className="w-10 h-10 rounded-full bg-gray-200 object-cover" 
          />
          <div>
             <h3 className="text-sm font-semibold text-gray-900">{post.authorName}</h3>
             <div className="flex items-center text-xs text-gray-500 gap-1">
               <span>{formatDate(post.date)} alle ore {post.time}</span>
               <span>•</span>
               <Globe className="w-3 h-3" />
               {post.location && !post.showOverlay && <span>• a {post.location}</span>}
             </div>
          </div>
        </div>
        <MoreHorizontal className="w-5 h-5 text-gray-500" />
      </div>

      <div className="px-4 pb-3">
        {post.title && !post.showOverlay && <h4 className="font-bold mb-1">{post.title}</h4>}
        <p className="text-sm text-gray-800 whitespace-pre-wrap">{post.caption}</p>
      </div>

      <ImageWithOverlay 
        aspectClass="aspect-[4/3]" 
        isInteractive={true} 
        post={post}
        onPositionChange={onPositionChange}
        onSelectElement={onSelectElement}
        isExporting={isExporting}
      />

      <div className="px-4 py-2 flex items-center justify-between border-b border-gray-100">
         <div className="flex items-center gap-1">
            <div className="flex -space-x-1">
               <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center">
                 <ThumbsUp className="w-2.5 h-2.5 text-white fill-current" />
               </div>
               <div className="w-4 h-4 rounded-full bg-red-500 flex items-center justify-center">
                 <Heart className="w-2.5 h-2.5 text-white fill-current" />
               </div>
            </div>
            <span className="text-xs text-gray-500 hover:underline cursor-pointer">{post.likes}</span>
         </div>
         <div className="flex gap-3 text-xs text-gray-500">
            <span className="hover:underline cursor-pointer">{post.comments} commenti</span>
            <span className="hover:underline cursor-pointer">{post.shares} condivisioni</span>
         </div>
      </div>

      <div className="px-2 py-1 flex items-center justify-between">
        <button className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-gray-50 rounded-lg text-gray-600 font-medium text-sm transition-colors">
          <ThumbsUp className="w-5 h-5" /> Mi piace
        </button>
        <button className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-gray-50 rounded-lg text-gray-600 font-medium text-sm transition-colors">
          <MessageSquare className="w-5 h-5" /> Commenta
        </button>
        <button className="flex-1 flex items-center justify-center gap-2 py-2 hover:bg-gray-50 rounded-lg text-gray-600 font-medium text-sm transition-colors">
          <Share2 className="w-5 h-5" /> Condividi
        </button>
      </div>
    </div>
  );

  const renderYouTube = () => (
    <div className="w-full max-w-2xl mx-auto space-y-3">
       <div className="text-sm font-semibold text-gray-500 mb-1 flex items-center gap-2">
         <Youtube className="w-4 h-4 text-red-600" /> Anteprima Miniatura
       </div>
       <div className="rounded-xl overflow-hidden shadow-lg border border-gray-200 bg-black relative group">
          <ImageWithOverlay 
            aspectClass="aspect-video" 
            isInteractive={true} 
            post={post}
            onPositionChange={onPositionChange}
            onSelectElement={onSelectElement}
            isExporting={isExporting}
          />
          <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded font-medium">
             12:45
          </div>
       </div>
       <div className="flex gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-200 flex-shrink-0 overflow-hidden">
             <img 
               src={post.authorAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.authorHandle}`} 
               alt="avatar" 
               className="w-full h-full object-cover" 
             />
          </div>
          <div>
             <h3 className="font-semibold text-gray-900 leading-tight text-lg line-clamp-2">{post.title || 'Titolo del video'}</h3>
             <div className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                <span>{post.authorName}</span>
                <span className="w-1 h-1 rounded-full bg-gray-500"></span>
                <span>{post.likes > 1000 ? (post.likes/1000).toFixed(1) + 'k' : post.likes} visualizzazioni</span>
                <span className="w-1 h-1 rounded-full bg-gray-500"></span>
                <span>{formatDate(post.date)}</span>
             </div>
          </div>
       </div>
    </div>
  );

  const renderStory = () => (
    <div className="mx-auto h-[600px] aspect-[9/16] bg-black rounded-[32px] overflow-hidden shadow-2xl border-[6px] border-gray-800 relative">
       <div className="absolute top-4 left-0 right-0 z-30 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
             <img 
               src={post.authorAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.authorHandle}`} 
               alt="avatar" 
               className="w-8 h-8 rounded-full border border-white/50" 
             />
             <span className="text-white text-sm font-semibold shadow-black drop-shadow-md">{post.authorHandle}</span>
             <span className="text-white/70 text-xs font-medium">12h</span>
          </div>
          <MoreHorizontal className="text-white w-5 h-5 drop-shadow-md" />
       </div>

       <div className="w-full h-full relative">
          <ImageWithOverlay 
            aspectClass="aspect-[9/16]" 
            isInteractive={true} 
            post={post}
            onPositionChange={onPositionChange}
            onSelectElement={onSelectElement}
            isExporting={isExporting}
          />
       </div>

       <div className="absolute bottom-4 left-0 right-0 z-30 px-4 flex items-center gap-3">
          <div className="flex-1 h-11 border border-white/30 rounded-full flex items-center px-4">
             <span className="text-white/80 text-sm">Invia un messaggio...</span>
          </div>
          <Heart className="w-7 h-7 text-white stroke-2" />
          <Send className="w-7 h-7 text-white stroke-2" />
       </div>
       
       <div className="absolute top-2 left-2 right-2 flex gap-1 z-30">
          <div className="h-0.5 flex-1 bg-white/40 rounded-full overflow-hidden">
             <div className="h-full w-2/3 bg-white"></div>
          </div>
          <div className="h-0.5 flex-1 bg-white/40 rounded-full"></div>
       </div>
    </div>
  );

  const exportDims = getExportDimensions();

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 lg:p-10 bg-slate-50 relative overflow-hidden">
      
      {/* 
          GHOST CONTAINER PER EXPORT ALTA RISOLUZIONE
          isInteractive=false per evitare event listeners inutili durante l'export
      */}
      {post.image && (
        <div 
           id="high-res-export-node"
           style={{
             position: 'fixed',
             left: '-9999px',
             top: 0,
             width: `${exportDims.width}px`,
             height: `${exportDims.height}px`,
             zIndex: -100,
             visibility: 'hidden' 
           }}
        >
          <ImageWithOverlay 
            style={{ width: '100%', height: '100%' }} 
            isInteractive={false} 
            post={post}
            onPositionChange={onPositionChange}
            onSelectElement={onSelectElement}
            isExporting={isExporting}
          />
        </div>
      )}

      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
         <div className="absolute -top-[20%] -right-[10%] w-[600px] h-[600px] rounded-full bg-purple-200/30 blur-3xl"></div>
         <div className="absolute top-[40%] -left-[10%] w-[500px] h-[500px] rounded-full bg-indigo-200/30 blur-3xl"></div>
      </div>

      <div className="relative z-10 w-full transform transition-all duration-500 ease-in-out pb-20">
        {post.platform === Platform.Instagram && renderInstagram()}
        {post.platform === Platform.InstagramPortrait && renderInstagramPortrait()}
        {post.platform === Platform.Facebook && renderFacebook()}
        {post.platform === Platform.YouTube && renderYouTube()}
        {post.platform === Platform.Stories && renderStory()}
      </div>

      <div className="mt-8 text-center relative z-10">
         <p className="text-sm text-gray-400 font-medium">Anteprima {post.platform}</p>
         <p className="text-[10px] text-gray-400 mt-1">Trascina gli elementi per posizionarli</p>
      </div>

      {post.image && (
        <div className="absolute bottom-8 z-50 flex items-center gap-2 p-2 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-gray-200 animate-in slide-in-from-bottom-5 fade-in">
           {isExporting ? (
             <div className="flex items-center gap-3 px-4 py-2">
               <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
               <span className="text-sm font-semibold text-gray-700">Creazione HD...</span>
             </div>
           ) : lastAction ? (
             <div className="flex items-center gap-2 px-4 py-2 text-green-600">
                <Check className="w-5 h-5" />
                <span className="text-sm font-bold">{lastAction}!</span>
             </div>
           ) : (
             <>
               <button 
                  onClick={() => handleExport('download')}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gray-900 text-white rounded-xl font-medium hover:bg-black transition-all hover:scale-105"
                  title="Scarica immagine HD"
               >
                  <Download className="w-4 h-4" />
                  <span className="text-sm">Scarica HD</span>
               </button>
               
               <div className="h-6 w-[1px] bg-gray-300 mx-1"></div>

               <button 
                  onClick={() => handleExport('share')}
                  className="p-2.5 text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                  title="Condividi"
               >
                  <Share2 className="w-5 h-5" />
               </button>

               <button 
                  onClick={() => handleExport('open_link', 'https://www.instagram.com/')}
                  className="p-2.5 text-pink-600 hover:bg-pink-50 rounded-xl transition-colors"
                  title="Apri Instagram"
               >
                  <Instagram className="w-5 h-5" />
               </button>

               <button 
                  onClick={() => handleExport('open_link', 'https://www.facebook.com/')}
                  className="p-2.5 text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                  title="Apri Facebook"
               >
                  <Facebook className="w-5 h-5" />
               </button>
             </>
           )}
        </div>
      )}
    </div>
  );
};

export default Preview;