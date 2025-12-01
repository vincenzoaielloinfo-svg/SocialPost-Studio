




import React, { useState } from 'react';
import { Platform, PostState, TextStyle, LayoutPositions } from './types';
import Editor from './components/Editor';
import Preview from './components/Preview';

const defaultTextStyle: TextStyle = {
  fontFamily: 'Inter',
  fontSize: 4,
  color: '#ffffff',
  isBold: false,
  isItalic: false,
  isUppercase: false,
  textAlign: 'center',
  shadowColor: '#000000',
  shadowWidth: 0
};

// Preset posizioni per Instagram (Quadrato 1:1)
const instagramPositions: LayoutPositions = {
  title: { x: 50, y: 75, lockedX: true },
  subtitle: { x: 50, y: 80, lockedX: true },
  caption: { x: 50, y: 88, lockedX: true },
  date: { x: 50, y: 95 },
  time: { x: 65, y: 95 }, 
  location: { x: 50, y: 65 }
};

// Preset posizioni per Instagram Portrait (4:5)
const instagramPortraitPositions: LayoutPositions = {
  title: { x: 50, y: 70, lockedX: true },
  subtitle: { x: 50, y: 76, lockedX: true },
  caption: { x: 50, y: 85, lockedX: true },
  date: { x: 50, y: 92 },
  time: { x: 65, y: 92 }, 
  location: { x: 50, y: 60 }
};

// Preset posizioni per Stories (Verticale 9:16) - Più in alto e centrato
const storiesPositions: LayoutPositions = {
  title: { x: 50, y: 40, lockedX: true },
  subtitle: { x: 50, y: 45, lockedX: true },
  caption: { x: 50, y: 55, lockedX: true },
  date: { x: 50, y: 15 },
  time: { x: 50, y: 18 }, 
  location: { x: 50, y: 85 }
};

// Preset posizioni per YouTube (16:9) - Spesso laterale
const youtubePositions: LayoutPositions = {
  title: { x: 25, y: 50 },
  subtitle: { x: 25, y: 65 },
  caption: { x: 25, y: 80 }, // Spesso non usata in YT ma presente
  date: { x: 90, y: 90 },
  time: { x: 90, y: 95 }, 
  location: { x: 10, y: 90 }
};

// Preset posizioni per Facebook (4:3)
const facebookPositions: LayoutPositions = {
  title: { x: 50, y: 70, lockedX: true },
  subtitle: { x: 50, y: 78, lockedX: true },
  caption: { x: 50, y: 85, lockedX: true },
  date: { x: 85, y: 90 },
  time: { x: 92, y: 90 }, 
  location: { x: 15, y: 90 }
};

const App: React.FC = () => {
  // State for Text Studio Coordination
  const [textStudioOpen, setTextStudioOpen] = useState(false);
  const [activeTextElement, setActiveTextElement] = useState<keyof LayoutPositions>('title');

  const [postData, setPostData] = useState<PostState>({
    platform: Platform.Instagram,
    image: null,
    title: 'Il mio nuovo progetto',
    subtitle: 'Un viaggio incredibile',
    caption: 'Ecco un\'anteprima di quello su cui sto lavorando! 🚀 #coding #design #webdev',
    date: new Date().toISOString().split('T')[0],
    time: '12:00',
    location: 'Milano, Italia',
    likes: 1240,
    comments: 45,
    shares: 12,
    authorName: 'Mario Rossi',
    authorHandle: 'mariorossi_dev',
    authorAvatar: null,
    showOverlay: false,
    overlayColor: '#ffffff', // Default to Hex White
    overlayPosition: 'bottom',
    overlayOpacity: 40,
    visibleElements: {
      title: true,
      subtitle: true,
      caption: true,
      date: true,
      time: true,
      location: true
    },
    // Matrice di posizioni per piattaforma
    elementPositions: {
      [Platform.Instagram]: instagramPositions,
      [Platform.InstagramPortrait]: instagramPortraitPositions,
      [Platform.Facebook]: facebookPositions,
      [Platform.YouTube]: youtubePositions,
      [Platform.Stories]: storiesPositions,
    },
    // Default Typography Styles
    textStyles: {
      title: { 
        ...defaultTextStyle, 
        fontSize: 7, 
        isBold: true, 
        fontFamily: 'Montserrat',
        isUppercase: true
      },
      subtitle: { 
        ...defaultTextStyle, 
        fontSize: 4.5, 
        fontFamily: 'Playfair Display',
        isItalic: true
      },
      caption: { 
        ...defaultTextStyle, 
        fontSize: 3.5,
        textAlign: 'center'
      },
      date: { 
        ...defaultTextStyle, 
        fontSize: 2.5, 
        isBold: true,
        isUppercase: true
      },
      time: { 
        ...defaultTextStyle, 
        fontSize: 2.5,
        isBold: true,
        isUppercase: true
      },
      location: { 
        ...defaultTextStyle, 
        fontSize: 3,
        isBold: true 
      }
    },
    maskImage: null,
    generatedImagesHistory: []
  });

  const handleUpdate = (updates: Partial<PostState>) => {
    setPostData(prev => ({ ...prev, ...updates }));
  };
  
  // Helper per aggiornare una posizione specifica
  const handlePositionUpdate = (
      platform: Platform, 
      element: keyof LayoutPositions, 
      axis: 'x' | 'y', 
      value: number
  ) => {
      setPostData(prev => ({
          ...prev,
          elementPositions: {
              ...prev.elementPositions,
              [platform]: {
                  ...prev.elementPositions[platform],
                  [element]: {
                      ...prev.elementPositions[platform][element],
                      [axis]: value
                  }
              }
          }
      }));
  };

  const handleLockToggle = (
    platform: Platform, 
    element: keyof LayoutPositions, 
    axis: 'lockedX' | 'lockedY'
  ) => {
    setPostData(prev => {
      const currentVal = prev.elementPositions[platform][element][axis];
      return {
        ...prev,
        elementPositions: {
            ...prev.elementPositions,
            [platform]: {
                ...prev.elementPositions[platform],
                [element]: {
                    ...prev.elementPositions[platform][element],
                    [axis]: !currentVal
                }
            }
        }
      };
    });
  };

  const handleSelectElement = (element: keyof LayoutPositions) => {
    setActiveTextElement(element);
    setTextStudioOpen(true);
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Sidebar - Tools */}
      <div className="w-full lg:w-[450px] flex-shrink-0 h-[50vh] lg:h-full border-b lg:border-b-0 lg:border-r border-gray-200 bg-white z-20">
        <Editor 
            post={postData} 
            onChange={handleUpdate} 
            onPositionChange={handlePositionUpdate}
            onLockToggle={handleLockToggle}
            textStudioOpen={textStudioOpen}
            setTextStudioOpen={setTextStudioOpen}
            activeTextElement={activeTextElement}
            setActiveTextElement={setActiveTextElement}
        />
      </div>

      {/* Right Area - Preview */}
      <div className="flex-1 h-[50vh] lg:h-full overflow-y-auto no-scrollbar relative bg-slate-100">
        <Preview 
            post={postData} 
            onPositionChange={handlePositionUpdate}
            onSelectElement={handleSelectElement}
        />
      </div>
    </div>
  );
};

export default App;