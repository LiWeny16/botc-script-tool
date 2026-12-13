import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { scriptStore } from '../stores/ScriptStore';
import { useTranslation } from '../utils/i18n';

export interface TeamTitleEditorHandle {
  open: (team: string, title: string, hasCustomTitle: boolean) => void;
}

interface EditState {
  team: string;
  initialTitle: string;
  title: string;
  hasCustomTitle: boolean;
}

/** A single dialog host keeps transient editing state outside the script preview. */
const TeamTitleEditor = forwardRef<TeamTitleEditorHandle>((_, ref) => {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<EditState | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    open: (team, title, hasCustomTitle) => setEditing({ team, initialTitle: title, title, hasCustomTitle }),
  }), []);

  const save = () => {
    if (!editing) return;
    if (editing.title !== editing.initialTitle) scriptStore.setTeamTitle(editing.team, editing.title);
    setEditing(null);
  };

  const reset = () => {
    if (!editing) return;
    if (editing.hasCustomTitle) scriptStore.setTeamTitle(editing.team, '');
    setEditing(null);
  };

  return <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="xs"
    slotProps={{ transition: { onEntered: () => { inputRef.current?.focus(); inputRef.current?.select(); } } }}>
    <DialogTitle>{t('teamTitle.edit')}</DialogTitle>
    <DialogContent>
      <TextField
        autoFocus
        fullWidth
        inputRef={inputRef}
        label={t('teamTitle.label')}
        helperText={t('teamTitle.hint')}
        value={editing?.title ?? ''}
        onChange={(event) => setEditing(current => current && { ...current, title: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.stopPropagation();
            save();
          }
        }}
        sx={{ mt: 1 }}
      />
    </DialogContent>
    <DialogActions sx={{ flexWrap: 'wrap' }}>
      <Button onClick={reset} disabled={!editing?.hasCustomTitle} sx={{ mr: 'auto' }}>{t('teamTitle.reset')}</Button>
      <Button onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
      <Button variant="contained" onClick={save}>{t('common.save')}</Button>
    </DialogActions>
  </Dialog>;
});

export default TeamTitleEditor;
