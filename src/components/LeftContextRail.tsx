import { useState } from 'react';
import { ArrowUpRight, Leaf, Sprout } from 'lucide-react';
import {
  QUICK_FERTILIZER_PROMPTS,
  SPECIMEN_SAMPLES,
  type SpecimenSample,
} from '../data/agriReferenceData';

interface LeftContextRailProps {
  onSelectPrompt: (prompt: string) => void;
  onSelectSpecimen: (specimen: SpecimenSample) => void;
  disabled?: boolean;
}

function SpecimenThumb({ specimen }: { specimen: SpecimenSample }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#E8EDE5] text-[#45594D] p-2 text-center">
        <Leaf className="h-5 w-5 mb-1" aria-hidden="true" />
        <span className="text-[11px] font-medium leading-tight">{specimen.name}</span>
      </div>
    );
  }

  return (
    <img
      src={specimen.imagePath}
      alt={specimen.name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

export function LeftContextRail({
  onSelectPrompt,
  onSelectSpecimen,
  disabled,
}: LeftContextRailProps) {
  return (
    <aside
      aria-label="Agronomy shortcuts and test specimens"
      className="w-full lg:w-80 shrink-0 flex flex-col gap-4"
    >
      <section className="rounded-xl border border-[#DCE2D7] bg-white p-4">
        <h2 className="font-display text-sm font-semibold text-[#1C2621]">
          Consultation Scope
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#55625A]">
          Dedicated strictly to crop fertilizer programs, nutrient deficiency checks, and plant infection screening from uploaded photos.
        </p>
        <div className="mt-3 border-t border-[#EDF0EA] pt-2.5 flex flex-col gap-1.5 text-xs text-[#2B3B33]">
          <div className="flex items-start gap-2">
            <Sprout className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#174E38]" aria-hidden="true" />
            <span>NPK ratios, soil pH, foliar &amp; organic feeding</span>
          </div>
          <div className="flex items-start gap-2">
            <Leaf className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#174E38]" aria-hidden="true" />
            <span>Fungal, bacterial, viral &amp; pest photo diagnosis</span>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#DCE2D7] bg-white p-4">
        <h2 className="font-display text-sm font-semibold text-[#1C2621]">
          Fertilizer Quick Prompts
        </h2>
        <div className="mt-2 flex flex-col divide-y divide-[#EDF0EA]">
          {QUICK_FERTILIZER_PROMPTS.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectPrompt(item.prompt)}
              className="group flex items-center justify-between gap-3 py-2 text-left transition-colors hover:text-[#174E38] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174E38]"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#1C2621] group-hover:text-[#174E38] truncate">
                  {item.label}
                </div>
                <div className="text-[11px] text-[#55625A]">{item.topic}</div>
              </div>
              <ArrowUpRight
                className="h-3.5 w-3.5 shrink-0 text-[#7A877F] group-hover:text-[#174E38]"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[#DCE2D7] bg-white p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-[#1C2621]">
            Sample Leaf Specimens
          </h2>
          <span className="text-[11px] text-[#55625A]">Click to attach</span>
        </div>
        <div className="mt-2.5 flex flex-col gap-2">
          {SPECIMEN_SAMPLES.map((specimen) => (
            <button
              key={specimen.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectSpecimen(specimen)}
              className="group flex items-center gap-3 rounded-lg border border-[#E5EAE1] bg-[#FAFBF9] p-1.5 text-left transition-colors hover:border-[#174E38]/40 hover:bg-[#F3F6F1] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174E38]"
            >
              <div className="h-12 w-14 shrink-0 overflow-hidden rounded-md bg-[#E8EDE5]">
                <SpecimenThumb specimen={specimen} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-[#1C2621] group-hover:text-[#174E38] truncate">
                  {specimen.name}
                </div>
                <div className="mt-0.5 text-[11px] text-[#55625A] truncate">
                  {specimen.crop} · {specimen.category}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
}
