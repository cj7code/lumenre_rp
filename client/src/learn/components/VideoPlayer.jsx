import Icon from './Icon';

/**
 * Plays a course video:
 *   - uploaded file            -> a normal video player
 *   - YouTube / Vimeo / Drive  -> embedded player
 *   - any other https link     -> an "Open video" button
 */
export const embedUrl = (url = '') => {
  let m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/i);
  if (m) return { src: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`, provider: 'YouTube' };
  m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (m) return { src: `https://player.vimeo.com/video/${m[1]}`, provider: 'Vimeo' };
  m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/i);
  if (m) return { src: `https://drive.google.com/file/d/${m[1]}/preview`, provider: 'Google Drive' };
  return null;
};

export const providerOf = (v) => (v.kind === 'upload' ? 'Uploaded video' : embedUrl(v.url)?.provider || 'Link');

export default function VideoPlayer({ video, className = '' }) {
  if (video.kind === 'upload') {
    return <video controls preload="metadata" src={video.url} className={`aspect-video w-full rounded-2xl bg-black ${className}`} />;
  }
  const e = embedUrl(video.url);
  if (e) {
    return (
      <iframe
        title={video.title} src={e.src} loading="lazy" allowFullScreen
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        className={`aspect-video w-full rounded-2xl bg-black ${className}`}
      />
    );
  }
  return (
    <a href={video.url} target="_blank" rel="noopener noreferrer" className={`btn-primary ${className}`}>
      Open video <Icon name="external" size={15} />
    </a>
  );
}