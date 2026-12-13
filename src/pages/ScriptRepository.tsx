import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Pagination, Select,
} from '@mui/material';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Info, Search, SearchX, UserRound, Users, X } from 'lucide-react';
import { CatalogCover } from '../components/CatalogCover';
import { usePendingResource } from '../components/ResourceProgress';
import { CatalogDataSource, CatalogNotice } from '../components/CatalogNotice';
import DocsButton from '../components/DocsButton';
import LanguageSwitcher from '../components/LanguageSwitcher';
import {
  categories, fallbackCatalog, getCatalog, indexCatalog, searchCatalog,
  type Catalog, type CatalogRow, type Category,
} from '../data/utils/catalog';
import { useTranslation, type TranslationKey } from '../utils/i18n';
import { trackOpenRepo } from '../utils/analytics';
import './ScriptRepository.css';

const labels: Record<Category, TranslationKey> = {
  all: 'site.catalog.all', official: 'repo.categoryOfficial',
  official_mix: 'repo.categoryOfficialMix', custom: 'repo.categoryCustom',
};
const sizes = [12, 24, 48];
let lastView: { key: string; scrollY: number } | undefined;

function Source({ item }: { item: CatalogRow }) {
  const { t } = useTranslation();
  const label = item.sourceUnverified ? t('site.catalog.archive') : item.sourceName;
  return (
    <a className="catalog-source" href={item.sourceUrl} target="_blank" rel="noopener noreferrer"
      title={item.sourceUnverified ? t('site.catalog.unverified') : item.sourceUrl}>
      <span>{t('site.catalog.source')} · {label}</span><ArrowUpRight size={14} aria-hidden />
    </a>
  );
}

function previewProps(item: CatalogRow, params: URLSearchParams) {
  const preview = new URLSearchParams(params);
  preview.set('json', item.jsonUrl);
  const { name, nameEn, author, sourceName, sourceUrl, sourceUnverified, referenceAuthor } = item;
  return {
    to: '/repo/preview?' + preview,
    state: { fromCatalog: true, credit: { name, nameEn, author, sourceName, sourceUrl, sourceUnverified, referenceAuthor } },
  };
}

function ScriptInfo({ item, params, close }: { item: CatalogRow; params: URLSearchParams; close: () => void }) {
  const { t } = useTranslation();
  return (
    <Dialog open onClose={close} maxWidth="sm" fullWidth aria-labelledby="catalog-dialog-title"
      slotProps={{ paper: { sx: { borderRadius: '12px', background: '#fcfcfc', m: 2, width: 'calc(100% - 32px)' } } }}>
      <DialogTitle id="catalog-dialog-title" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        fontSize: 20, fontWeight: 700, gap: 2, overflowWrap: 'anywhere' }}>
        {item.title}
        <IconButton onClick={close} aria-label={t('common.close')}><X size={20} /></IconButton>
      </DialogTitle>
      <DialogContent dividers className="catalog-info">
        <CatalogCover key={item.id} script={item} eager />
        <p>{t('repo.author')} · <strong>{item.author}</strong></p>
        <Source item={item} />
        <CatalogDataSource url={item.jsonUrl} />
        {item.referenceAuthor && <p className="catalog-note">{t('site.catalog.reference').replace('{author}', item.referenceAuthor)}</p>}
        {item.sourceUnverified && <p className="catalog-note">{t('site.catalog.unverified')}</p>}
        {item.description && <p className="catalog-description">{item.description}</p>}
        {!!item.roleLabels.length && (
          <>
            <h3>{t(item.roles ? 'site.catalog.characters' : 'site.catalog.featured')}</h3>
            <ul>{item.roleLabels.map((name, i) => <li key={i}>{name}</li>)}</ul>
          </>
        )}
        {item.jsonUrl.startsWith('https://') && <p className="catalog-note">{t('site.catalog.fetch')}</p>}
        <CatalogNotice name={item.title} sourceUrl={item.sourceUrl} />
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1, p: 2, '& a': { textTransform: 'none', minHeight: 40 } }}>
        <Button href={item.sourceUrl} target="_blank" rel="noopener noreferrer" endIcon={<ArrowUpRight size={16} />}>
          {t('site.catalog.original')}
        </Button>
        {item.jsonUrl && <Button component={Link} {...previewProps(item, params)} variant="contained" disableElevation
          sx={{ bgcolor: '#245344', '&:hover': { bgcolor: '#183b32' } }}>{t('site.catalog.preview')}</Button>}
      </DialogActions>
    </Dialog>
  );
}

