import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, Sparkles, Check } from 'lucide-react';

export default function AutoPhotoEditor() {
  const [image, setImage] = useState(null);
  const [isEdited, setIsEdited] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showDownloadPrompt, setShowDownloadPrompt] = useState(false);
  
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          imageRef.current = img;
          setImage(event.target.result);
          setIsEdited(false);
          setShowDownloadPrompt(false);
          setTimeout(() => drawOriginalImage(img), 0);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const drawOriginalImage = (img) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = 'none'; 
    ctx.drawImage(img, 0, 0);
  };

  useEffect(() => {
    if (image && imageRef.current) {
      drawOriginalImage(imageRef.current);
    }
  }, [image]);

  const autoEdit = () => {
    if (!imageRef.current) return;

    setIsEditing(true);

    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) {
        setIsEditing(false);
        return;
      }
      
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const img = imageRef.current;

      canvas.width = img.width;
      canvas.height = img.height;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.filter = 'brightness(108%) contrast(118%) saturate(115%)';
      ctx.drawImage(img, 0, 0);
      ctx.filter = 'none';

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
        
        const shadowLift = 8;
        if (luminance < 80) {
          data[i] = Math.min(255, r + shadowLift);
          data[i + 1] = Math.min(255, g + shadowLift);
          data[i + 2] = Math.min(255, b + shadowLift);
        }
        
        if (luminance > 60) {
          const warmFactor = (luminance - 60) / 195;
          data[i] = Math.min(255, r + warmFactor * 18);
          data[i + 1] = Math.min(255, g + warmFactor * 12);
          data[i + 2] = Math.max(0, b - warmFactor * 8);
        }
        
        if (luminance > 40 && luminance < 200) {
          const maxRGB = Math.max(r, g, b);
          const minRGB = Math.min(r, g, b);
          const saturation = maxRGB - minRGB;
          
          if (saturation < 100) {
            const boost = 1.15;
            const avg = (r + g + b) / 3;
            data[i] = Math.min(255, avg + (r - avg) * boost);
            data[i + 1] = Math.min(255, avg + (g - avg) * boost);
            data[i + 2] = Math.min(255, avg + (b - avg) * boost);
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const radius = Math.sqrt(centerX * centerX + centerY * centerY);
      
      const gradient = ctx.createRadialGradient(
        centerX, centerY, radius * 0.4, 
        centerX, centerY, radius * 1.1
      );
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0.15)');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const grainData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const grain = grainData.data;
      
      for (let i = 0; i < grain.length; i += 4) {
        const noise = (Math.random() - 0.5) * 8;
        grain[i] = Math.min(255, Math.max(0, grain[i] + noise));
        grain[i + 1] = Math.min(255, Math.max(0, grain[i + 1] + noise));
        grain[i + 2] = Math.min(255, Math.max(0, grain[i + 2] + noise));
      }
      
      ctx.putImageData(grainData, 0, 0);

      setIsEdited(true);
      setIsEditing(false);
      setShowDownloadPrompt(true);
    }, 100);
  };

  const downloadImage = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = 'enhanced-photo.png';
    link.href = canvasRef.current.toDataURL('image/png', 1.0);
    link.click();
    setShowDownloadPrompt(false);
  };

  const resetImage = () => {
    setIsEdited(false);
    setShowDownloadPrompt(false);
    if (imageRef.current) {
      drawOriginalImage(imageRef.current);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(to bottom right, #312e81, #581c87, #831843)',
      padding: '24px'
    }}>
      <div style={{ maxWidth: '80rem', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{
            fontSize: '3rem',
            fontWeight: 'bold',
            color: 'white',
            marginBottom: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px'
          }}>
            <Sparkles style={{ width: '48px', height: '48px', color: '#fde047' }} />
            Auto Photo Enhancer
          </h1>
          <p style={{ color: '#e9d5ff', fontSize: '1.125rem' }}>
            Upload your photo and get Instagram-quality edits instantly
          </p>
        </div>
        
        <div style={{
          background: 'rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(16px)',
          borderRadius: '24px',
          padding: '32px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid rgba(255, 255, 255, 0.2)'
        }}>
          {!image ? (
            <div 
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '4px dashed rgba(255, 255, 255, 0.3)',
                borderRadius: '16px',
                height: '384px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#fde047';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <Upload style={{ width: '80px', height: '80px', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '16px' }} />
              <p style={{ color: 'white', fontSize: '1.25rem', fontWeight: '600' }}>Click to upload your photo</p>
              <p style={{ color: '#e9d5ff', fontSize: '0.875rem', marginTop: '8px' }}>Supports JPG, PNG, WEBP</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                style={{ display: 'none' }}
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{
                position: 'relative',
                background: 'rgba(0, 0, 0, 0.2)',
                borderRadius: '16px',
                padding: '16px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <canvas
                    ref={canvasRef}
                    style={{
                      maxWidth: '100%',
                      height: 'auto',
                      maxHeight: '600px',
                      borderRadius: '8px',
                      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                    }}
                  />
                </div>
                {isEdited && (
                  <div style={{
                    position: 'absolute',
                    top: '32px',
                    right: '32px',
                    background: '#22c55e',
                    color: 'white',
                    padding: '8px 16px',
                    borderRadius: '9999px',
                    fontWeight: '600',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <Check style={{ width: '20px', height: '20px' }} />
                    Enhanced!
                  </div>
                )}
              </div>

              {showDownloadPrompt && (
                <div style={{
                  background: 'linear-gradient(to right, #22c55e, #10b981)',
                  borderRadius: '12px',
                  padding: '24px',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                  border: '2px solid #86efac'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '16px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        background: 'white',
                        borderRadius: '9999px',
                        padding: '8px'
                      }}>
                        <Check style={{ width: '24px', height: '24px', color: '#16a34a' }} />
                      </div>
                      <div>
                        <h3 style={{ color: 'white', fontWeight: 'bold', fontSize: '1.125rem' }}>Your photo is ready!</h3>
                        <p style={{ color: '#dcfce7', fontSize: '0.875rem' }}>Click below to download your enhanced image</p>
                      </div>
                    </div>
                    <button
                      onClick={downloadImage}
                      style={{
                        padding: '12px 24px',
                        background: 'white',
                        color: '#16a34a',
                        fontWeight: 'bold',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.3s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f0fdf4'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                    >
                      <Download style={{ width: '20px', height: '20px' }} />
                      Download Now
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'center' }}>
                {!isEdited ? (
                  <button
                    onClick={autoEdit}
                    disabled={isEditing}
                    style={{
                      padding: '16px 32px',
                      background: 'linear-gradient(to right, #fbbf24, #f97316)',
                      color: 'white',
                      fontWeight: 'bold',
                      fontSize: '1.125rem',
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      border: 'none',
                      cursor: isEditing ? 'not-allowed' : 'pointer',
                      opacity: isEditing ? 0.5 : 1,
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                      transition: 'all 0.3s'
                    }}
                    onMouseEnter={(e) => {
                      if (!isEditing) {
                        e.currentTarget.style.transform = 'scale(1.05)';
                        e.currentTarget.style.background = 'linear-gradient(to right, #f59e0b, #ea580c)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.background = 'linear-gradient(to right, #fbbf24, #f97316)';
                    }}
                  >
                    <Sparkles style={{ width: '24px', height: '24px' }} />
                    {isEditing ? 'Enhancing...' : 'Edit Photo'}
                  </button>
                ) : (
                  <>
                    <button
                      onClick={downloadImage}
                      style={{
                        padding: '16px 32px',
                        background: 'linear-gradient(to right, #22c55e, #10b981)',
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '1.125rem',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.3s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.05)';
                        e.currentTarget.style.background = 'linear-gradient(to right, #16a34a, #059669)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.background = 'linear-gradient(to right, #22c55e, #10b981)';
                      }}
                    >
                      <Download style={{ width: '24px', height: '24px' }} />
                      Download
                    </button>
                    <button
                      onClick={resetImage}
                      style={{
                        padding: '16px 32px',
                        background: 'rgba(255, 255, 255, 0.2)',
                        color: 'white',
                        fontWeight: 'bold',
                        fontSize: '1.125rem',
                        borderRadius: '12px',
                        border: '1px solid rgba(255, 255, 255, 0.3)',
                        cursor: 'pointer',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.3s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.05)';
                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                      }}
                    >
                      View Original
                    </button>
                  </>
                )}
                
                <button
                  onClick={() => {
                    fileInputRef.current?.click();
                    setIsEdited(false);
                    setShowDownloadPrompt(false);
                  }}
                  style={{
                    padding: '16px 32px',
                    background: 'rgba(255, 255, 255, 0.2)',
                    color: 'white',
                    fontWeight: 'bold',
                    fontSize: '1.125rem',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    cursor: 'pointer',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                  }}
                >
                  <Upload style={{ width: '24px', height: '24px' }} />
                  New Photo
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                style={{ display: 'none' }}
              />

              <div style={{
                background: 'rgba(255, 255, 255, 0.1)',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid rgba(255, 255, 255, 0.2)'
              }}>
                <h3 style={{
                  color: 'white',
                  fontWeight: '600',
                  marginBottom: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <Sparkles style={{ width: '20px', height: '20px', color: '#fde047' }} />
                  Instagram-Style Professional Edits
                </h3>
                <ul style={{ color: '#e9d5ff', fontSize: '0.875rem', listStyle: 'none', padding: 0 }}>
                  <li style={{ marginBottom: '4px' }}>• Lifted shadows for that faded film look</li>
                  <li style={{ marginBottom: '4px' }}>• Warm color grading in highlights</li>
                  <li style={{ marginBottom: '4px' }}>• Enhanced midtone vibrance and saturation</li>
                  <li style={{ marginBottom: '4px' }}>• Controlled contrast for depth</li>
                  <li style={{ marginBottom: '4px' }}>• Subtle vignette and film grain texture</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}