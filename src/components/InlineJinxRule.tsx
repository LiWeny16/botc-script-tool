import { Box, Typography, useMediaQuery, useTheme } from '@mui/material';
import { observer } from 'mobx-react-lite';
import { uiConfigStore } from '../stores/UIConfigStore';
import { readableInk, THEME_COLORS } from '../theme/colors';
import type { Character } from '../types';
import { useTranslation } from '../utils/i18n';
import CharacterImage from './CharacterImage';

interface Props {
  target?: Character;
  reason: string;
  backgroundColor?: string;
}

export const InlineJinxRule = observer(function InlineJinxRule({ target, reason, backgroundColor }: Props) {
  const { t } = useTranslation();
  const mobile = useMediaQuery(useTheme().breakpoints.down('md'));
  const config = uiConfigStore.config.characterCard;
  const color = backgroundColor ?? uiConfigStore.jinxColorOverride;
  const padding = config.jinxPadding * (mobile ? 0.6 : 1);
  const iconScale = (mobile ? 0.65 : 1) * 0.8;
  return (
    <Box data-jinx-target={target?.id} sx={{
      display: 'flex', alignItems: 'center', borderRadius: 1.7,
      gap: config.jinxIconGap * (mobile ? 0.6 : 1), px: padding,
      backgroundColor: color ?? uiConfigStore.jinxPresetColor,
    }}>
      {target && <CharacterImage src={target.image} alt={target.name} draggable={false} sx={{
        width: config.jinxIconWidthMd * iconScale, height: config.jinxIconHeightMd * iconScale,
        borderRadius: config.jinxIconBorderRadius, flexShrink: 0, pointerEvents: 'none',
      }} />}
      <Typography variant="caption" sx={{
        py: padding, flex: 1, minWidth: 0, overflowWrap: 'anywhere',
        fontSize: mobile ? '0.7rem' : `calc(${config.jinxTextFontSizeMd} * 0.93)`,
        color: color ? readableInk(color) : THEME_COLORS.text.primary,
        lineHeight: config.jinxTextLineHeight, fontStyle: 'italic !important',
      }}>
        {t('jinx.rule')}: {reason}
      </Typography>
    </Box>
  );
});
