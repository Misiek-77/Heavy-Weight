import { useEffect, useState, type CSSProperties } from 'react';

const prefersReducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The image as a CSS value. The URL is made absolute first: a relative url() inside a custom property is
 * resolved by Safari against the stylesheet that uses it (in assets/), not against the page, so the
 * animation stayed blank on iPhone while working in Chrome.
 */
const cssImage = (src: string) => ({ '--pose-image': `url("${new URL(src, document.baseURI).href}")` }) as CSSProperties;

interface PoseAnimationProps {
  /** Start and end pose side by side. */
  src: string;
  /** Four consecutive frames of the movement in one row, when the exercise has them. */
  framesSrc?: string;
  /** A looping video of the movement, played instead of the frame strip once it has loaded. */
  videoSrc?: string;
  /** Drawn on a see-through background: no paper behind it, and the two poses are 960 by 480. */
  cutout?: boolean;
  alt: string;
}

/**
 * Exercise illustration that can play the movement. With a frame strip it steps through the four frames
 * there and back; without one it cross-fades between the two halves of the two-pose image.
 */
/**
 * The video as a blob: URL once fetched whole. Safari asks for a video in byte ranges, which the offline cache
 * (and a page without a server) cannot answer, so the file is read like any other and played from memory.
 */
function useVideoBlob(url: string | undefined): string | undefined {
  const [blobUrl, setBlobUrl] = useState<string>();
  useEffect(() => {
    if (!url) return;
    let made: string | undefined;
    let cancelled = false;
    fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        if (cancelled) return;
        made = URL.createObjectURL(blob);
        setBlobUrl(made);
      })
      .catch(() => {
        // No video then: the frame strip keeps playing.
      });
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
      setBlobUrl(undefined);
    };
  }, [url]);
  return blobUrl;
}

export function PoseAnimation({ src, framesSrc, videoSrc, cutout = false, alt }: PoseAnimationProps) {
  const [moving, setMoving] = useState(() => !prefersReducedMotion());
  const video = useVideoBlob(moving ? videoSrc : undefined);
  // While the frame strip plays, fetch the two-pose picture too, so switching to it does not show an empty card.
  useEffect(() => {
    if (framesSrc) new Image().src = src;
  }, [src, framesSrc]);

  return (
    <figure className={cutout ? 'pose cutout' : 'pose'}>
      {!moving ? (
        <img className="guide-image" src={src} width={960} height={cutout ? 480 : 717} alt={alt} />
      ) : video ? (
        <div className="pose-stage pose-video-stage">
          <video className="pose-video" src={video} autoPlay muted loop playsInline aria-label={alt} />
        </div>
      ) : framesSrc ? (
        <div className="pose-stage" role="img" aria-label={alt}>
          <span className="pose-strip" style={cssImage(framesSrc)} />
        </div>
      ) : (
        <div className="pose-stage" role="img" aria-label={alt} style={cssImage(src)}>
          <span className="pose-frame pose-start" />
          <span className="pose-frame pose-end" />
        </div>
      )}
      <button type="button" className="btn btn-small btn-quiet" aria-pressed={moving} onClick={() => setMoving(!moving)}>
        {moving ? 'Pokaż obie pozycje' : 'Pokaż ruch'}
      </button>
    </figure>
  );
}
