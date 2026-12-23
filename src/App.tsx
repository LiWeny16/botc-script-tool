import { Component, useState, useRef, useEffect, useCallback, type ErrorInfo, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Container,
  Box,
  Typography,
  CssBaseline,
  ThemeProvider,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  useMediaQuery,
} from '@mui/material';
import { observer } from 'mobx-react-lite';
import type { Script, Character, FooterComponent, RichTextDocument } from './types';
import { isAdditionalLanguage, LANGUAGE_LABELS, type Language } from './utils/languages';
import { localePacks } from './utils/i18n/localePacks';
import { siteText } from './utils/siteText';
import InputPanel from './components/InputPanel';
import ShareDialog from './components/ShareDialog';
import CharacterEditDialog from './components/CharacterEditDialog';
import FloatingAddButton from './components/FloatingAddButton';
import CharacterLibraryCard from './components/CharacterLibraryCard';
import TitleEditDialog from './components/TitleEditDialog';
import SecondPageTitleEditDialog from './components/SecondPageTitleEditDialog';
import SpecialRuleEditDialog from './components/SpecialRuleEditDialog';
import AddCustomRuleDialog from './components/AddCustomRuleDialog';
import CustomJinxDialog from './components/CustomJinxDialog';
import ScriptRenderer from './components/ScriptRenderer';
import { usePendingResource } from './components/ResourceProgress';
import TeamTitleEditor, { type TeamTitleEditorHandle } from './components/TeamTitleEditor';
import { generateScript } from './utils/scriptGenerator';
import { appTheme as theme } from './theme/appTheme';
import { useTranslation } from './utils/i18n';
import { SEOManager } from './components/SEOManager';
import { scriptStore } from './stores/ScriptStore';
import { uiConfigStore } from './stores/UIConfigStore';
import { DEFAULT_EXPLANATION_WIDTH, withDefaultFooterComponents } from './utils/defaultFooterComponents';
import { configStore } from './stores/ConfigStore';
import { getSpecialRuleTemplate } from './data/utils/specialRules';
import { deepStripHtml } from './utils/richTextEditorUtils';
import { resolveCharacterName, getAllCharacterDictionaries, getCharacterDictionary, getCharacterInDictionary } from './data';
import { isSameCharacter } from './data/utils/characterIdMapping';
import UISettingsDrawer from './components/UISettingsDrawer';
import TowerImageDialog from './components/TowerImageDialog';
import FooterComponentDialog from './components/FooterComponentDialog';
import ExplanationEditorDialog from './components/ExplanationEditorDialog';
import { LayoutContextMenuHost } from './components/LayoutContextMenu';
import AboutDialog from './components/AboutDialog';
import {
  GlobalStyles,
} from '@mui/material';
import { initGlobalShortcuts, cleanupGlobalShortcuts, registerSaveCallback, unregisterSaveCallback, showSaveAlert, alertUseMui } from './utils/event';
import { saveScript } from './lib/cloudScripts';
import { authStore } from './stores/AuthStore';
import ImageExportDialog, { type ExportMode } from './components/AppSub/ImageExportDialog';
import A4LayoutGuide from './components/A4LayoutGuide';
import UnlockModeDialog from './components/AppSub/UnlockModeDialog';
import ExportJsonDialog from './components/AppSub/ExportJsonDialog';
import { trackGenerateScript, trackExportJson, trackClearScript, trackAddCharacter, trackRemoveCharacter, trackEditCharacter } from './utils/analytics';
import AgentFAB from './components/Agent/AgentFAB';
import { normalizeOfficialStateCopy } from './utils/officialStateCopy';
import { defaultExplanationDocuments, explanationForPage, splitExplanationDocument } from './utils/explanationRichText';
import { iconOrnamentForId, normalizeIconOrnament, normalizeIconOrnaments } from './utils/iconOrnament';

// Place this above the App component, or below the theme definition
const printStyles = {
  '@media print': {
    // 1. Define print page, remove browser default margins
    '@page': {
      size: 'A4 portrait', // Recommended: A4 portrait
      margin: 0,           // Set page margin to 0, we control margins inside the container
    },

    // 2. Hide all elements on the page
    'body *': {
      visibility: 'hidden !important',
    },

    // 3. Only show the core script area to print, and all its children
    '#script-preview, #script-preview *, #main_script, #main_script *, #script-preview-2, #script-preview-2 *, #script-preview-3, #script-preview-3 *, #script-preview-4, #script-preview-4 *': {
      visibility: 'visible !important',
    },

    // 3.5. Remove Container padding and margin
    '.MuiContainer-root': {
      padding: '0 !important',
      margin: '0 !important',
      maxWidth: '100% !important',
    },

    // 4. ⭐ Core: Set first page container height and layout
    '#script-preview': {
      // --- A. Position and size ---
      position: 'relative !important',
      left: '0 !important',
      top: '0 !important',
      width: '100vw !important',  // 100% print viewport width
      height: '100vh !important', // 100% print viewport height
      margin: '0 !important',
      padding: '0 !important',

      // --- B. Force no overflow ---
      overflow: 'hidden !important', // Critical! Clip any content exceeding one page

      // --- C. Page break ---
      // Note: Force page break only when second page exists
      pageBreakInside: 'avoid !important',
    },

    // 4.1 When second page exists, force page break on first page
    '#script-preview:has(~ #script-preview-2)': {
      pageBreakAfter: 'always !important',
    },

    // 5. ⭐ Second page container
    '#script-preview-2': {
      position: 'relative !important',
      left: '0 !important',
      top: '0 !important',
      width: '100vw !important',
      height: '100vh !important',
      margin: '0 !important',
      padding: '0 !important',
      overflow: 'hidden !important',
      pageBreakBefore: 'always !important', // Force page break before second page
      pageBreakInside: 'avoid !important',
      marginTop: '0 !important', // Ensure no top margin when printing
    },

    '#script-preview-3': {
      position: 'relative !important',
      left: '0 !important',
      top: '0 !important',
      width: '100vw !important',
      height: '100vh !important',
      margin: '0 !important',
      padding: '0 !important',
      overflow: 'hidden !important',
      pageBreakBefore: 'always !important',
      pageBreakInside: 'avoid !important',
      marginTop: '0 !important',
    },

    '#script-preview-4': {
      position: 'relative !important',
      left: '0 !important',
      top: '0 !important',
      width: '100vw !important',
      height: '100vh !important',
      margin: '0 !important',
      padding: '0 !important',
      overflow: 'hidden !important',
      pageBreakBefore: 'always !important',
      pageBreakInside: 'avoid !important',
      marginTop: '0 !important',
    },

    // 6. Ensure bottom avatars and text boxes are visible when printing
    '#main_script .MuiBox-root': {
      visibility: 'visible !important',
    },

    // 7. Hide edit button when hovering on title
    '.MuiIconButton-root': {
      display: 'none !important',
    },

    // 8. Hide second page add component button
    '.second-page-add-component': {
      display: 'none !important',
    },

  },
};
/** Top-level crash barrier — catches ANY render error in the entire app tree */
class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App render crashed:', error, errorInfo);
  }
  override render() {
    if (this.state.error) {
      return (
        <Box sx={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:'100vh', gap:3, px:4, textAlign:'center', bgcolor:'#f5f5f5' }}>
          <Typography variant="h5" color="error" fontWeight={700}>{siteText('applicationError')}</Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth:500 }}>
            {this.state.error.message || siteText('unexpectedError')}
          </Typography>
          <Box sx={{ display:'flex', gap:2 }}>
            <Button variant="contained" color="error" onClick={() => { this.setState({ error: null }); window.location.reload(); }}>
              {siteText('reloadPage')}
            </Button>
            <Button variant="outlined" onClick={() => { try { localStorage.clear(); } catch {} window.location.reload(); }}>
              {siteText('resetAndReload')}
            </Button>
          </Box>
        </Box>
      );
    }
    return this.props.children;
  }
}

class ScriptRendererErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode; resetKey: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ScriptRenderer render crashed:', error, errorInfo);
  }

  componentDidUpdate(previousProps: Readonly<{ children: ReactNode; fallback: ReactNode; resetKey: string }>) {
    if (this.state.hasError && previousProps.resetKey !== this.props.resetKey) this.setState({ hasError: false });
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const App = observer(() => {
  const isMobileLayout = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t, language } = useTranslation();
  const editorCopy = isAdditionalLanguage(language) ? localePacks[language].editor : undefined;
  const [shareDialogOpen, setShareDialogOpen] = useState<boolean>(false);
  const [editDialogOpen, setEditDialogOpen] = useState<boolean>(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [libraryCardOpen, setLibraryCardOpen] = useState<boolean>(false);
  const [replacingCharacter, setReplacingCharacter] = useState<Character | null>(null);
  const [libraryPosition, setLibraryPosition] = useState<{ x: number; y: number } | undefined>(undefined);
  const [uiSettingsOpen, setUiSettingsOpen] = useState<boolean>(false);
  const [titleEditState, setTitleEditState] = useState<{
    open: boolean;
    mode: 'main' | 'firstNight' | 'otherNight' | null;
  }>({
    open: false,
    mode: null,
  });
  const [nightOrderTitleEdit, setNightOrderTitleEdit] = useState<{ side: 'first' | 'other'; text: string } | null>(null);
  const [secondPageTitleEditDialogOpen, setSecondPageTitleEditDialogOpen] = useState<boolean>(false);
  const [specialRuleEditDialogOpen, setSpecialRuleEditDialogOpen] = useState<boolean>(false);
  const [editingSpecialRule, setEditingSpecialRule] = useState<any>(null);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  usePendingResource('script', !isInitialized);
  const [addCustomRuleDialogOpen, setAddCustomRuleDialogOpen] = useState<boolean>(false);
  const [addCustomRuleInitialType, setAddCustomRuleInitialType] = useState<'special_rule' | undefined>();
  const [aboutDialogOpen, setAboutDialogOpen] = useState<boolean>(false);
  const [jsonParseError, setJsonParseError] = useState<string>(''); // JSON parse error state
  const [customJinxDialogOpen, setCustomJinxDialogOpen] = useState<boolean>(false);
  const [exportJsonDialogOpen, setExportJsonDialogOpen] = useState<boolean>(false); // Export JSON options dialog
  const [exportMode, setExportMode] = useState<ExportMode | null>(null);
  const a4PreviewFrameRef = useRef<HTMLIFrameElement>(null);
  const teamTitleEditorRef = useRef<TeamTitleEditorHandle>(null);
  const [unlockModeDialogOpen, setUnlockModeDialogOpen] = useState<boolean>(false); // Unlock mode dialog
  const [pendingEditCharacter, setPendingEditCharacter] = useState<Character | null>(null); // Pending character to edit
  const [towerImageDialogOpen, setTowerImageDialogOpen] = useState<boolean>(false);
  const [footerPage, setFooterPage] = useState<1 | 2>(1);
  const [editingFooter, setEditingFooter] = useState<FooterComponent | null>(null);
  const [editingExplanation, setEditingExplanation] = useState<{
    value: RichTextDocument; layout: FooterComponent; language: Language; defaults?: Record<Language, RichTextDocument>;
  } | null>(null);

  // Get state from MobX store
  const { script, originalJson, normalizedJson, customTitle, customAuthor } = scriptStore;

  // Initialize and load data
  useEffect(() => {

    const initializeApp = async () => {
      // Check for json param in URL, redirect to preview page if present
      const jsonParam = searchParams.get('json');
      if (jsonParam) {
        navigate(`/repo/preview?json=${encodeURIComponent(jsonParam)}`);
        return;
      }

      // If no stored data, load default example
      if (!scriptStore.hasStoredData) {
        try {
          const defaultJson = await scriptStore.loadDefaultExample();
          handleGenerate(defaultJson);
        } catch (error) {
          console.error('Failed to load default example:', error);
        }
      } else {
        // If stored data exists, regenerate script (to adapt to language changes)
        if (originalJson) {
          try {
          const normalizedStateCopy = normalizeOfficialStateCopy(originalJson);
          const migratedJson = withDefaultFooterComponents(normalizedStateCopy.json, false);
          if (migratedJson !== originalJson) scriptStore.setOriginalJson(migratedJson);
          const generatedScript = generateScript(migratedJson, language);
            if (customTitle) generatedScript.title = customTitle;
            if (customAuthor) generatedScript.author = customAuthor;
            scriptStore.setScript(generatedScript);
          } catch (error) {
            console.error('Failed to regenerate script from stored data:', error);
            // Preserve originalJson so user can fix it; clear only the broken script
            scriptStore.setScript(null);
            setJsonParseError(siteText('startupError', { message: error instanceof Error ? error.message : siteText('invalidCachedData') }));
          }
        }
      }

      setIsInitialized(true);
    };

    initializeApp();
  }, [searchParams, navigate]);

  // Initialize global shortcuts (only once)
  useEffect(() => {
    // Initialize shortcut listeners
    initGlobalShortcuts();

    // Cleanup function
    return () => {
      unregisterSaveCallback();
      cleanupGlobalShortcuts();
    };
  }, []); // Empty dependency array, only runs once on component mount

  // Register save callback (update when language changes)
  useEffect(() => {
    const handleSave = () => {
      // Directly save originalJson from scriptStore
      const jsonToSave = scriptStore.originalJson;

      if (jsonToSave) {
        try {
          // Validate JSON format
          JSON.parse(jsonToSave);

          // Save to localStorage
          const stored = localStorage.getItem('botc-script-data');
          if (stored) {
            const message = editorCopy?.saved ?? 'Saved to local storage';
            showSaveAlert(message, 2500);
          }

          // Cloud auto-save (if logged in)
          if (authStore.isLoggedIn) {
            const title = scriptStore.script?.title || editorCopy?.defaultScriptTitle || 'Untitled';
            saveScript(title, jsonToSave).then(result => {
              if (result.ok) {
                const msg = editorCopy?.synced ?? '☁ Saved to cloud';
                showSaveAlert(msg, 1500);
              }
            });
          }
        } catch (error) {
          console.error('JSON format error:', error);
          const message = editorCopy?.invalidJson ?? '✗ Invalid JSON format';
          alertUseMui(message, 2500, { kind: 'error' });
        }
      } else {
        console.log('No JSON data to save');
        const message = editorCopy?.empty ?? '⚠ No JSON to save';
        alertUseMui(message, 2000, { kind: 'warning' });
      }
    };

    registerSaveCallback(handleSave);

    // When language changes, need to re-register callback
    return () => {
      unregisterSaveCallback();
    };
  }, [language, editorCopy, t]);

  // Handle JSON input change - only save to store, no auto-parse
  const handleJsonChange = useCallback((json: string) => {
    // Only update originalJson, save input content, don't trigger auto-generation
    scriptStore.setOriginalJson(json);

    // Clear previous error (user may be editing)
    setJsonParseError('');
  }, []);

  const handleGenerate = useCallback((json: string, title?: string, author?: string) => {
    try {
      const normalizedStateCopy = normalizeOfficialStateCopy(json);
      const sourceJson = withDefaultFooterComponents(normalizedStateCopy.json);
      const generatedScript = generateScript(sourceJson, language);

      // Override title and author
      if (title) generatedScript.title = title;
      if (author) generatedScript.author = author;

      // Update store
      scriptStore.updateScript({
        script: generatedScript,
        originalJson: sourceJson,
        customTitle: title || '',
        customAuthor: author || '',
      });

      // Clear error message
      setJsonParseError('');

      // Track analytics
      const characterCount = Object.values(generatedScript.characters).reduce(
        (sum: number, chars: Character[]) => sum + chars.length, 0
      );
      trackGenerateScript({ characterCount, hasCustomTitle: !!title });
    } catch (error) {
      // Show error on generation failure
      const errorMessage = error instanceof Error ? error.message : t('input.errorParse');
      setJsonParseError(`${t('input.errorParse')}: ${errorMessage}`);
    }
  }, [language, t]);

  // Listen for language changes, regenerate script
  useEffect(() => {
        if (originalJson && isInitialized) {
      try {
        const normalizedStateCopy = normalizeOfficialStateCopy(originalJson);
        if (normalizedStateCopy.changed) scriptStore.setOriginalJson(normalizedStateCopy.json);
        const generatedScript = generateScript(normalizedStateCopy.json, language);

        // Restore custom title and author
        if (customTitle) generatedScript.title = customTitle;
        if (customAuthor) generatedScript.author = customAuthor;

        scriptStore.setScript(generatedScript); // setScript automatically generates normalizedJson
      } catch (error) {
        console.error('Failed to regenerate script on language switch:', error);
        // Set error message
        const errorMessage = error instanceof Error ? error.message : t('input.errorParse');
        setJsonParseError(`${t('input.errorParse')}: ${errorMessage}`);
      }
    }
  }, [language, originalJson, customTitle, customAuthor, isInitialized]);

  // Update character order and sync to JSON
  const handleReorderCharacters = useCallback((team: string, newOrder: Character[], columnLeftCount?: number) => {
    scriptStore.reorderCharacters(team, newOrder, columnLeftCount);
  }, []);

  const handleEditTeamTitle = useCallback((team: string, title: string, hasCustomTitle: boolean) => {
    teamTitleEditorRef.current?.open(team, title, hasCustomTitle);
  }, []);

  // Update character info and sync to JSON
  const handleUpdateCharacter = useCallback((characterId: string, updates: Partial<Character>, target?: Character | null) => {
    scriptStore.updateCharacter(characterId, updates, target);
  }, []);

  // Handle editing character
  const handleEditCharacter = useCallback((character: Character) => {
    // Check if in official ID parse mode
    if (configStore.config.officialIdParseMode) {
      // Save pending character to edit, show unlock dialog
      setPendingEditCharacter(character);
      setUnlockModeDialogOpen(true);
      return;
    }

    setEditingCharacter(character);
    setEditDialogOpen(true);
    trackEditCharacter({ characterId: character.id });
  }, []);

  // Handle unlock mode and continue editing
  const handleUnlockAndEdit = () => {
    // Unlock official ID parse mode
    configStore.setOfficialIdParseMode(false);
    setUnlockModeDialogOpen(false);

    // Continue editing
    if (pendingEditCharacter) {
      setEditingCharacter(pendingEditCharacter);
      setEditDialogOpen(true);
      setPendingEditCharacter(null);

      // Show unlock success message
      alertUseMui(`${t('dialog.unlockSuccess')}`, 2500, { kind: 'success' });
    }
  };

  // Close edit dialog
  const handleCloseEditDialog = useCallback(() => {
    setEditDialogOpen(false);
    setEditingCharacter(null);
  }, []);

  // Regenerate script when per-character jinx version changes
  const handleJinxVersionChange = useCallback(() => {
    const originalJson = scriptStore.originalJson || '';
    const customTitle = scriptStore.script?.title || '';
    const customAuthor = scriptStore.script?.author || '';
    try {
      const generatedScript = generateScript(originalJson, language);
      if (customTitle) generatedScript.title = customTitle;
      if (customAuthor) generatedScript.author = customAuthor;
      scriptStore.setScript(generatedScript);
    } catch (error) {
      console.error('Failed to regenerate script after jinx version change:', error);
    }
  }, [language]);

  // Stable close callbacks (avoid observer component re-renders from inline arrow functions)
  const handleCloseUISettings = useCallback(() => setUiSettingsOpen(false), []);
  const handleCloseShareDialog = useCallback(() => setShareDialogOpen(false), []);
  const handleCloseTitleEdit = useCallback(() => setTitleEditState({ open: false, mode: null }), []);
  const handleCloseSecondPageTitleEdit = useCallback(() => setSecondPageTitleEditDialogOpen(false), []);
  const handleCloseExportJson = useCallback(() => setExportJsonDialogOpen(false), []);
  const handleCloseExportImage = useCallback(() => setExportMode(null), []);
  const handleCloseSpecialRuleEdit = useCallback(() => setSpecialRuleEditDialogOpen(false), []);
  const handleCloseAddCustomRule = useCallback(() => setAddCustomRuleDialogOpen(false), []);
  const handleCloseAboutDialog = useCallback(() => setAboutDialogOpen(false), []);
  const handleCloseCustomJinx = useCallback(() => setCustomJinxDialogOpen(false), []);
  const handleOpenTowerImageDialog = useCallback((page: 1 | 2 = 1) => { setFooterPage(page); setTowerImageDialogOpen(true); }, []);
  const handleCloseTowerImageDialog = useCallback(() => setTowerImageDialogOpen(false), []);

  // Handle adding character to script
  const handleAddCharacter = (character: Character) => {
    // If in replace mode
    if (replacingCharacter) {
      // Use replaceCharacter method, keep original position
      const success = scriptStore.replaceCharacter(replacingCharacter, character);
      if (success) {
        // Clear replace state and close character library
        setReplacingCharacter(null);
        setLibraryCardOpen(false);
      }
    } else {
      // Normal add mode
      scriptStore.addCharacter(character);
      trackAddCharacter({ characterId: character.id });
      // No longer auto-close character library
    }
  };

  // Handle removing character from script
  const handleRemoveCharacter = useCallback((character: Character) => {
    scriptStore.removeCharacter(character);
    trackRemoveCharacter({ characterId: character.id });
  }, []);

  // Handle replacing character
  const handleReplaceCharacter = useCallback((character: Character, position: { x: number; y: number }) => {
    setReplacingCharacter(character);
    setLibraryPosition(position);
    setLibraryCardOpen(true);
  }, []);

  const handleTitleEdit = useCallback((mode: 'main' | 'firstNight' | 'otherNight') => {
    setTitleEditState({
      open: true,
      mode,
    });
  }, []);

  const handleEditNightOrderTitle = useCallback((side: 'first' | 'other') => {
    setNightOrderTitleEdit({ side, text: side === 'first'
      ? scriptStore.script?.sideFirstNightTitle || t('firstNight') : scriptStore.script?.sideOtherNightTitle || t('otherNight') });
  }, [t]);

  const handleEditExplanation = useCallback((value: RichTextDocument, layout: FooterComponent) => {
    setEditingExplanation({ value, layout, language });
  }, [language]);

  // Handle creating a custom character via right-click context menu
  const handleAddCustomCharacter = useCallback((team: string) => {
    const customId = `custom_${Date.now()}`;
    const customCharacter: Character = {
      id: customId,
      name: t('character.customName'),
      ability: t('character.customAbility'),
      team,
      image: 'https://oss.gstonegames.com/data_file/clocktower/web/icons/lunatic.png',
      firstNight: 0,
      otherNight: 0,
    };
    scriptStore.addCharacter(customCharacter);
    trackAddCharacter({ characterId: customId });
  }, [t, scriptStore]);

  // Handle second page title editing
  const handleSecondPageTitleEdit = useCallback(() => {
    setSecondPageTitleEditDialogOpen(true);
  }, []);

  // Handle first page title save
  const handleTitleSave = (data: {
    title: string;
    titleImage?: string;
    titleImageSize?: number;
    useTitleImage: boolean;
    showTitleFlourish?: boolean;
    author: string;
    playerCount?: string;
    textAlignment?: 'left' | 'center' | 'right';
    authorAlignment?: 'left' | 'center' | 'right';
  }) => {
    scriptStore.updateTitleInfo({
      title: data.title,
      titleImage: data.titleImage,
      titleImageSize: data.titleImageSize,
      useTitleImage: data.useTitleImage,
      showTitleFlourish: data.showTitleFlourish,
      author: data.author,
      playerCount: data.playerCount,
      textAlignment: data.textAlignment,
      authorAlignment: data.authorAlignment,
    });
  };

  // Handle second page title save
  const handleSecondPageTitleSave = (data: {
    title: string;
    titleImage?: string;
    fontSize?: number;
    imageSize?: number;
    useImage: boolean;
  }) => {
    scriptStore.updateTitleInfo({
      secondPageTitleText: data.title,
      secondPageTitleImage: data.titleImage,
      secondPageTitleFontSize: data.fontSize,
      secondPageTitleImageSize: data.imageSize,
      useSecondPageTitleImage: data.useImage,
    });
  };

  // Handle special rule editing
  const handleSpecialRuleEdit = useCallback((rule: any) => {
    setEditingSpecialRule(rule);
    setSpecialRuleEditDialogOpen(true);
  }, []);

  // Handle special rule save
  const handleSpecialRuleSave = (rule: any) => {
    scriptStore.updateSpecialRule(rule);
  };
  const handleSpecialRuleDelete = useCallback((rule: any) => {
    scriptStore.removeSpecialRule(rule);
  }, []);
  const handleOpenAddSpecialRule = useCallback(() => {
    setAddCustomRuleInitialType('special_rule');
    setAddCustomRuleDialogOpen(true);
  }, []);

  // Handle adding custom rule
  const handleAddCustomRule = useCallback(() => {
    setAddCustomRuleInitialType(undefined);
    setAddCustomRuleDialogOpen(true);
  }, []);

  // Handle night order reordering
  const handleNightOrderReorder = useCallback((nightType: 'first' | 'other', oldIndex: number, newIndex: number) => {
    // If official ID parse mode is enabled, disable reordering
    if (configStore.config.officialIdParseMode) {
      console.log('Official ID parse mode is enabled, night order modification disabled');
      return;
    }

    const currentScript = scriptStore.script;
    if (!currentScript) return;

    const actions = nightType === 'first' ? [...currentScript.firstnight] : [...currentScript.othernight];
    if (oldIndex === newIndex || oldIndex < 0 || oldIndex >= actions.length || newIndex < 0 || newIndex > actions.length) return;

    // Get the dragged action (may be a character or a special icon: NIGHT/MINION INFO/DEMON INFO)
    const draggedAction = actions[oldIndex];

    // New position neighbors: remove dragged item, then insert at newIndex
    const without = actions.filter((_, i) => i !== oldIndex);
    const insertAt = Math.min(newIndex, without.length);
    const prevIndex = insertAt > 0 ? without[insertAt - 1].index : undefined;
    const nextIndex = insertAt < without.length ? without[insertAt].index : undefined;

    // Midpoint insertion — arbitrary items can now be placed anywhere, including before the special icons
    let newOrderValue: number;
    if (prevIndex !== undefined && nextIndex !== undefined) {
      newOrderValue = (prevIndex + nextIndex) / 2;
      // Guard: if neighbors are (near) identical, nudge forward to avoid float collisions
      if (newOrderValue <= prevIndex || newOrderValue >= nextIndex) {
        newOrderValue = prevIndex + 0.5;
      }
    } else if (prevIndex !== undefined) {
      newOrderValue = prevIndex + 0.5;
    } else if (nextIndex !== undefined) {
      newOrderValue = nextIndex - 0.5;
    } else {
      newOrderValue = 1;
    }

    const characterImage = draggedAction.image;

    // Special icons (Dusk/Mi/Di) are not characters — update their index directly
    const character = currentScript.all.find(c => c.image === characterImage);
    if (!character) {
      scriptStore.updateNightOrderIconIndex(nightType, characterImage, newOrderValue);
      return;
    }

    const updates: Partial<Character> = {};
    if (nightType === 'first') {
      updates.firstNight = newOrderValue;
    } else {
      updates.otherNight = newOrderValue;
    }

    // Update character and sync to JSON
    handleUpdateCharacter(character.id, updates);
  }, [handleUpdateCharacter]);

  const handleOpenExplanation = (page: 1 | 2) => {
    const current = scriptStore.script;
    if (!current) return;
    const components = current.footerComponents || [];
    const existing = components.find(item => item.type === 'stateLayout' && item.page === page);
    const layout: FooterComponent = existing ? { ...existing, hidden: false }
      : { id: `state-layout-${page}`, type: 'stateLayout', page, x: 0, y: 0, width: DEFAULT_EXPLANATION_WIDTH };
    const preview: Script = { ...current, footerComponents: existing
      ? components.map(item => item.id === existing.id ? layout : item) : [...components, layout] };
    const value = explanationForPage(preview, page, language, uiConfigStore.config.enableTwoPageMode);
    const defaults = value ? undefined : defaultExplanationDocuments();
    setEditingExplanation({ value: value || defaults![language], layout, language, defaults });
  };

  // Handle adding new rule
  const handleAddNewRule = (ruleType: 'special_rule' | 'state' | 'custom_jinx', templateId?: string, footerPage?: 1 | 2) => {
    if (ruleType === 'custom_jinx') {
      // Open custom jinx dialog
      setAddCustomRuleDialogOpen(false);
      setCustomJinxDialogOpen(true);
      return;
    }

    if (ruleType === 'state' && script) {
      handleOpenExplanation(footerPage || (uiConfigStore.config.enableTwoPageMode ? 2 : 1));
      return;
    }

    if (ruleType === 'special_rule') {
      let newRule: any;

      if (templateId) {
        // Use template to create rule
        const template = getSpecialRuleTemplate(templateId);

        if (!template) {
          console.error('Special rule template not found:', templateId);
          return;
        }

        newRule = {
          id: `custom_rule_${Date.now()}`,
          title: {
            ...template.title,
            'cn': template.title['cn'] || '',
            'en': template.title['en'] || template.title['cn'] || '',
            'es': template.title['es'] || template.title['en'] || template.title['cn'] || '',
          },
          team: "special_rule",
          content: {
            ...template.content,
            'cn': template.content['cn'] || '',
            'en': template.content['en'] || template.content['cn'] || '',
            'es': template.content['es'] || template.content['en'] || template.content['cn'] || '',
          },
          sourceType: 'special_rule' as const,
          sourceIndex: 0,
        };
      } else {
        // Create blank rule
        newRule = {
          id: `custom_rule_${Date.now()}`,
          title: {
            'cn': 'New Rule',
            'en': 'New Rule',
            'es': 'Nueva regla',
            ...(isAdditionalLanguage(language) && editorCopy?.newRule ? { [language]: editorCopy.newRule } : {}),
          },
          team: "special_rule",
          content: {
            'cn': 'Enter rule content...',
            'en': 'Enter rule content...',
            'es': 'Introduce el contenido de la regla...',
            ...(isAdditionalLanguage(language) && editorCopy?.blankRule ? { [language]: editorCopy.blankRule } : {}),
          },
          sourceType: 'special_rule' as const,
          sourceIndex: 0,
        };
      }

      // Add to script
      if (script) {
        const updatedScript = { ...script };
        updatedScript.specialRules = [...updatedScript.specialRules, newRule];
        if (updatedScript.secondPageRules) {
          updatedScript.secondPageRules = [...updatedScript.secondPageRules, newRule];
        }
        scriptStore.setScript(updatedScript);

        // Sync to JSON
        try {
          const parsedJson = JSON.parse(originalJson);
          const jsonArray = Array.isArray(parsedJson) ? parsedJson : [];
          jsonArray.push({
            id: newRule.id,
            team: 'special_rule',
            title: newRule.title,
            content: newRule.content,
          });
          const jsonString = JSON.stringify(jsonArray, null, 2);
          scriptStore.setOriginalJson(jsonString);
        } catch (error) {
          console.error('Failed to sync new rule to JSON:', error);
        }
      }
    }
  };



  // Export JSON file - show options dialog
  const handleExportJson = useCallback(() => {
    if (!originalJson) return;
    setExportJsonDialogOpen(true);
  }, [originalJson]);

  // Export option 1: full JSON in current language (using normalizedJson)
  const handleExportCurrentLanguageJson = () => {
    if (!normalizedJson) return;

    try {
      // Use normalizedJson as base, which already contains all supplemented fields
      const parsedJson = JSON.parse(normalizedJson);
      const jsonArray = Array.isArray(parsedJson) ? parsedJson : [];
      let originalItems: any[] = [];
      try {
        const parsedOriginal = JSON.parse(originalJson);
        if (Array.isArray(parsedOriginal)) originalItems = parsedOriginal;
      } catch { /* Keep the last valid normalized script exportable. */ }
      const originalEntry = (id: unknown) => {
        if (typeof id !== 'string' || !id) return undefined;
        return originalItems.find(entry => entry && typeof entry === 'object'
          && typeof entry.id === 'string' && isSameCharacter(entry.id, id));
      };

      // Character dictionary for current language
      const currentDict = getCharacterDictionary(language);

      // Helper: find character in dictionary by name or id
      const findCharacterInDict = (item: any): Character | null => {
        const itemObj = typeof item === 'string' ? { id: item } : item;

        // Stable IDs take priority over names, which can collide across languages.
        const byId = getCharacterInDictionary(currentDict, itemObj.id);
        if (byId) return byId;

        if (itemObj.name && typeof itemObj.name === 'string') {
          const currentId = resolveCharacterName(itemObj.name, currentDict);
          if (currentId !== null) return currentDict[currentId];
        }

        return null;
      };

      const newJsonArray: any[] = [];

      jsonArray.forEach((item: any) => {
        const itemObj = typeof item === 'string' ? { id: item } : item;
        if (!itemObj || typeof itemObj !== 'object') { newJsonArray.push(item); return; }
        const original = originalEntry(itemObj.id);
        const mergedItem = original ? { ...original, ...itemObj } : itemObj;

        // Keep _meta, jinxed, special_rule
        if (itemObj.id === '_meta' || itemObj.team === 'a jinxed' || itemObj.team === 'special_rule') {
          newJsonArray.push(mergedItem);
        } else {
          // Try to find in current language dictionary
          const foundChar = findCharacterInDict(item);

          if (foundChar) {
            // Found, use full info in current language
            const fullCharJson: any = {
              ...mergedItem,
              id: foundChar.id,
              name: mergedItem.name || foundChar.name,
              ability: mergedItem.ability || foundChar.ability,
              team: mergedItem.team ?? foundChar.team,
              image: mergedItem.image || foundChar.image,
            };

            // Add optional fields
            if (fullCharJson.firstNight === undefined && foundChar.firstNight) fullCharJson.firstNight = foundChar.firstNight;
            if (fullCharJson.otherNight === undefined && foundChar.otherNight) fullCharJson.otherNight = foundChar.otherNight;
            if (fullCharJson.firstNightReminder === undefined && foundChar.firstNightReminder) fullCharJson.firstNightReminder = foundChar.firstNightReminder;
            if (fullCharJson.otherNightReminder === undefined && foundChar.otherNightReminder) fullCharJson.otherNightReminder = foundChar.otherNightReminder;
            if (fullCharJson.reminders === undefined && foundChar.reminders?.length) fullCharJson.reminders = foundChar.reminders;
            if (fullCharJson.remindersGlobal === undefined && foundChar.remindersGlobal?.length) fullCharJson.remindersGlobal = foundChar.remindersGlobal;
            if (fullCharJson.setup === undefined && foundChar.setup) fullCharJson.setup = foundChar.setup;

            newJsonArray.push(fullCharJson);
            console.log(`Exported full info in current language: ${foundChar.name}`);
          } else {
            // Not found, keep original JSON
            newJsonArray.push(mergedItem);
            console.warn(`Unable to find in ${language} dictionary, keeping original JSON:`, itemObj.id);
          }
        }
      });

      const cleanedForExport = deepStripHtml(newJsonArray);
      const jsonString = JSON.stringify(cleanedForExport, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const langSuffix = language === 'cn'
        ? t('export.chineseLang')
        : language === 'es'
          ? t('export.spanishLang')
          : language === 'en' ? t('export.englishLang') : LANGUAGE_LABELS[language];
      const scriptName = script?.title || t('export.defaultScriptName');
      link.download = `${scriptName}-${langSuffix}${t('export.currentLangSuffix')}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setExportJsonDialogOpen(false);
      trackExportJson({ exportType: 'current_language' });
    } catch (error) {
      console.error('Failed to export current language JSON:', error);
      alert(t('input.exportJsonFailed'));
    }
  };

  // Export option 2: original JSON (no processing)
  const handleExportOriginalJson = () => {
    if (!originalJson) return;

    try {
      const parsedJson = JSON.parse(originalJson);
      const cleaned = deepStripHtml(parsedJson);
      const jsonString = JSON.stringify(cleaned, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const scriptName = script?.title || t('export.defaultScriptName');
      link.download = `${scriptName}-${t('export.originalSuffix')}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setExportJsonDialogOpen(false);
      trackExportJson({ exportType: 'original' });
    } catch (error) {
      console.error('Failed to export original JSON:', error);
      alert(t('input.exportJsonFailed'));
    }
  };

  // Export option 3: official ID only (bilingual mode, keep full JSON if not found) (using normalizedJson)
  const handleExportIdOnlyJson = () => {
    if (!normalizedJson) return;

    try {
      // Use normalizedJson as base, which already contains all supplemented fields
      const parsedJson = JSON.parse(normalizedJson);
      const jsonArray = Array.isArray(parsedJson) ? parsedJson : [];

      // Helper: find official ID across all official language dictionaries
      const findOfficialIdByNameOrId = (item: any): { found: boolean; id?: string } => {
        const itemObj = typeof item === 'string' ? { id: item } : item;

        const allDictionaries = getAllCharacterDictionaries();

        for (const [, dict] of allDictionaries) {
          const found = getCharacterInDictionary(dict, itemObj.id);
          if (found) return { found: true, id: found.id };
        }

        // Name lookup is a fallback for older files without a recognized ID.
        if (itemObj.name && typeof itemObj.name === 'string') {
          const id = resolveCharacterName(itemObj.name, getCharacterDictionary(language));
          if (id !== null) return { found: true, id };
        }

        return { found: false };
      };

      // Convert to ID-only format
      const idOnlyArray: any[] = [];
      const sourceMeta = jsonArray.find((item: any) => item && typeof item === 'object' && item.id === '_meta');
      const sourceOrnaments = normalizeIconOrnaments(sourceMeta?.icon_ornaments);
      const exportedOrnaments: Record<string, string> = Object.create(null);

      jsonArray.forEach((item: any) => {
        const itemObj = typeof item === 'string' ? { id: item } : item;

        // Keep full info for _meta, jinxed, special_rule
        if (itemObj.id === '_meta' || itemObj.team === 'a jinxed' || itemObj.team === 'special_rule') {
          idOnlyArray.push(itemObj.id === '_meta' ? { ...itemObj } : item);
        } else {
          // Try to find official ID
          const result = findOfficialIdByNameOrId(item);
          const exportedId = result.found && result.id ? result.id : itemObj.id;
          const ornament = iconOrnamentForId(sourceOrnaments, itemObj.id) ?? normalizeIconOrnament(itemObj.iconOrnament);
          if (typeof exportedId === 'string' && exportedId && ornament !== undefined) exportedOrnaments[exportedId] = ornament;

          if (result.found && result.id) {
            // Found official ID, export as ID string
            idOnlyArray.push(result.id);
            console.log(`✓ Found official ID: ${result.id}${itemObj.name ? ` (${itemObj.name})` : ''}`);
          } else {
            // Official ID not found, keep full JSON
            idOnlyArray.push(item);
            console.warn(`⚠ Official ID not found, keeping full JSON:`, itemObj.id, itemObj.name || '');
          }
        }
      });

      const exportedMeta = idOnlyArray.find(item => item && typeof item === 'object' && item.id === '_meta');
      if (exportedMeta) {
        if (Object.keys(exportedOrnaments).length) exportedMeta.icon_ornaments = exportedOrnaments;
        else delete exportedMeta.icon_ornaments;
      }

      const cleanedIdOnly = deepStripHtml(idOnlyArray);
      const jsonString = JSON.stringify(cleanedIdOnly, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const scriptName = script?.title || t('export.defaultScriptName');
      link.download = `${scriptName}-${t('export.idOnlySuffix')}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setExportJsonDialogOpen(false);
      trackExportJson({ exportType: 'id_only' });
    } catch (error) {
      console.error('Failed to export ID-only JSON:', error);
      alert(t('input.exportJsonFailed'));
    }
  };

  const handleExportPDF = useCallback(() => {
    setExportMode('print');
  }, []);

  const handleExportImage = useCallback(() => {
    setExportMode('image');
  }, []);

  // Clear all data, but keep default JSON framework
  const handleClear = useCallback(() => {
    trackClearScript();
    // Create a default JSON framework
    const defaultJson = JSON.stringify([
      {
        "id": "_meta",
        "author": "",
        "name": "Custom Your Script!"
      }
    ], null, 2);

    // Parse default JSON, generate empty script (so add buttons can add characters)
    try {
      const initializedJson = withDefaultFooterComponents(defaultJson);
      const generatedScript = generateScript(initializedJson, language);
      scriptStore.updateScript({
        script: generatedScript,
        originalJson: initializedJson,
        customTitle: '',
        customAuthor: '',
      });
    } catch (error) {
      console.error('Failed to generate default empty script:', error);
      // If generation fails, at least save JSON
      scriptStore.setOriginalJson(defaultJson);
      scriptStore.setScript(null);
      scriptStore.setCustomTitle('');
      scriptStore.setCustomAuthor('');
    }
  }, [language]);

  const handleOpenShareDialog = useCallback(() => setShareDialogOpen(true), []);
  const handleOpenUISettings = useCallback(() => setUiSettingsOpen(true), []);
  const handleOpenAboutDialog = useCallback(() => setAboutDialogOpen(true), []);

  return (
    <AppErrorBoundary>
    <ThemeProvider theme={theme}>
      <LayoutContextMenuHost />
      <GlobalStyles styles={printStyles} /> {/* 👈 add here */}
      <SEOManager />
      <CssBaseline />
      <Box
        sx={{
          backgroundRepeat: "no-repeat",
          background: "#F6F1DC",
          backgroundSize: '100% 100%',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
          minHeight: '100vh'
        }}
      >
        <Container maxWidth="xl">
          {/* Input panel */}
          <InputPanel
            onGenerate={handleGenerate}
            onExportPDF={handleExportPDF}
            onExportImage={handleExportImage}
            onExportJson={handleExportJson}
            onShare={handleOpenShareDialog}
            onClear={handleClear}
            onOpenUISettings={handleOpenUISettings}
            onAddCustomRule={handleAddCustomRule}
            onOpenAboutDialog={handleOpenAboutDialog}
            onJsonChange={handleJsonChange}
            hasScript={script !== null}
            currentJson={originalJson}
            jsonParseError={jsonParseError}
          />
          {exportJsonDialogOpen && (
            <ExportJsonDialog
              key="export-json"
              open={exportJsonDialogOpen}
              onClose={handleCloseExportJson}
              onExportOriginal={handleExportOriginalJson}
              onExportCurrentLanguage={handleExportCurrentLanguageJson}
              onExportIdOnly={handleExportIdOnlyJson}
              t={t as (key: string) => string}
            />
          )}

          {/* Script display area - using ScriptRenderer component */}
          {script && <A4LayoutGuide language={language} previewFrameRef={a4PreviewFrameRef} />}
          {script && (
            <ScriptRendererErrorBoundary
              resetKey={originalJson}
              fallback={
                <Paper sx={{ p: 4, textAlign: 'center', backgroundColor: 'rgba(255, 255, 255, 0.9)' }}>
                  <Typography color="error">
                    {siteText('scriptPreviewFailed')}
                  </Typography>
                </Paper>
              }
            >
              <ScriptRenderer
                script={script}
                theme={theme}
                readOnly={false}
                onReorderCharacters={handleReorderCharacters}
                onUpdateCharacter={handleUpdateCharacter}
                onEditCharacter={handleEditCharacter}
                onDeleteCharacter={handleRemoveCharacter}
                onReplaceCharacter={handleReplaceCharacter}
                onAddCustomCharacter={handleAddCustomCharacter}
                onEditTeamTitle={handleEditTeamTitle}
                onTitleEdit={handleTitleEdit}
                onEditNightOrderTitle={handleEditNightOrderTitle}
                onSecondPageTitleEdit={handleSecondPageTitleEdit}
                onSpecialRuleEdit={handleSpecialRuleEdit}
                onSpecialRuleDelete={handleSpecialRuleDelete}
                onAddSpecialRule={handleOpenAddSpecialRule}
                onNightOrderReorder={handleNightOrderReorder}
                onOpenTowerImageDialog={handleOpenTowerImageDialog}
                onEditFooterComponent={setEditingFooter}
                onEditExplanation={handleEditExplanation}
              />
            </ScriptRendererErrorBoundary>
          )}

          {/* Empty state prompt */}
          {!script && (
            <Paper
              sx={{
                p: { xs: 4, sm: 6, md: 8 },
                textAlign: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
              }}
            >
              <Typography
                variant="h5"
                sx={{
                  color: '#666',
                  fontSize: { xs: '1.1rem', sm: '1.3rem', md: '1.5rem' },
                }}
              >
                {t('app.emptyState')}
              </Typography>
            </Paper>
          )}
          <Box component="nav" aria-label={editorCopy?.resources ?? (language === 'cn' ? '剧本资源' : 'Script resources')}
            sx={{
              py: 2, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', columnGap: 2.5,
              fontSize: '0.875rem', '@media print': { display: 'none' },
              '& a': { display: 'inline-flex', alignItems: 'center', minHeight: 40, color: '#465F4C', textUnderlineOffset: '3px' },
            }}>
            <a href="/scripts/">{editorCopy?.directory ?? (language === 'cn' ? '浏览剧本目录' : language === 'es' ? 'Directorio de guiones' : 'Browse the script directory')}</a>
            {language === 'cn' ? <>
              <a href="/examples/zh-cn/" target="_blank" rel="noopener">A4 打印样张</a>
              <a href="/docs/zh-cn/homebrew/" target="_blank" rel="noopener">自制角色与相克</a>
              <a href="/docs/zh-cn/translate-script/" target="_blank" rel="noopener">英文剧本汉化</a>
            </> : language === 'es' ? <>
              <a href="/examples/es/" target="_blank" rel="noopener">Ejemplo en A4</a>
              <a href="/docs/es/homebrew/" target="_blank" rel="noopener">Personajes propios</a>
              <a href="/docs/es/translate-script/" target="_blank" rel="noopener">Traducir un guion</a>
            </> : language === 'en' && <>
              <a href="/examples/" target="_blank" rel="noopener">Sample A4 PDF</a>
              <a href="/docs/homebrew/" target="_blank" rel="noopener">Homebrew icons and jinxes</a>
              <a href="/docs/translate-script/" target="_blank" rel="noopener">Translate a script</a>
            </>}
          </Box>
        </Container >
      </Box >

      {shareDialogOpen && (
        <ShareDialog
          key="share-dialog"
          open={shareDialogOpen}
          onClose={handleCloseShareDialog}
          script={script}
          originalJson={originalJson}
          normalizedJson={normalizedJson}
        />
      )}

      {editDialogOpen && (
        <CharacterEditDialog
          key="edit-dialog"
          open={editDialogOpen}
          character={editingCharacter}
          onClose={handleCloseEditDialog}
          onSave={handleUpdateCharacter}
          onJinxVersionChange={handleJinxVersionChange}
        />
      )}

      {libraryCardOpen && (
        <CharacterLibraryCard
          key="library-card"
          open={libraryCardOpen}
          onClose={() => {
            setLibraryCardOpen(false);
            setReplacingCharacter(null);
            setLibraryPosition(undefined);
          }}
          onAddCharacter={handleAddCharacter}
          onRemoveCharacter={handleRemoveCharacter}
          selectedCharacters={script?.all || []}
          initialTeam={replacingCharacter?.team}
          position={libraryPosition}
        />
      )}

      {/* Floating add button */}
      <FloatingAddButton
        key="floating-add-button"
        onClick={() => setLibraryCardOpen(!libraryCardOpen)}
        show={!!script || !!originalJson} // Show when script exists or JSON input is present
      />

      {uiSettingsOpen && (
        <UISettingsDrawer
          key="ui-settings"
          open={uiSettingsOpen}
          onClose={handleCloseUISettings}
          onOpenTowerImageDialog={() => handleOpenTowerImageDialog(1)}
        />
      )}

      <TowerImageDialog
        key="tower-image"
        open={towerImageDialogOpen}
        onClose={handleCloseTowerImageDialog}
        script={script}
        page={footerPage}
        onAddExplanation={handleOpenExplanation}
        onEdit={setEditingFooter}
        onEditExplanation={(value, layout) => setEditingExplanation({ value, layout, language })}
      />

      {editingFooter && <FooterComponentDialog key={editingFooter.id} item={editingFooter} onClose={() => setEditingFooter(null)}
        onSave={(item) => scriptStore.setFooterComponents((scriptStore.script?.footerComponents || []).map(old => old.id === item.id ? item : old))} />}

      {editingExplanation && <ExplanationEditorDialog key={`${editingExplanation.layout.id}-${editingExplanation.language}`}
        value={editingExplanation.value} onClose={() => setEditingExplanation(null)} onSave={(value) => {
          const components = scriptStore.script?.footerComponents || [];
          const singlePage = !uiConfigStore.config.enableTwoPageMode && editingExplanation.layout.page === 1;
          const parts = singlePage ? splitExplanationDocument(value) : null;
          const originalParts = singlePage ? splitExplanationDocument(editingExplanation.value) : null;
          const pages: (1 | 2)[] = singlePage && (parts?.[2].nodes.length || originalParts?.[2].nodes.length) ? [1, 2] : [editingExplanation.layout.page];
          const nextComponents = [...components];
          for (const page of pages) {
            const index = nextComponents.findIndex(item => item.type === 'stateLayout' && item.page === page);
            const existing = index >= 0 ? nextComponents[index] : undefined;
            const base: FooterComponent = page === editingExplanation.layout.page ? editingExplanation.layout
              : { id: `state-layout-${page}`, type: 'stateLayout', page, x: 0, y: 0, width: DEFAULT_EXPLANATION_WIDTH };
            const next: FooterComponent = { ...base, ...existing, hidden: false,
              richTextDocuments: { ...(existing?.defaultContent || base.defaultContent ? defaultExplanationDocuments() : undefined),
                ...(page === editingExplanation.layout.page ? editingExplanation.defaults : undefined),
                ...existing?.richTextDocuments, [editingExplanation.language]: parts ? parts[page] : value } };
            if (index >= 0) nextComponents[index] = next; else nextComponents.push(next);
          }
          scriptStore.setFooterComponents(nextComponents);
          setEditingExplanation(null);
        }} />}

      <TeamTitleEditor ref={teamTitleEditorRef} />

      {nightOrderTitleEdit && <Dialog open onClose={() => setNightOrderTitleEdit(null)} fullWidth maxWidth="xs">
        <DialogTitle>{t('ui.edit')} · {nightOrderTitleEdit.side === 'first' ? t('firstNight') : t('otherNight')}</DialogTitle>
        <DialogContent dividers><TextField autoFocus fullWidth label={nightOrderTitleEdit.side === 'first' ? t('firstNight') : t('otherNight')} value={nightOrderTitleEdit.text}
          onChange={event => setNightOrderTitleEdit({ ...nightOrderTitleEdit, text: event.target.value })} /></DialogContent>
        <DialogActions><Button onClick={() => setNightOrderTitleEdit(null)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={() => { scriptStore.updateTitleInfo(nightOrderTitleEdit.side === 'first'
            ? { sideFirstNightTitle: nightOrderTitleEdit.text.trim() } : { sideOtherNightTitle: nightOrderTitleEdit.text.trim() });
          setNightOrderTitleEdit(null); }}>{t('common.save')}</Button></DialogActions>
      </Dialog>}

      {titleEditState.open && (
        <TitleEditDialog
          key="title-edit"
          open={titleEditState.open}
          isMainTitle={titleEditState.mode === 'main'}
          title={
            titleEditState.mode === 'main'
              ? script?.title || ''
              : titleEditState.mode === 'firstNight'
              ? script?.storytellerFirstNight || ''
              : script?.storytellerOtherNight || ''
          }
          titleImage={
            titleEditState.mode === 'main'
              ? script?.titleImage
              : titleEditState.mode === 'firstNight'
              ? script?.storytellerFirstNightTitleImage
              : script?.storytellerOtherNightTitleImage
          }
          titleImageSize={
            titleEditState.mode === 'main'
              ? script?.titleImageSize
              : titleEditState.mode === 'firstNight'
              ? script?.storytellerFirstNightTitleImageSize
              : script?.storytellerOtherNightTitleImageSize
          }
          useTitleImage={
            titleEditState.mode === 'main'
              ? script?.useTitleImage
              : titleEditState.mode === 'firstNight'
              ? script?.useStorytellerFirstNightTitleImage
              : script?.useStorytellerOtherNightTitleImage
          }
          showTitleFlourish={script?.showTitleFlourish}
          titleFlourishScale={script?.titleFlourishScale}
          author={script?.author || ''}
          playerCount={script?.playerCount || ''}
          textAlignment={(script as any)?.textAlignment || 'center'}
          authorAlignment={script?.authorAlignment}
          defaultAuthorAlignment={script?.specialRules?.length || (!isMobileLayout && uiConfigStore.config.normalHeaderStyle === 'reference') || uiConfigStore.config.legacyCenteredAuthorLineTargets?.includes(isMobileLayout ? 'authorLineMobile' : 'authorLine') ? 'center' : 'right'}
          onClose={() =>
            setTitleEditState({ open: false, mode: null })
          }
            onSave={(data) => {
            if (titleEditState.mode === 'main') {
              scriptStore.updateTitleInfo({
                title: data.title,
                titleImage: data.titleImage,
                titleImageSize: data.titleImageSize,
                useTitleImage: data.useTitleImage,
                showTitleFlourish: data.showTitleFlourish,
                titleFlourishScale: data.titleFlourishScale,
                author: data.author,
                playerCount: data.playerCount,
                textAlignment: data.textAlignment,
                authorAlignment: data.authorAlignment,
              });
            }

            if (titleEditState.mode === 'firstNight') {
              scriptStore.updateTitleInfo({
                storytellerFirstNight: data.title,
                storytellerFirstNightTitleImage: data.titleImage,
                storytellerFirstNightTitleImageSize: data.titleImageSize,
                useStorytellerFirstNightTitleImage: data.useTitleImage,
              });
            }

            if (titleEditState.mode === 'otherNight') {
              scriptStore.updateTitleInfo({
                storytellerOtherNight: data.title,
                storytellerOtherNightTitleImage: data.titleImage,
                storytellerOtherNightTitleImageSize: data.titleImageSize,
                useStorytellerOtherNightTitleImage: data.useTitleImage,
              });
            }
          }}
        />
      )}

      {secondPageTitleEditDialogOpen && (
        <SecondPageTitleEditDialog
          key="second-page-title-edit"
          open={secondPageTitleEditDialogOpen}
          title={script?.secondPageTitleText || script?.title || ''}
          titleImage={script?.secondPageTitleImage}
          fontSize={script?.secondPageTitleFontSize}
          imageSize={script?.secondPageTitleImageSize}
          useImage={script?.useSecondPageTitleImage}
          defaultImageUrl={script?.titleImage}
          onClose={handleCloseSecondPageTitleEdit}
          onSave={handleSecondPageTitleSave}
        />
      )}

      {specialRuleEditDialogOpen && (
        <SpecialRuleEditDialog
          key="special-rule-edit"
          open={specialRuleEditDialogOpen}
          rule={editingSpecialRule}
          onClose={handleCloseSpecialRuleEdit}
          onSave={handleSpecialRuleSave}
        />
      )}

      {addCustomRuleDialogOpen && (
        <AddCustomRuleDialog
          key="add-custom-rule"
          open={addCustomRuleDialogOpen}
          onClose={handleCloseAddCustomRule}
          onAddRule={handleAddNewRule}
          initialType={addCustomRuleInitialType}
        />
      )}

      {aboutDialogOpen && (
        <AboutDialog
          key="about"
          open={aboutDialogOpen}
          onClose={handleCloseAboutDialog}
        />
      )}

      {customJinxDialogOpen && (
        <CustomJinxDialog
          key="custom-jinx"
          open={customJinxDialogOpen}
          onClose={handleCloseCustomJinx}
          onSave={(characterA, characterB, description) => {
            scriptStore.addCustomJinx(characterA, characterB, description);
            setCustomJinxDialogOpen(false);
          }}
          characters={script?.all || []}
        />
      )}



      {exportMode && (
        <ImageExportDialog open onClose={handleCloseExportImage} language={language} scriptTitle={script?.title || 'script'} initialMode={exportMode} sourceFrame={a4PreviewFrameRef.current} />
      )}

      {unlockModeDialogOpen && (
        <UnlockModeDialog
          key="unlock-mode"
          open={unlockModeDialogOpen}
          onClose={() => {
            setUnlockModeDialogOpen(false);
            setPendingEditCharacter(null);
          }}
          onConfirm={handleUnlockAndEdit}
          t={t as (key: string) => string}
        />
      )}
      {/* AI Agent */}
      <AgentFAB />
    </ThemeProvider >
    </AppErrorBoundary>
  );
});

export default App;
