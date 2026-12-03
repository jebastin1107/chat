import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import {
  NPK_REFERENCE_ROWS,
  type FertilizerReferenceItem,
} from '../data/agriReferenceData';

interface NpkReferenceViewProps {
  onAskInChat: (prompt: string) => void;
}

const CATEGORIES: Array<'All' | FertilizerReferenceItem['category']> = [
  'All',
  'Vegetables',
  'Cereals',
  'Orchard & Citrus',
];

export function NpkReferenceView({ onAskInChat }: NpkReferenceViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | FertilizerReferenceItem['category']>('All');

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NPK_REFERENCE_ROWS.filter((row) => {
      if (category !== 'All' && row.category !== category) return false;
      if (!q) return true;
      return (
        row.crop.toLowerCase().includes(q) ||
        row.stage.toLowerCase().includes(q) ||
        row.npkRatio.toLowerCase().includes(q) ||
        row.keyNutrient.toLowerCase().includes(q) ||
        row.deficiencySign.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  return (
    <section aria-labelledby="npk-ref-heading" className="mx-auto max-w-[1380px] px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE2D7] pb-6">
        <div>
          <h1
            id="npk-ref-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#1C2621]"
          >
            Crop Fertilizer &amp; Deficiency Reference
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#55625A]">
            Baseline NPK ratios, secondary nutrient pairings, and visual deficiency indicators across common field and orchard crops.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A877F]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter crop, NPK, or symptom..."
              aria-label="Filter fertilizer reference table"
              className="w-64 rounded-lg border border-[#DCE2D7] bg-white py-2 pl-9 pr-3 text-sm text-[#1C2621] placeholder:text-[#7A877F] focus:border-[#174E38] focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="Crop category filter"
            className="flex items-center gap-1 rounded-lg bg-[#EAEFEA] p-1"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-white text-[#143D2B] shadow-xs font-semibold'
                      : 'text-[#55625A] hover:text-[#1C2621]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-[#DCE2D7] bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5EAE1] bg-[#F8FAF7] text-xs font-semibold text-[#55625A]">
              <th className="px-4 py-3">Crop</th>
              <th className="px-4 py-3">Growth Stage</th>
              <th className="px-4 py-3">NPK Ratio</th>
              <th className="px-4 py-3">Secondary Focus</th>
              <th className="px-4 py-3">Target Rate</th>
              <th className="px-4 py-3">Deficiency Indicator</th>
              <th className="px-4 py-3 text-right">Consultation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF0EA]">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#55625A]">
                  No crop entries match &ldquo;{search}&rdquo;. Try clearing your filter or ask the Diagnostic Chat directly.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-[#FAFBF9]">
                  <td className="px-4 py-3.5 font-semibold text-[#1C2621]">
                    <div>{row.crop}</div>
                    <div className="text-[11px] font-normal text-[#55625A]">{row.category}</div>
                  </td>
                  <td className="px-4 py-3.5 text-[#2B3B33]">{row.stage}</td>
                  <td className="px-4 py-3.5 font-mono text-xs font-medium text-[#143D2B] tabular-nums">
                    {row.npkRatio}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#2B3B33]">{row.keyNutrient}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-[#55625A] tabular-nums">
                    {row.ratePerHectare}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#55625A]">{row.deficiencySign}</td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onAskInChat(row.promptTemplate)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DCE2D7] bg-white px-3 py-1.5 text-xs font-semibold text-[#174E38] transition-colors hover:border-[#174E38] hover:bg-[#174E38]/5 whitespace-nowrap shrink-0"
                    >
                      <span>Ask Advisor</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
