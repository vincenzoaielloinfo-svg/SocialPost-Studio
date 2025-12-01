

export enum Platform {
  Instagram = 'Instagram',
  InstagramPortrait = 'Instagram Portrait', // 4:5
  Facebook = 'Facebook',
  YouTube = 'YouTube', // Copertina
  Stories = 'Stories'  // Verticale 9:16
}

export interface ElementPosition {
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  lockedX?: boolean;
  lockedY?: boolean;
}

export interface TextStyle {
  fontFamily: string;
  fontSize: number; // multiplier for cqw (Container Query Width)
  color: string;
  isBold: boolean;
  isItalic: boolean;
  isUppercase: boolean;
  textAlign: 'left' | 'center' | 'right';
  shadowColor: string; // Used for text outline/border effect
  shadowWidth: number; // 0 to 10 approx
}

// Tipo di supporto per le posizioni di un singolo layout
export interface LayoutPositions {
    title: ElementPosition;
    subtitle: ElementPosition;
    caption: ElementPosition;
    date: ElementPosition;
    time: ElementPosition;
    location: ElementPosition;
}

export interface PostState {
  platform: Platform;
  image: string | null;
  
  // Content Strings
  title: string;
  subtitle: string;
  caption: string;
  date: string;
  time: string;
  location: string;
  
  likes: number;
  comments: number;
  shares: number;
  authorName: string;
  authorHandle: string;
  authorAvatar: string | null;
  
  // Overlay settings
  showOverlay: boolean;
  overlayColor: string; // Global overlay Tint
  overlayPosition: 'center' | 'bottom' | 'top'; 
  overlayOpacity: number; 
  
  // Element Visibility
  visibleElements: {
    title: boolean;
    subtitle: boolean;
    caption: boolean;
    date: boolean;
    time: boolean;
    location: boolean;
  };
  
  // Positioning - ORA SPECIFICO PER PIATTAFORMA
  elementPositions: Record<Platform, LayoutPositions>;

  // Typography Styles
  textStyles: {
    title: TextStyle;
    subtitle: TextStyle;
    caption: TextStyle;
    date: TextStyle;
    time: TextStyle;
    location: TextStyle;
  };
  
  // Mask/Frame settings
  maskImage: string | null;
  
  // History
  generatedImagesHistory: string[];
}

export interface AIResponse {
  text: string;
}