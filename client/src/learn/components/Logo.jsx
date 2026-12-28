/**
 * ==========================================================
 * Logo.jsx
 * ----------------------------------------------------------
 * Reusable Lumenre brand logo component.
 *
 * Features:
 * - Displays the Lumenre SVG logo.
 * - Supports configurable logo dimensions.
 * - Optionally displays the Lumenre wordmark.
 * - Provides a fallback icon if the logo fails to load.
 * - Supports additional CSS classes for layout customization.
 * ==========================================================
 */

import { useState } from 'react';
import Icon from './Icon';

/**
 * Logo configuration
 */
const LOGO_IMAGE = '/logo.svg';
const SHOW_WORDMARK = true;
const FALLBACK_ICON = 'bookOpen';

/**
 * Default logo dimensions in pixels.
 * A compact size keeps the logo proportional to the wordmark.
 */
const DEFAULT_LOGO_SIZE = 20;

/**
 * Logo component
 *
 * @param {number} size - Logo width and height in pixels.
 * @param {boolean} withWord - Whether to display the wordmark.
 * @param {string} className - Additional CSS classes.
 */
export default function Logo({
  size = DEFAULT_LOGO_SIZE,
  withWord = true,
  className = '',
}) {
  const [imageError, setImageError] = useState(false);

  const showWordmark = withWord && SHOW_WORDMARK;

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${className}`}
    >
      {/* Logo image or fallback icon */}
      {imageError ? (
        <span
          className="grid shrink-0 place-items-center rounded-lg bg-brand text-brand-fg"
          style={{
            width: size,
            height: size,
          }}
          aria-hidden="true"
        >
          <Icon
            name={FALLBACK_ICON}
            size={Math.round(size * 0.58)}
            strokeWidth={2.1}
          />
        </span>
      ) : (
        <img
          src={LOGO_IMAGE}
          alt={showWordmark ? '' : 'Lumenre'}
          aria-hidden={showWordmark ? true : undefined}
          onError={() => setImageError(true)}
          style={{
            width: size,
            height: size,
          }}
          className="shrink-0 object-contain select-none"
          draggable={false}
        />
      )}

      {/* Brand name */}
      {showWordmark && (
        <span className="font-display text-[1.15rem] font-semibold tracking-tight text-ink">
          Lumenre
        </span>
      )}
    </span>
  );
}