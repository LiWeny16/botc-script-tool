import { observer } from 'mobx-react-lite';
import { Alert, Button, CircularProgress, Menu, MenuItem, ListItemText, Snackbar } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import LanguageIcon from '@mui/icons-material/Language';
import CheckIcon from '@mui/icons-material/Check';
import { useState } from 'react';
import { useTranslation } from '../utils/i18n';
import { isAdditionalLanguage, LANGUAGE_LABELS, LANGUAGE_SHORT_LABELS, SUPPORTED_LANGUAGES, type Language } from '../utils/languages';
import { trackLanguageSwitch } from '../utils/analytics';
import { configStore } from '../stores/ConfigStore';
import { localePacks } from '../utils/i18n/localePacks';

export interface LanguageSwitcherProps {
  /** 合并到语言按钮的 sx，用于响应式全宽等 */
  buttonSx?: SxProps<Theme>;
}

const LanguageSwitcher = observer(({ buttonSx }: LanguageSwitcherProps) => {
  const { t, language, setLanguage } = useTranslation();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLanguageChange = (lang: Language) => {
    trackLanguageSwitch({ from: language, to: lang });
    setLanguage(lang);
    handleClose();
  };

  return (
    <>
      <Button
        id="language-switcher"
        onClick={handleClick}
        startIcon={<LanguageIcon />}
        size="small"
        sx={
          [
            {
              color: 'inherit',
              textTransform: 'none',
              fontSize: '0.9rem',
              '&:hover': {
                backgroundColor: 'rgba(0, 0, 0, 0.04)',
              },
            },
            ...(buttonSx ? [buttonSx] : []),
          ] as SxProps<Theme>
        }
        aria-controls={open ? 'language-menu' : undefined}
        aria-haspopup="true"
        aria-expanded={open ? 'true' : undefined}
      >
        {LANGUAGE_SHORT_LABELS[language]}
        {configStore.languageLoading && <CircularProgress size={14} aria-label={t('common.loading')} sx={{ ml: 1, color: 'inherit' }} />}
      </Button>
      <Menu
        id="language-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        disableScrollLock={true}
        slotProps={{
          paper: { sx: { mt: 0.5, borderRadius: '8px', border: '1px solid rgba(31, 41, 34, 0.1)', boxShadow: '0 12px 32px rgba(31, 41, 34, 0.18)' } },
          list: { 'aria-labelledby': 'language-switcher', sx: { p: 0.5 } },
        }}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <MenuItem
            key={lang}
            onClick={() => handleLanguageChange(lang)}
            aria-current={language === lang ? 'true' : undefined}
            sx={{ minHeight: { xs: 44, sm: 38 }, px: 1.5, borderRadius: '5px' }}
          >
            <ListItemText>{LANGUAGE_LABELS[lang]}</ListItemText>
            <CheckIcon fontSize="small" sx={{ ml: 2, visibility: language === lang ? 'visible' : 'hidden' }} />
          </MenuItem>
        ))}
      </Menu>
      <Snackbar open={Boolean(configStore.languageError)} autoHideDuration={7000} onClose={() => configStore.clearLanguageError()}>
        <Alert severity="error" onClose={() => configStore.clearLanguageError()}>
          {configStore.languageError && isAdditionalLanguage(configStore.languageError)
            ? localePacks[configStore.languageError].editor.languageFailed : t('common.error')}
        </Alert>
      </Snackbar>
    </>
  );
});

export default LanguageSwitcher;

