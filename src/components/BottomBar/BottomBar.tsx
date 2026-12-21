import { forwardRef, type ReactNode, type HTMLAttributes, type MouseEvent } from 'react';
import { useLabels } from '../../labels/context';
import { BOTTOM_BAR_LABELS } from '../../labels/base';
import './BottomBar.css';

export interface BottomBarItem {
  /** Icon (22 px, drawn with `currentColor`) */
  icon: ReactNode;
  /** Short label under the icon */
  label: string;
  /**
   * Link target. Without it the item is a button: a view switch within the page,
   * handled by `onSelect` (the active one gets `aria-current="true"`, not `"page"`).
   */
  href?: string;
  /** Marks the current section (or view) */
  active?: boolean;
  /** Stable key (defaults to href, then label); also tells the items apart in `onSelect` */
  id?: string;
}

export interface BottomBarProps extends Omit<HTMLAttributes<HTMLElement>, 'onSelect'> {
  /** Navigation items (4 fit comfortably at 390 px) */
  items: BottomBarItem[];
  /** Stick to the bottom of the scrolling viewport */
  sticky?: boolean;
  /** Accessible name of the bar (default `Hlavní navigace`; name a view switch e.g. `Zobrazení dat`). */
  'aria-label'?: string;
  /**
   * An item was chosen. Buttons (items without `href`) always call it. Links call it on a
   * plain click only (no modifier key, primary button), so opening in a new tab still works;
   * call `event.preventDefault()` to route in the application instead of following the link.
   */
  onSelect?: (item: BottomBarItem, event: MouseEvent<HTMLElement>) => void;
}

function isPlainClick(e: MouseEvent): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/**
 * Bottom navigation for phones (60 px, 44 px touch targets).
 * Hidden when the container is 768 px or wider: the wrapper is a size container,
 * so the bar also behaves in narrow embeds on a wide viewport.
 * Items are links (sections) or, without `href`, buttons (views of one page).
 */
export const BottomBar = forwardRef<HTMLElement, BottomBarProps>(
  ({ items, sticky = false, onSelect, className, 'aria-label': ariaLabel, ...props }, ref) => {
    const labels = useLabels('bottomBar', BOTTOM_BAR_LABELS);
    const classes = ['csk-bottom-bar', sticky && 'csk-bottom-bar--sticky', className]
      .filter(Boolean)
      .join(' ');

    return (
      <div className={`csk-bottom-bar-wrap${sticky ? ' csk-bottom-bar-wrap--sticky' : ''}`}>
        <nav ref={ref} className={classes} aria-label={ariaLabel ?? labels.navigation} {...props}>
          {items.map((item) => {
            const content = (
              <>
                <span className="csk-bottom-bar__icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="csk-bottom-bar__label">{item.label}</span>
              </>
            );
            const key = item.id ?? item.href ?? item.label;
            const active = item.active ? ' csk-bottom-bar__item--active' : '';
            if (item.href === undefined) {
              return (
                <button
                  key={key}
                  type="button"
                  className={`csk-bottom-bar__item csk-bottom-bar__item--button${active}`}
                  aria-current={item.active ? 'true' : undefined}
                  onClick={(e) => onSelect?.(item, e)}
                >
                  {content}
                </button>
              );
            }
            return (
              <a
                key={key}
                href={item.href}
                className={`csk-bottom-bar__item${active}`}
                aria-current={item.active ? 'page' : undefined}
                onClick={onSelect ? (e) => isPlainClick(e) && onSelect(item, e) : undefined}
              >
                {content}
              </a>
            );
          })}
        </nav>
      </div>
    );
  }
);

BottomBar.displayName = 'BottomBar';
