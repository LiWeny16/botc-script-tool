import { Box } from '@mui/material';
import { BUILTIN_ICON_ORNAMENTS, ODYSSEY_AUTHOR } from '../utils/iconOrnament';

interface OrnamentProps {
  value?: string;
  author?: string;
  width: number;
  height: number;
  sample?: boolean;
}

/** A presentation layer behind the icon. Never changes the character image or row height. */
export function IconOrnament({ value, author, width, height, sample }: OrnamentProps) {
  const id = value ?? (author === ODYSSEY_AUTHOR ? 'odyssey' : 'none');
  if (id === 'none') return null;
  const uploaded = /^data:image\/(png|jpeg|webp);base64,/.test(id);
  if (!uploaded && !BUILTIN_ICON_ORNAMENTS.some(key => key === id)) return null;
  const odyssey = id === 'odyssey';
  const src = uploaded ? id : odyssey ? '/imgs/ornaments/奥德赛花纹.png' : `/imgs/ornaments/${id}.webp`;
  // The original Odyssey file includes a transparent outer margin.
  const size = odyssey ? Math.max(width, height) * 1.1 : Math.min(width, height);
  return (
    <Box component="img" src={src} alt="" aria-hidden="true" draggable={false}
      data-icon-ornament={uploaded ? 'upload' : id}
      sx={{
        position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
        zIndex: 0, width: size, height: size, objectFit: 'contain', pointerEvents: 'none',
        userSelect: 'none', opacity: odyssey || uploaded || sample ? 1 : 0.72,
      }} />
  );
}
