import { useEffect, useRef } from 'react';
import Icon from './Icon';

/*
  Smooth height-animating region (no measuring, no layout jank): it transitions
  `grid-template-rows` between 0fr and 1fr. Closed content is removed from the
  tab order and from screen readers via the `inert` DOM property.
*/
export function Collapse({ open, children, id, className = '' }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.inert = !open; }, [open]);
  return (
    <div ref={ref} id={id} className={`disclosure ${open ? 'open' : ''} ${className}`} aria-hidden={!open}>
      <div className="disclosure-inner">{children}</div>
    </div>
  );
}

// Rotating chevron used by every disclosure header.
export function Chevron({ open, className = '', size = 20 }) {
  return (
    <Icon name="chevD" size={size} className={`shrink-0 transition-transform duration-300 ease-smooth ${open ? 'rotate-180' : ''} ${className}`} />
  );
}
