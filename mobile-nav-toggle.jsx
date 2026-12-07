import React from 'react';

export function MobileNavToggle({ open, onToggle }) {
  return (
    <button type="button" className="icon-btn mobile-nav-toggle" aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}
      aria-expanded={open} aria-controls="dashboardSidebar" onClick={onToggle}>
      <i className={open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars'} aria-hidden="true" />
    </button>
  );
}
