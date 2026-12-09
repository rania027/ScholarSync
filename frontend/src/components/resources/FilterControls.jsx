import React from 'react';
import { RESOURCE_CATEGORIES, RESOURCE_SEMESTERS } from '../../services/resourcesService';
import SearchBar from './SearchBar';

export default function FilterControls({
  search,
  subject,
  semester,
  category,
  subjects = [],
  semesters = [],
  totalCount = 0,
  onSearchChange,
  onSubjectChange,
  onSemesterChange,
  onCategoryChange,
  onClearFilters,
}) {
  const semesterOptions = semesters.length > 0 ? semesters : RESOURCE_SEMESTERS;
  const hasActiveFilters =
    Boolean(search.trim()) || subject !== 'all' || semester !== 'all' || category !== 'all';

  return (
    <section
      aria-label="Search and filter resources"
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-sm">
        <div className="md:col-span-5">
          <SearchBar
            value={search}
            onChange={onSearchChange}
            placeholder="Search by title, subject, or keyword..."
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={subject}
            onChange={(e) => onSubjectChange(e.target.value)}
            aria-label="Filter by subject"
            className="w-full px-3 py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-primary-lavender"
          >
            <option value="all">All Subjects</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={semester}
            onChange={(e) => onSemesterChange(e.target.value)}
            aria-label="Filter by semester"
            className="w-full px-3 py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-primary-lavender"
          >
            <option value="all">All Semesters</option>
            {semesterOptions.map((sem) => (
              <option key={sem} value={sem}>
                {sem}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Filter by resource type"
            className="w-full px-3 py-2.5 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-primary-lavender"
          >
            <option value="all">All Types</option>
            {RESOURCE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Quick Chips + Clear Filters + Count */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {['all', ...RESOURCE_CATEGORIES].map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`px-3 py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {cat === 'all' ? 'All' : cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-gutter-md">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="font-label text-label-md text-light-primary hover:text-primary-lavender transition-colors duration-state-change"
            >
              Clear filters
            </button>
          )}
          <span className="text-body-sm text-light-on-surface-variant tabular-nums">
            Showing {totalCount} {totalCount === 1 ? 'resource' : 'resources'}
          </span>
        </div>
      </div>
    </section>
  );
}
