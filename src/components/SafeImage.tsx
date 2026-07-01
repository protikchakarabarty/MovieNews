import { useState, useEffect, type ImgHTMLAttributes } from 'react';
import './SafeImage.css';

interface Props extends ImgHTMLAttributes<HTMLImageElement> {
  type?: 'poster' | 'backdrop' | 'thumbnail' | 'avatar';
}

const FALLBACK_COLORS: Record<string, [string, string]> = {
  poster: ['#1a1a2e', '#e50914'],
  backdrop: ['#0a0a0a', '#16213e'],
  thumbnail: ['#16213e', '#1a1a2e'],
  avatar: ['#e50914', '#ff6b6b'],
};

function getFallbackSvg(type: string, size: string): string {
  const [c1, c2] = FALLBACK_COLORS[type] || ['#1a1a2e', '#e50914'];
  const [w, h] = size.split('x');
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:${c1}"/><stop offset="100%" style="stop-color:${c2}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><g transform="translate(${+w/2-24},${+h/2-24})"><polygon points="0,0 0,48 48,24" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.08)" stroke-width="1"/><circle cx="24" cy="24" r="8" fill="rgba(255,255,255,0.2)"/></g></svg>`)}`;
}

export default function SafeImage({ src, alt, type = 'poster', className = '', style, ...rest }: Props) {
  const [imgSrc, setImgSrc] = useState(src);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setImgSrc(src);
    setLoaded(false);
    setErrored(false);
  }, [src]);

  const fallback = getFallbackSvg(type, '300x450');

  const handleError = () => {
    if (!errored) {
      setErrored(true);
      setImgSrc(fallback);
    }
  };

  return (
    <div className={`safe-image safe-image-${type} ${className} ${loaded || errored ? 'loaded' : 'loading'}`} style={style}>
      {!loaded && !errored && (
        <div className="safe-image-skeleton">
          <div className="skeleton-pulse" />
        </div>
      )}
      <img
        src={imgSrc || fallback}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`safe-image-img ${loaded || errored ? 'loaded' : 'loading'}`}
        {...rest}
      />
    </div>
  );
}
