import { Box, Typography } from '@mui/material';
import { observer } from 'mobx-react-lite';
import { uiConfigStore } from '../stores/UIConfigStore';
import { useTranslation } from '../utils/i18n';
import { BackgroundColorButton } from './EditorColorPalette';

interface Props {
  value?: string;
  accent: string;
  onSelect: (color: string | null) => void;
}

export const JinxBackgroundSetting = observer(function JinxBackgroundSetting({ value, accent, onSelect }: Props) {
  const { t } = useTranslation();
  const title = t('site.jinx.defaultBackground');
  return (
    <Box data-jinx-default sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
      <Box>
        <Typography variant="body2" fontWeight={600}>{title}</Typography>
        <Typography variant="caption" color="text.secondary">{t('site.jinx.defaultHint')}</Typography>
      </Box>
      <BackgroundColorButton label={title} value={value} fallback={uiConfigStore.jinxPresetColor}
        accent={accent} onSelect={onSelect} />
    </Box>
  );
});
