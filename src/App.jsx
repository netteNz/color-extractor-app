import { useEffect, useRef, useState } from 'react';
import { extractColors } from "extract-colors";
import './App.css';

// Fallback colors in case extraction completely fails
const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg, #ff9966, #ff5e62)',
  'linear-gradient(135deg, #7F7FD5, #86A8E7)',
  'linear-gradient(135deg, #654ea3, #eaafc8)'
];

const MockPlayer = ({ imageSrc, showSwatches = false, dynamicText = false }) => {
  const imgRef = useRef(null);
  const [gradient, setGradient] = useState('');
  const [textColor, setTextColor] = useState('#fff');
  const [swatches, setSwatches] = useState([]);
  const [extractionAttempts, setExtractionAttempts] = useState(0);

  const getContrastColor = (hexColor) => {
    // Convert hex to RGB
    const r = parseInt(hexColor.substr(1, 2), 16);
    const g = parseInt(hexColor.substr(3, 2), 16);
    const b = parseInt(hexColor.substr(5, 2), 16);
    
    // Calculate YIQ
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq >= 128 ? '#000' : '#fff';
  };

  const processColors = async () => {
    const img = imgRef.current;
    if (!img || !img.complete || img.naturalHeight === 0) {
      console.log("Image not ready for color extraction");
      return;
    }

    // If we've already tried multiple times, use a fallback gradient
    if (extractionAttempts >= 2) {
      const fallbackIndex = Math.floor(Math.random() * FALLBACK_GRADIENTS.length);
      setGradient(FALLBACK_GRADIENTS[fallbackIndex]);
      return;
    }

    setExtractionAttempts(prev => prev + 1);

    try {
      // Extract colors directly from the image element
      const colors = await extractColors(img, {
        pixels: 10000,
        distance: 0.12,
        colorCount: 8,
        saturationImportance: 0.5,
        lightnessImportance: 0.5,
        hueImportance: 0.5
      });
      
      if (colors && colors.length > 0) {
        // Sort colors by area coverage
        colors.sort((a, b) => b.area - a.area);
        
        // Use the two most prominent colors for gradient
        const color1 = colors[0]?.hex || '#333';
        const color2 = (colors[1] || colors[0])?.hex || '#222';
        
        setGradient(`linear-gradient(135deg, ${color1}, ${color2})`);
        
        // Use all extracted colors for swatches
        const extractedSwatches = colors.map(color => color.hex);
        setSwatches(extractedSwatches);
        
        if (dynamicText) {
          setTextColor(getContrastColor(color1));
        }
        return;
      }
    } catch (extractError) {
      console.error("Extract colors error:", extractError);
      // Continue to fallback
    }
    
    // Canvas fallback if direct extraction fails
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      
      // Draw the image on the canvas
      ctx.drawImage(img, 0, 0);
      
      // Use simple corner sampling as fallback
      // Rest of fallback code...
    } catch (canvasError) {
      console.error("Canvas color extraction error:", canvasError);
    }
    
    // Final fallback - use predefined gradient
    const fallbackIndex = Math.floor(Math.random() * FALLBACK_GRADIENTS.length);
    setGradient(FALLBACK_GRADIENTS[fallbackIndex]);
  };

  const handleImageLoad = () => {
    processColors();
  };

  useEffect(() => {
    // Handle case where image is already cached
    if (imgRef.current?.complete && imgRef.current?.naturalHeight > 0) {
      processColors();
    }
  }, []);

  return (
    <div className="mock-player" style={{ background: gradient || '#222' }}>
      <div className="track-info" style={{ color: textColor }}>
        <div className="cover-info">
          <img 
            ref={imgRef} 
            src={imageSrc} 
            className="cover-img" 
            alt="Album Art" 
            onLoad={handleImageLoad}
            crossOrigin="anonymous"
          />
          <div>
            <h5 className="mb-0">Spring NeuroFunk Mix</h5>
            <small>netteNz • Bass • 4:41</small>
          </div>
        </div>
      </div>
      <div className="waveform" />
      {showSwatches && swatches.length > 0 && (
        <div className="color-boxes">
          {swatches.map((color, i) => (
            <div 
              key={i} 
              className="color-box" 
              style={{ background: color }} 
            />
          ))}
        </div>
      )}
    </div>
  );
};

function App() {
  return (
    <div className="page">
      <MockPlayer imageSrc="/image3.png" />
      <MockPlayer imageSrc="/image4.png" showSwatches />
      <MockPlayer imageSrc="/image1.jpg" dynamicText showSwatches />
    </div>
  );
}

export default App;
