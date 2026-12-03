import { Plus } from 'lucide-react';

export type ActiveTab = 'chat' | 'npk' | 'specimens';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onNewConsultation: () => void;
}

export function TopBar({ activeTab, onSelectTab, onNewConsultation }: TopBarProps) {
  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'chat', label: 'Diagnostic Chat' },
    { id: 'npk', label: 'NPK Reference' },
    { id: 'specimens', label: 'Specimen Samples' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE2D7] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-8 px-4 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('chat');
          }}
          className="font-display text-xl font-bold tracking-tight text-[#143D2B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#174E38]"
        >
          VerdantLab
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#174E38] ${
                  active
                    ? 'text-[#143D2B] font-semibold'
                    : 'text-[#55625A] hover:text-[#1C2621]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-[#174E38]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewConsultation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#174E38] px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#123E2C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174E38]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Consultation</span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden border-t border-[#E6EBE2] px-4 py-1.5 gap-2 overflow-x-auto"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#174E38]/10 text-[#143D2B] font-semibold'
                  : 'text-[#55625A] hover:text-[#1C2621]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