export default function ScriptRepository() {
  const { t, language } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { key } = useLocation();
  const currentParams = new URLSearchParams(params);
  currentParams.set('lang', language);
  const [catalog, setCatalog] = useState<Catalog>();
  usePendingResource('page', !catalog);
  const [attempt, setAttempt] = useState(0);
  const [detail, setDetail] = useState<string>();
  const top = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const category = categories.find(key => key === params.get('category')) ?? 'all';
  const query = params.get('q') ?? '';
  const size = sizes.find(value => value === Number(params.get('size'))) ?? sizes[0];
  useEffect(() => { trackOpenRepo(); }, []);
  // Wait for the real grid before restoring the row that opened the preview.
  useLayoutEffect(() => {
    if (!catalog) return;
    if (lastView?.key === key) window.scrollTo(0, lastView.scrollY);
    return () => { lastView = { key, scrollY: window.scrollY }; };
  }, [catalog, key]);
  useEffect(() => {
    let active = true;
    getCatalog().then(data => { if (active) setCatalog(data); })
      .catch(() => { if (active) setCatalog(fallbackCatalog); });
    return () => { active = false; };
  }, [attempt]);

  const rows = useMemo(() => catalog
    ? indexCatalog(catalog, language, t('customJinx.official'), t('repo.unknownAuthor')) : [], [catalog, language, t]);
  const matches = useMemo(() => searchCatalog(rows, query), [rows, query]);
  const filtered = category === 'all' ? matches : matches.filter(item => item.category === category);
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const page = Math.max(1, Math.min(pages, Math.trunc(Number(params.get('page'))) || 1));
  const offset = (page - 1) * size;
  const selected = detail && rows.find(item => item.id === detail);

  function change(values: Record<string, string>, replace = false) {
    const next = new URLSearchParams(currentParams);
    next.delete('page');
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace, preventScrollReset: true });
  }

  function goToPage(n: number) {
    if (n === page) return;
    change({ page: n > 1 ? String(n) : '' });
    top.current?.scrollIntoView({ block: 'start' });
  }
  const perPage = (count: number) => t('site.catalog.perPage').replace('{count}', String(count));

  return (
    <main className="catalog">
      <div className="catalog-inner">
        <nav className="catalog-nav">
          <Link to={'/?lang=' + language}><ArrowLeft size={17} />{t('repo.backToGenerator')}</Link>
          <div><DocsButton compact /><LanguageSwitcher /></div>
        </nav>
        <header className="catalog-header">
          <div>
            <h1>{t('repo.title')}</h1>
            <p>{t('repo.subtitle')}</p>
          </div>
          <div className="catalog-town" aria-hidden />
        </header>
        <CatalogNotice />
        <section className="catalog-tools" ref={top} aria-label={t('repo.title')}>
          <div className="catalog-categories">
            {categories.map(key => (
              <button key={key} type="button" aria-pressed={category === key}
                onClick={() => { if (category !== key) change({ category: key }); }}>
                {t(labels[key])}
                <span>{catalog ? key === 'all' ? matches.length : matches.filter(row => row.category === key).length : '–'}</span>
              </button>
            ))}
          </div>
          <div className="catalog-search">
            <Search size={18} aria-hidden />
            <input type="search" aria-label={t('site.catalog.search')} placeholder={t('site.catalog.search')}
              ref={input} value={query} maxLength={160} onChange={e => change({ q: e.target.value }, true)} />
            {query && <IconButton size="small" aria-label={t('site.catalog.clear')}
              onClick={() => { change({ q: '' }, true); input.current?.focus(); }}><X size={17} /></IconButton>}
          </div>
        </section>

        {catalog === fallbackCatalog &&
          <div className="catalog-warning" role="status">
            <Info size={16} /> {t('site.catalog.offline')}
            <Button onClick={() => { setCatalog(undefined); setAttempt(attempt + 1); }}>{t('site.catalog.retry')}</Button>
          </div>}
        <div className="catalog-results">
          <span role="status" aria-live="polite" aria-atomic="true">
            {!catalog ? t('common.loading') : filtered.length ? `${offset + 1}–${Math.min(offset + size, filtered.length)} / ${filtered.length}` : '0'}
          </span>
          <div className="catalog-page-controls">
            <Select size="small" variant="standard" disableUnderline value={size}
              inputProps={{ 'aria-label': perPage(size) }} renderValue={perPage}
              onChange={e => change({ size: String(e.target.value) })}>
              {sizes.map(count => <MenuItem key={count} value={count}>{count}</MenuItem>)}
            </Select>
            {pages > 1 && <>
              <IconButton size="small" disabled={page === 1} aria-label={t('site.catalog.previous')}
                onClick={() => goToPage(page - 1)}><ChevronLeft size={18} /></IconButton>
              <IconButton size="small" disabled={page === pages} aria-label={t('site.catalog.next')}
                onClick={() => goToPage(page + 1)}><ChevronRight size={18} /></IconButton>
            </>}
          </div>
        </div>

        <div className="catalog-grid" aria-busy={!catalog}>
          {!catalog && Array.from({ length: 8 }, (_, i) => <div key={i} aria-hidden className="catalog-loading" />)}
          {filtered.slice(offset, offset + size).map((item, i) => {
            const summary = item.description.trim() || item.roleLabels.slice(0, 4).join(' · ');
            return (
              <article key={item.id} className="catalog-card">
                <CatalogCover script={item} eager={i < 2} />
                <div className="catalog-card-body">
                  <div className="catalog-meta">
                    <span>{t(labels[item.category])}</span>
                    {!!item.roleCount && <span title={t('site.catalog.characters')}><Users size={14} aria-hidden />
                      {item.roleCount}<span className="catalog-sr">{t('site.catalog.characters')}</span></span>}
                  </div>
                  <h2 title={item.title}>
                    {item.jsonUrl
                      ? <Link {...previewProps(item, currentParams)}>{item.title}</Link>
                      : <a href={item.sourceUrl} rel="noopener noreferrer" target="_blank">{item.title}<ArrowUpRight size={16} /></a>}
                  </h2>
                  <div className="catalog-author" title={item.author}>
                    <UserRound size={14} aria-hidden /><span className="catalog-sr">{t('repo.author')}</span><span>{item.author}</span>
                  </div>
                  <p>{summary}</p>
                </div>
                <footer>
                  <Source item={item} />
                  <button type="button" aria-label={t('site.catalog.details') + ' · ' + item.title}
                    onClick={() => setDetail(item.id)}>
                    {t('site.catalog.details')}<ChevronRight size={15} />
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
        {catalog && !filtered.length && (
          <div className="catalog-empty">
            <SearchX size={35} />
            <h2>{t('repo.noResults')}</h2>
            <Button variant="outlined" sx={{ textTransform: 'none' }} onClick={() => change({ category: 'all', q: matches.length ? query : '' })}>
              {matches.length ? `${t('site.catalog.all')} (${matches.length})` : t('site.catalog.reset')}
            </Button>
          </div>
        )}
        {pages > 1 && <Pagination className="catalog-pages" count={pages} page={page} shape="rounded"
          aria-label={t('site.catalog.pagination')}
          getItemAriaLabel={(type, n) => type === 'next' ? t('site.catalog.next') : type === 'previous'
            ? t('site.catalog.previous') : t('site.catalog.page').replace('{count}', String(n))}
          onChange={(_, n) => goToPage(n)} />}
      </div>
      {selected && <ScriptInfo item={selected} params={currentParams} close={() => setDetail(undefined)} />}
    </main>
  );
}
