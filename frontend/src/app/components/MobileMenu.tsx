import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { Menu, X } from "lucide-react";

interface MobileMenuProps {
  items: { label: string; active: boolean; onSelect: () => void }[];
}

/** Navigation for phones. Place it inside a sticky header: the list opens right under it. */
export function MobileMenu({ items }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="md:hidden">
      <button
        onClick={() => setOpen(!open)}
        aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
        aria-expanded={open}
        className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-600 hover:bg-gray-100"
      >
        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {open && (
        <>
          <div className="fixed inset-x-0 top-16 bottom-0 bg-black/20" onClick={() => setOpen(false)} />
          <nav className="absolute inset-x-0 top-full bg-white border-t border-gray-100 shadow-lg px-4 pb-4 pt-2 flex flex-col gap-1">
            {items.map((item) => (
              <button
                key={item.label}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className={`px-4 py-3 rounded-xl text-sm text-right transition-all duration-200 ${
                  item.active ? "bg-[#e35654]/10 text-[#e35654]" : "text-gray-600 hover:bg-gray-100"
                }`}
                style={{ fontWeight: item.active ? 600 : 400 }}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
