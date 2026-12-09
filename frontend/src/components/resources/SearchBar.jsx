import React from 'react';

export default function SearchBar({
  value,
  onChange,
  placeholder = 'Search by title or subject...',
  ariaLabel = 'Search library',
}) {
  return (
    <div className="relative flex items-center w-full">
      <span
        aria-hidden="true"
        className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
      >
        search
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full pl-10 pr-3.5 py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-primary-lavender focus:bg-light-surface-container-lowest"
      />
    </div>
  );
}
