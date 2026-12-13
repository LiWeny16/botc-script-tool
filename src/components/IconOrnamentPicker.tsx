import { useRef, useState } from 'react';
import { Box, Button, ButtonBase, Typography } from '@mui/material';
import { AutoAwesomeOutlined, BlockOutlined, CheckCircle, FileUploadOutlined } from '@mui/icons-material';
import { alpha } from '@mui/material/styles';
import { useTranslation } from '../utils/i18n';
import { BUILTIN_ICON_ORNAMENTS, MAX_ICON_ORNAMENT_BYTES, normalizeIconOrnament, ODYSSEY_AUTHOR } from '../utils/iconOrnament';
import { IconOrnament } from './IconOrnament';

interface PickerProps {
  value?: string;
  uploads: Map<string, string>;
  accent: string;
  disabled: boolean;
  onSelect: (value?: string, uploaded?: boolean) => void;
  onLoading: (loading: boolean) => void;
}

async function readOrnament(file: File) {
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  if (!normalizeIconOrnament(url)) throw new Error('Invalid ornament');
  const image = new Image();
  image.src = url;
  await image.decode();
  // Keep small originals intact. Bound the size of large artwork embedded in script JSON.
  if (file.size <= 192 * 1024) return url;
  const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) return url;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const scaled = canvas.toDataURL('image/webp', 0.94);
  return scaled.length < url.length && normalizeIconOrnament(scaled) ? scaled : url;
}

export function IconOrnamentPicker({ value, uploads, accent, disabled, onSelect, onLoading }: PickerProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const upload = async (file?: File) => {
    if (!file || disabled || busy) return;
    if (file.size > MAX_ICON_ORNAMENT_BYTES) return setError(t('towerImage.fileTooLarge'));
    setBusy(true);
    onLoading(true);
    setError('');
    try {
      onSelect(await readOrnament(file), true);
    } catch {
      setError(t('towerImage.invalidFileType'));
    } finally {
      setBusy(false);
      onLoading(false);
    }
  };
  const options = ['auto', ...BUILTIN_ICON_ORNAMENTS, 'upload'] as const;
  const grid = {
    display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' }, gap: 1.5,
  };
  return (
    <Box role="group" aria-label={t('site.ornament.title')}
      onDragOver={event => { event.preventDefault(); event.stopPropagation(); setDragging(true); }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }}
      onDrop={event => {
        event.preventDefault();
        event.stopPropagation();
        setDragging(false);
        void upload(event.dataTransfer.files[0]);
      }}
      sx={{ outline: dragging ? `2px dashed ${accent}` : 'none', outlineOffset: 4, borderRadius: 2 }}>
      <Box sx={grid}>
        {options.map(key => {
          const choice = key === 'auto' ? undefined : key;
          const add = key === 'upload';
          const selected = !add && choice === value;
          const label = t(`site.ornament.${key}`);
          const Symbol = key === 'auto' ? AutoAwesomeOutlined : key === 'none' ? BlockOutlined : add ? FileUploadOutlined : null;
          return (
            <ButtonBase key={key} disabled={disabled || busy} aria-pressed={add ? undefined : selected}
              onClick={() => {
                setError('');
                if (add) input.current?.click();
                else onSelect(choice);
              }}
              sx={{
                flexDirection: 'column', justifyContent: 'flex-start', gap: 0.75, p: 1.25,
                border: `1px ${add ? 'dashed' : 'solid'} ${selected ? accent : '#ced6dd'}`,
                borderRadius: 2.5, bgcolor: '#fff', color: selected || add ? accent : '#344054',
                boxShadow: selected ? `0 0 0 1px ${accent}` : '0 2px 6px #10182806',
                transition: 'border-color 140ms, box-shadow 140ms',
                '&:hover': { borderColor: accent },
                '&:focus-visible': { outline: `2px solid ${accent}`, outlineOffset: 3 },
              }}>
              <Box sx={{
                width: '100%', height: { xs: 74, sm: 100 }, position: 'relative', borderRadius: 1.5,
                '& img': { maxWidth: '100%', maxHeight: '100%' },
                display: 'grid', placeItems: 'center', color: add ? accent : '#8896a3',
                background: Symbol ? alpha(accent, 0.045) : 'radial-gradient(ellipse, #fffdf8, #f6f0e4)',
              }}>
                {Symbol ? <Symbol sx={{ fontSize: 30 }} /> : (
                  <IconOrnament sample value={choice} width={84} height={84} />
                )}
              </Box>
              <Typography sx={{ fontSize: 13, lineHeight: 1.4, fontWeight: 700, overflowWrap: 'anywhere' }}>{label}</Typography>
              {selected && <CheckCircle sx={{ position: 'absolute', right: 7, top: 7, fontSize: 20, bgcolor: 'white', borderRadius: '50%' }} />}
            </ButtonBase>
          );
        })}
      </Box>
      <input hidden type="file" aria-label={t('site.ornament.upload')} accept="image/png,image/jpeg,image/webp"
        ref={input} disabled={disabled || busy} onChange={event => {
          void upload(event.target.files?.[0]);
          event.target.value = '';
        }} />
      <Typography sx={{ mt: 1.5, fontSize: 13, color: '#586678' }}>
        {busy ? t('common.loading') : t('site.ornament.hint')}
      </Typography>
      {error && <Typography variant="body2" role="alert" color="error">{error}</Typography>}
      {!value && <Typography sx={{ mt: 0.5, fontSize: 13, color: '#586678' }}>
        {t('site.ornament.autoHint').replace('{author}', ODYSSEY_AUTHOR)}
      </Typography>}
      {uploads.size > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography sx={{ mb: 1, fontSize: 13, fontWeight: 700 }}>{t('site.ornament.uploads')}</Typography>
          <Box sx={grid}>
            {[...uploads].map(([url, label], index) => (
              <Button key={index} disabled={disabled || busy} aria-pressed={value === url}
                onClick={() => { setError(''); onSelect(url); }}
                sx={{
                  gap: 1, textTransform: 'none', bgcolor: '#fff', color: accent, minWidth: 0,
                  border: `1px solid ${value === url ? accent : '#ced6dd'}`, borderRadius: 2,
                  boxShadow: value === url ? `0 0 0 1px ${accent}` : 'none',
                }}>
                <Box component="img" src={url} alt="" sx={{ width: 44, height: 44, objectFit: 'contain' }} />
                <Typography noWrap sx={{ fontSize: 13, fontWeight: 700 }}>{label}</Typography>
                {value === url && <CheckCircle sx={{ fontSize: 16 }} />}
              </Button>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}
