import { Sparkles, Trophy } from "lucide-react";

const ROLES = [
  { label: "المنظم", color: "#e35654", className: "lp-role-organizer", side: "right" },
  { label: "المشارك", color: "#0b8f63", className: "lp-role-participant", side: "left" },
  { label: "الراعي", color: "#b87400", className: "lp-role-sponsor", side: "right" },
  { label: "المحكّم", color: "#4f46e5", className: "lp-role-judge", side: "left" },
] as const;

export function LandingHero({ onStart }: { onStart: () => void }) {
  return (
    <section className="lp-hero">
      <div className="lp-hero-inner">
        <h1>
          مُمكّن
          <span>نبتكر لِنُمَكِّن</span>
        </h1>
        <p>منصة تدعم الابتكار عبر إدارة الهاكاثونات بطريقة مرنة وقابلة للتخصيص</p>
        <button onClick={onStart} className="lp-hero-button">
          ابدأ الآن
        </button>

        {/* Decorative cards and role pointers */}
        <div aria-hidden="true">
          <div className="lp-card lp-card-hackathon">
            <b>
              <i>
                <Trophy size={18} />
              </i>
              هاكاثون الابتكار
            </b>
            <div className="lp-chips">
              <span>مفتوح</span>
              <span>عن بُعد</span>
            </div>
          </div>

          <div className="lp-card lp-card-team">
            <b>
              <i>
                <Sparkles size={18} />
              </i>
              فريقك المثالي
            </b>
            <div className="lp-bar">
              <u />
            </div>
            <small>تطابق 95%</small>
          </div>

          {ROLES.map((role) => (
            <div
              key={role.label}
              className={`lp-role ${role.className} ${role.side === "right" ? "lp-point-right" : "lp-point-left"}`}
              style={{ "--c": role.color } as React.CSSProperties}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                style={{ transform: role.side === "right" ? undefined : "scaleX(-1)" }}
              >
                <path
                  d="M2 2l16 6.2-7 2.6L8.3 18z"
                  fill={role.color}
                  stroke="#fff"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
              <b>{role.label}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
