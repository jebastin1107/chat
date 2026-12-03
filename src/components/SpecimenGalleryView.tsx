import { useState } from 'react';
import { Leaf, Microscope } from 'lucide-react';
import { SPECIMEN_SAMPLES, type SpecimenSample } from '../data/agriReferenceData';

interface SpecimenGalleryViewProps {
  onInspectSpecimen: (specimen: SpecimenSample) => void;
}

function SpecimenCardImage({ specimen }: { specimen: SpecimenSample }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-[#E8EDE5] text-[#45594D] p-6 text-center">
        <Leaf className="h-8 w-8 mb-2" aria-hidden="true" />
        <span className="text-sm font-medium">{specimen.name}</span>
      </div>
    );
  }

  return (
    <img
      src={specimen.imagePath}
      alt={`${specimen.name} (${specimen.crop})`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="aspect-[4/3] w-full object-cover"
    />
  );
}

export function SpecimenGalleryView({ onInspectSpecimen }: SpecimenGalleryViewProps) {
  return (
    <section aria-labelledby="specimen-heading" className="mx-auto max-w-[1380px] px-4 sm:px-6 py-8">
      <div className="border-b border-[#DCE2D7] pb-6">
        <h1
          id="specimen-heading"
          className="font-display text-2xl font-bold tracking-tight text-[#1C2621]"
        >
          Botanical Reference Specimens
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#55625A]">
          Select any reference specimen below to attach its leaf photograph directly into the Diagnostic Chat and test infection detection versus nutrient chlorosis analysis.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        {SPECIMEN_SAMPLES.map((specimen) => (
          <article
            key={specimen.id}
            className="flex flex-col overflow-hidden rounded-xl border border-[#DCE2D7] bg-white"
          >
            <div className="overflow-hidden bg-[#E8EDE5]">
              <SpecimenCardImage specimen={specimen} />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="text-xs text-[#55625A]">
                {specimen.crop} · {specimen.category}
              </div>
              <h2 className="mt-1 font-display text-lg font-semibold text-[#1C2621]">
                {specimen.name}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#55625A]">
                {specimen.observations}
              </p>
              <button
                type="button"
                onClick={() => onInspectSpecimen(specimen)}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#174E38] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#123E2C] whitespace-nowrap"
              >
                <Microscope className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Inspect in Diagnostic Chat</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
