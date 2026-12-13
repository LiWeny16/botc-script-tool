import React, { useState, useCallback } from 'react';
import { Box, Avatar } from '@mui/material';
import { IMAGE_PATH_MAP, getImagePath } from '../utils/imagePathMap';
import { displayArt, FullResolutionArt } from '../utils/displayArt';

interface CharacterImageProps {
  src: string;
  alt: string;
  sx?: any;
  component?: 'img' | 'avatar';
  fallbackSrc?: string;
  [key: string]: any; // 允许传递其他props
}

// Only recover known publisher icons after an error. Leave custom artwork alone.
const localIconNames = new Map(Object.keys(IMAGE_PATH_MAP)
  .filter(file => file.endsWith('.png'))
  .map(file => [file.replaceAll('_', '').toLowerCase(), file]));

const getBackupImageUrl = (originalUrl: string): string => {
  if (!/^https?:\/\//i.test(originalUrl)) return originalUrl;
  try {
    const url = new URL(originalUrl);
    const oss = url.hostname === 'oss.gstonegames.com' &&
      /^\/data_file\/clocktower\/(web\/icons|role_icon)\/[^/]+$/.test(url.pathname);
    const wiki = url.hostname === 'wiki.bloodontheclocktower.com' && url.pathname.startsWith('/images/');
    if (oss || wiki) {
      const key = url.pathname.split('/').pop()?.toLowerCase()
        .replace(/^\d+px-/, '').replace(/^icon_/, '').replaceAll('_', '');
      const file = key && localIconNames.get(key);
      if (file) return getImagePath(file);
    }
    
    // 检查是否是clocktower-wiki域名
    if (url.hostname === 'clocktower-wiki.gstonegames.com') {
      // 从路径中提取文件名
      const pathParts = url.pathname.split('/');
      let filename = pathParts[pathParts.length - 1];
      
      // 处理thumb路径的情况，如 /images/thumb/3/3d/Marionette.png/300px-Marionette.png
      if (pathParts.includes('thumb') && filename.includes('px-')) {
        // 提取原始文件名，去掉尺寸前缀
        const match = filename.match(/\d+px-(.+)/);
        if (match) {
          filename = match[1];
        }
      }
      
      // 去掉文件扩展名，转换为小写
      const nameWithoutExt = filename.replace(/\.[^/.]+$/, '').toLowerCase();
      
      // 生成oss备用链接
      return `https://oss.gstonegames.com/data_file/clocktower/web/icons/${nameWithoutExt}.png`;
    }
    
    return originalUrl;
  } catch {
    return originalUrl;
  }
};

export default function CharacterImage({ 
  src, 
  alt, 
  sx, 
  component = 'img',
  fallbackSrc,
  onLoad,
  onError,
  style,
  ...props 
}: CharacterImageProps) {
  const full = React.useContext(FullResolutionArt);
  const art = displayArt(src);
  const primary = !art ? src : full ? art.original : '/imgs/display/' + art.key + '.webp';
  const [failure, setFailure] = useState<{ primary: string; next: string }>();
  const currentSrc = failure?.primary === primary ? failure.next : primary;

  const handleError = useCallback((event: React.SyntheticEvent) => {
    if (art && currentSrc === primary && !full) {
      setFailure({ primary, next: art.original });
      return;
    }
    if (art && currentSrc === art.original && src !== art.original) {
      setFailure({ primary, next: src });
      return;
    }
    if (onError) return onError(event);
    const backup = currentSrc === src && !art ? getBackupImageUrl(src) : src;
    setFailure({ primary, next: backup !== src ? backup : fallbackSrc && currentSrc !== fallbackSrc ? fallbackSrc : '' });
  }, [art, currentSrc, full, primary, onError, src, fallbackSrc]);

  // The demon-information token is a real game symbol. Never use it to
  // represent missing art for a different character.
  if (!currentSrc && component === 'img') {
    const initials = (alt || '').match(/[\p{L}\p{N}]+/gu)?.slice(0, 2)
      .map(word => Array.from(word)[0]).join('').toUpperCase();
    return (
      <Box component="svg" viewBox="0 0 48 48" role="img" aria-label={alt} sx={sx}>
        <circle cx="24" cy="24" r="20" fill="#eee6d4" stroke="#937f5f" />
        <text x="24" y="30" textAnchor="middle" fontSize="17" fill="#504432">{initials || '?'}</text>
      </Box>
    );
  }

  if (component === 'avatar') {
    return (
      <Avatar
        src={currentSrc}
        alt={alt}
        sx={sx}
        style={style}
        onLoad={onLoad}
        onError={handleError}
        {...props}
      />
    );
  }

  return (
    <Box
      key={currentSrc}
      component="img"
      src={currentSrc}
      alt={alt}
      sx={sx}
      decoding="async"
      data-art-pending={!full && !currentSrc.startsWith('data:') ? '' : undefined}
      style={!full && art ? { ...style, '--art-thumb': 'url(data:image/webp;base64,' + art.blur + ')' } : style}
      onLoad={(event: React.SyntheticEvent<HTMLImageElement>) => {
        const image = event.currentTarget;
        if (image.hasAttribute('data-art-pending')) {
          const show = () => {
            image.removeAttribute('data-art-pending');
            if (window === window.top && image.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
              image.animate([{ filter: 'blur(3px)', opacity: 0.68 }, {}], { duration: 225, easing: 'ease-out' });
            }
          };
          if (image.decode) void image.decode().then(show, show);
          else show();
        }
        onLoad?.(event);
      }}
      onError={handleError}
      {...props}
    />
  );
}

// 导出备用链接生成函数，供其他地方使用
export { getBackupImageUrl };
