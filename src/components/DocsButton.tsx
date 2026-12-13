import { Button } from '@mui/material';
import { BookOpen } from 'lucide-react';
import { useTranslation } from '../utils/i18n';

export default function DocsButton({ compact = false }: { compact?: boolean }) {
  const { language } = useTranslation();
  const locale = language === 'cn' ? 'zh-cn/' : language === 'es' ? 'es/' : '';
  return (
    <Button
      href={`/docs/${locale}`}
      target="_blank"
      rel="noopener"
      variant="outlined"
      size={compact ? 'small' : 'medium'}
      startIcon={<BookOpen size={compact ? 17 : 19} />}
      sx={{
        width: !compact ? { xs: '100%', sm: 'auto' } : undefined,
        minHeight: 40, borderRadius: '6px', textTransform: 'none', whiteSpace: 'nowrap',
        color: '#465F4C', borderColor: '#607963',
        '&:hover': { borderColor: '#183B32', backgroundColor: 'rgba(96,121,99,.08)' },
      }}
    >
      {language === 'cn' ? '使用文档' : language === 'es' ? 'Guías' : 'Docs'}
    </Button>
  );
}
