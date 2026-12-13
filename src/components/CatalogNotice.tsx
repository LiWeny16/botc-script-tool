import { Box } from '@mui/material';
import { Info, Mail } from 'lucide-react';
import { useTranslation } from '../utils/i18n';
import { email } from '../utils/contact.json';

// The museum hosts its article and the downloadable data in different places.
export function CatalogDataSource({ url }: { url: string | null }) {
  if (!url || !/^https:\/\/cdn\.jsdelivr\.net\/gh\/Roushelfy\/botc-script-museum@main\/docs\/json\/\d+\.json$/.test(url)) return null;
  return (
    <Box sx={{ fontSize: 13, mt: 0.5, overflowWrap: 'anywhere' }}>
      JSON · <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: '#325849' }}>Roushelfy / botc-script-museum (jsDelivr)</a>
    </Box>
  );
}

export function CatalogNotice({ name, sourceUrl }: { name?: string; sourceUrl?: string }) {
  const { t } = useTranslation();
  const subject = [t('site.catalog.remove'), name].filter(Boolean).join(' · ');
  const body = [name, sourceUrl].filter(Boolean).join('\n');
  return (
    <Box component="aside" aria-label={t('site.catalog.credits')} className="catalog-notice"
      sx={{
        display: 'flex', alignItems: 'flex-start', gap: 1, lineHeight: 1.65, fontSize: 13,
        color: '#665d4d', textAlign: 'left', overflowWrap: 'anywhere',
        '& > svg': { flexShrink: 0, mt: '3px' }, '@media print': { display: 'none' },
      }}>
      <Info size={15} aria-hidden />
      <div>
        <strong>{t('site.catalog.credits')}</strong>{' · '}
        {t('site.catalog.rights')} {t('site.catalog.notice')}{' '}
        <Box component="a" href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
          aria-label={`${t('site.catalog.remove')} · ${email}`}
          sx={{ color: '#325849', display: 'inline-block', maxWidth: '100%', fontWeight: 650, textUnderlineOffset: '3px', '& svg': { verticalAlign: '-2px' } }}>
          <Mail size={13} aria-hidden /> {email}
        </Box>
      </div>
    </Box>
  );
}
