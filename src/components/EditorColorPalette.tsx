import { useState } from 'react';
import { Box, Button, IconButton, Popover, TextField, Typography } from '@mui/material';
import { Check, KeyboardArrowDown, RestartAlt } from '@mui/icons-material';
import { THEME_COLORS, readableInk } from '../theme/colors';
import { useTranslation } from '../utils/i18n';

const swatches = [
  ['site.editor.evil', THEME_COLORS.evil.slice(0, 7)],
  ['site.editor.good', THEME_COLORS.good],
  ['site.editor.purple', THEME_COLORS.purple.slice(0, 7)],
  ['site.editor.fabled', THEME_COLORS.fabled],
  ['site.editor.loric', THEME_COLORS.loric],
  ['site.editor.gray', '#999999'],
  ['site.editor.black', '#000000'],
] as const;

const paperColors = [
  '#F7DEDB', '#F8E4CE', '#F8EFC9', '#DDEBD7', '#D7ECEA', '#DCEBF7', '#E9E2F5',
  '#EAB7B7', '#EFC79D', '#EAD38A', '#B6D5AB', '#A7D4D2', '#AFCFEA', '#CDBDE6',
  '#FFFFFF', '#F7F2E9', '#EDE4D5', '#D8C8B3', '#DEDAD4', '#CBD4DC', '#364152',
];

interface PaletteProps {
  accent: string;
  background?: boolean;
  value?: string;
  onSelect: (color: string | null) => void;
}

/** Shared controls for rich text and paper backgrounds. */
export function EditorColorPalette({ accent, background, value, onSelect }: PaletteProps) {
  const { t } = useTranslation();
  const [hex, setHex] = useState(value ?? (background ? '#EDE4D5' : THEME_COLORS.good));
  const valid = /^#?[0-9a-f]{6}$/i.test(hex);
  const custom = valid ? '#' + hex.replace(/^#/, '') : undefined;
  const title = t(background ? 'site.editor.backgroundColor' : 'site.editor.textColor');
  const swatch = (color: string, name: string) => {
    const selected = value?.toLowerCase() === color.toLowerCase();
    return (
      <Box key={color} component="button" type="button" aria-label={name} title={name}
        aria-pressed={selected} onClick={() => onSelect(color)}
        sx={{
          display: 'grid', placeItems: 'center', aspectRatio: '1', p: 0,
          cursor: 'pointer', backgroundColor: color, borderRadius: '5px',
          border: '1px solid rgba(25,38,54,.14)', outlineOffset: '2px',
          outline: selected ? `2px solid ${accent}` : 'none',
          '&:hover, &:focus-visible': { outline: `2px solid ${accent}` },
        }}>
        {selected && <Check sx={{ color: readableInk(color), fontSize: 17 }} />}
      </Box>
    );
  };
  return (
    <Box role="group" aria-label={title} sx={{ width: 280, maxWidth: 'calc(100vw - 32px)', p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.25 }}>
        <Typography variant="body2" fontWeight={700}>{title}</Typography>
        <Button size="small" startIcon={<RestartAlt />} onClick={() => onSelect(null)}
          sx={{ textTransform: 'none', color: accent, minWidth: 0 }}>
          {t('site.editor.default')}
        </Button>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 1, mb: 1.75 }}>
        {background && paperColors.map(color => swatch(color, color))}
        {swatches.map(([key, color]) => swatch(color, t(key)))}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Box component="input" type="color" aria-label={t('site.editor.customColor')}
          title={t('site.editor.customColor')} value={custom ?? '#000000'} onChange={e => setHex(e.target.value)}
          sx={{ p: 0, width: 34, height: 34, border: 0, background: 'transparent', cursor: 'pointer',
            '&::-webkit-color-swatch-wrapper': { p: 0 }, '&::-webkit-color-swatch': { borderRadius: '5px', border: '1px solid #10182833' } }} />
        <TextField size="small" value={hex} error={!valid} placeholder="#RRGGBB"
          onChange={e => setHex(e.target.value.trim())}
          onKeyDown={e => { if (e.key === 'Enter' && custom) { e.preventDefault(); onSelect(custom); } }}
          slotProps={{ htmlInput: { 'aria-label': 'HEX', spellCheck: false } }}
          sx={{ flex: '1 0 90px', '& input': { fontFamily: 'monospace', fontSize: 14, p: '8px' } }} />
        <Button variant="contained" size="small" disableElevation disabled={!custom}
          onClick={() => custom && onSelect(custom)}
          sx={{ flexGrow: 1, minHeight: 34, textTransform: 'none', bgcolor: accent, color: readableInk(accent) }}>
          {t('site.editor.applyColor')}
        </Button>
      </Box>
    </Box>
  );
}

export function BackgroundColorButton({ value, fallback, label, accent, onSelect }: PaletteProps & {
  fallback: string; label: string;
}) {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const title = t('site.editor.backgroundColor');
  return (
    <>
      <IconButton size="small" title={title} aria-label={`${title} · ${label}`}
        aria-haspopup="dialog" aria-expanded={!!anchor} onClick={e => setAnchor(e.currentTarget)}
        sx={{ border: '1px solid #10182824', borderRadius: '6px', gap: 0.25, minHeight: 30, px: 0.75 }}>
        <Box sx={{ width: 17, height: 17, bgcolor: value ?? fallback, border: '1px solid #10182826', borderRadius: '4px' }} />
        <KeyboardArrowDown sx={{ fontSize: 16 }} />
      </IconButton>
      <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { role: 'dialog', 'aria-label': title, sx: { borderRadius: '8px', mt: 0.5 } } }}>
        <EditorColorPalette accent={accent} background value={value ?? (/^#[0-9a-f]{6}$/i.test(fallback) ? fallback : undefined)}
          onSelect={color => { onSelect(color); setAnchor(null); }} />
      </Popover>
    </>
  );
}
