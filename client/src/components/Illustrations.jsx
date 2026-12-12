// Minimalist inline SVG illustrations tailored to ClubFlow's blue-slate SaaS theme.

export function BrandMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="var(--color-primary)" />
      <path
        d="M8.5 14.2C8.5 11.3 10.8 9 13.7 9H19.5V12H13.7C12.5 12 11.5 13 11.5 14.2C11.5 15.4 12.5 16.4 13.7 16.4H17.5V19.4H13.7C10.8 19.4 8.5 17.1 8.5 14.2Z"
        fill="var(--color-surface)"
      />
      <circle cx="18.2" cy="17.9" r="1.8" fill="var(--color-sky)" />
    </svg>
  )
}

export function HeroRecruitmentIllustration() {
  return (
    <svg viewBox="0 0 380 250" fill="none" aria-hidden="true">
      <rect
        x="8"
        y="10"
        width="364"
        height="230"
        rx="18"
        fill="var(--art-f8fafc)"
        stroke="var(--status-neutral-border)"
        strokeWidth="1.5"
      />
      {/* Background subtle grid dots */}
      <circle cx="38" cy="36" r="3" fill="var(--color-border)" />
      <circle cx="52" cy="36" r="3" fill="var(--color-border)" />
      <circle cx="66" cy="36" r="3" fill="var(--color-border)" />

      {/* Left card: Campaign & positions */}
      <rect
        x="26"
        y="54"
        width="166"
        height="162"
        rx="12"
        fill="var(--color-surface)"
        stroke="var(--color-border)"
        strokeWidth="1.2"
      />
      <rect x="40" y="68" width="64" height="16" rx="8" fill="var(--status-success-bg)" />
      <rect x="48" y="74" width="48" height="4" rx="2" fill="var(--status-success-text)" />
      <rect x="40" y="96" width="122" height="10" rx="4" fill="var(--color-text)" />
      <rect x="40" y="114" width="96" height="6" rx="3" fill="var(--art-94a3b8)" />
      {/* 3 mini position rows */}
      <rect x="40" y="134" width="138" height="20" rx="6" fill="var(--status-neutral-bg)" />
      <circle cx="52" cy="144" r="4" fill="var(--color-primary)" />
      <rect x="62" y="141" width="68" height="6" rx="3" fill="var(--status-neutral-text)" />

      <rect x="40" y="160" width="138" height="20" rx="6" fill="var(--status-neutral-bg)" />
      <circle cx="52" cy="170" r="4" fill="var(--color-art)" />
      <rect x="62" y="167" width="82" height="6" rx="3" fill="var(--status-neutral-text)" />

      <rect
        x="40"
        y="186"
        width="138"
        height="20"
        rx="6"
        fill="var(--color-primary-soft)"
        stroke="var(--color-primary-border)"
      />
      <circle cx="52" cy="196" r="4" fill="var(--color-primary)" />
      <rect x="62" y="193" width="58" height="6" rx="3" fill="var(--status-info-text)" />

      {/* Right top card: Interview schedule slot */}
      <rect
        x="208"
        y="54"
        width="146"
        height="84"
        rx="12"
        fill="var(--color-surface)"
        stroke="var(--color-border)"
        strokeWidth="1.2"
      />
      <rect x="222" y="68" width="54" height="6" rx="3" fill="var(--color-primary)" />
      <rect x="222" y="82" width="108" height="8" rx="4" fill="var(--color-text)" />
      <rect x="222" y="98" width="76" height="6" rx="3" fill="var(--art-94a3b8)" />
      <rect x="222" y="112" width="60" height="14" rx="7" fill="var(--status-info-bg)" />
      <rect x="232" y="117" width="40" height="4" rx="2" fill="var(--status-info-text)" />

      {/* Right bottom card: Confirmed / Decision */}
      <rect x="208" y="150" width="146" height="66" rx="12" fill="var(--color-primary)" />
      <circle cx="232" cy="183" r="13" fill="var(--color-surface)" fillOpacity="0.18" />
      <path
        d="M226 183L230 187L238 179"
        stroke="var(--color-surface)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="254" y="172" width="76" height="8" rx="4" fill="var(--color-surface)" />
      <rect x="254" y="187" width="52" height="5" rx="2.5" fill="var(--color-primary-border)" />
    </svg>
  )
}

export function AuthPortalIllustration() {
  return (
    <svg viewBox="0 0 320 200" fill="none" aria-hidden="true">
      <rect
        x="6"
        y="8"
        width="308"
        height="184"
        rx="16"
        fill="var(--color-surface)"
        stroke="var(--status-info-bg)"
        strokeWidth="1.5"
      />
      {/* Top node: Executive */}
      <rect
        x="24"
        y="28"
        width="272"
        height="42"
        rx="10"
        fill="var(--color-primary-soft)"
        stroke="var(--color-primary-border)"
      />
      <circle cx="46" cy="49" r="10" fill="var(--color-primary)" />
      <rect x="66" y="42" width="84" height="7" rx="3.5" fill="var(--art-1e3a8a)" />
      <rect x="66" y="54" width="136" height="5" rx="2.5" fill="var(--color-border-strong)" />
      {/* Middle node: Applicant */}
      <rect
        x="24"
        y="80"
        width="272"
        height="42"
        rx="10"
        fill="var(--art-f8fafc)"
        stroke="var(--status-neutral-border)"
      />
      <circle cx="46" cy="101" r="10" fill="var(--art-16a34a)" />
      <rect x="66" y="94" width="76" height="7" rx="3.5" fill="var(--color-text)" />
      <rect x="66" y="106" width="152" height="5" rx="2.5" fill="var(--color-border-strong)" />
      {/* Bottom node: Interviewer */}
      <rect
        x="24"
        y="132"
        width="272"
        height="42"
        rx="10"
        fill="var(--art-f8fafc)"
        stroke="var(--status-neutral-border)"
      />
      <circle cx="46" cy="153" r="10" fill="var(--art-0284c7)" />
      <rect x="66" y="146" width="90" height="7" rx="3.5" fill="var(--color-text)" />
      <rect x="66" y="158" width="124" height="5" rx="2.5" fill="var(--color-border-strong)" />
    </svg>
  )
}

export function EmptyTrayIllustration() {
  return (
    <svg width="72" height="56" viewBox="0 0 72 56" fill="none" aria-hidden="true">
      <rect
        x="8"
        y="10"
        width="56"
        height="38"
        rx="10"
        fill="var(--color-primary-soft)"
        stroke="var(--color-primary-border)"
        strokeWidth="1.5"
      />
      <path
        d="M18 32H27L30 37H42L45 32H54"
        stroke="var(--color-primary)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="22" y="18" width="28" height="4" rx="2" fill="var(--color-sky)" />
      <rect x="26" y="25" width="20" height="3.5" rx="1.75" fill="var(--color-primary-border)" />
    </svg>
  )
}

function Student({ longHair, shirt }) {
  return (
    <g>
      {longHair && <path fill="var(--color-ink)" d="M-33 32Q-43 -37 1 -37T37 32Z" />}
      <path d="M-52 61Q-51 23 0 19Q51 23 52 61Z" fill={shirt} />
      <path d="M-10 11V26Q0 42 10 26V11" fill="var(--art-skin)" />
      <ellipse rx="23" ry="28" fill="var(--art-skin)" />
      <path
        d={
          longHair
            ? 'M-25 5Q-33 -35 1 -34Q33 -32 24 6L9 -19Q-6 -4 -25 5'
            : 'M-24 5Q-36 -19 -23 -28Q-17 -39 3 -34Q34 -38 25 -10L22 4L15 -13Q-6 -3 -19 -12Z'
        }
        fill="var(--color-ink)"
      />
      <g stroke="var(--color-ink)" strokeWidth="2.4" fill="none" strokeLinecap="round">
        <path d="M-9 3v2M9 3v2M-5 13Q0 17 5 13" />
      </g>
    </g>
  )
}
export function CommunityArt() {
  return (
    <svg viewBox="0 0 440 264" fill="none" aria-hidden="true">
      <ellipse cx="218" cy="138" rx="189" ry="108" fill="var(--color-primary-border)" />
      <path
        d="M24 174C3 77 369 4 396 85S155 269 45 207"
        stroke="var(--color-art)"
        strokeWidth="2"
        strokeDasharray="6 7"
      />
      <g transform="translate(50 63) rotate(-10 76 85)">
        <rect width="150" height="179" rx="18" fill="var(--color-primary)" />
        <rect x="12" y="12" width="126" height="112" rx="11" fill="var(--color-primary-soft)" />
        <g transform="translate(75 63)">
          <Student shirt="var(--color-art)" />
        </g>
        <path d="M24 143H115M24 158H80" stroke="white" strokeWidth="7" strokeLinecap="round" />
      </g>
      <g transform="translate(192 19) rotate(7 88 105)">
        <rect x="4" y="9" width="176" height="210" rx="20" fill="var(--color-primary)" opacity=".15" />
        <rect width="176" height="210" rx="20" fill="white" stroke="var(--color-sky)" strokeWidth="2" />
        <rect x="14" y="14" width="148" height="138" rx="12" fill="var(--color-primary-soft)" />
        <g transform="translate(88 79) scale(1.18)">
          <Student longHair shirt="var(--color-ink)" />
        </g>
        <path d="M26 171H140M26 188H96" stroke="var(--color-sky)" strokeWidth="8" strokeLinecap="round" />
      </g>
      <circle cx="352" cy="199" r="36" fill="var(--color-primary)" stroke="white" strokeWidth="6" />
      <path d="M337 199L347 209L368 187" stroke="white" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M117 17L122 31L137 36L122 41L117 56L112 41L97 36L112 31Z M405 95L409 106L420 110L409 114L405 125L401 114L390 110L401 106Z"
        fill="var(--color-art)"
      />
    </svg>
  )
}
const icons = {
  campaign: 'M5 3h14v18H5z M9 8h6M9 12h6M9 16h4',
  'interview-setup': 'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
  applications: 'M3 5h7l2 3h9v12H3z M8 14h8',
  schedule: 'M3 5h18v16H3z M3 10h18M8 3v4m8-4v4M8 14h2m4 0h2M8 17h2',
  confirm: 'M3 5h18v16H3z M3 10h18M8 3v4m8-4v4M8 15l3 3 5-5',
  results: 'M12 3l3 6 6 1-4.5 4.5 1 6L12 18l-5.5 2.5 1-6L3 10l6-1z',
  notifications: 'M5 15V9a7 7 0 0 1 14 0v6l2 3H3zM10 21h4',
}
export function WorkflowIcon({ path }) {
  return (
    <svg className="workflow-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={icons[path.split('/').pop()] || icons.schedule}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
export function WorkspaceArt({ kind }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 260 145" fill="none">
      <ellipse cx="130" cy="77" rx="110" ry="59" fill="var(--color-primary-border)" />
      <g transform="rotate(-7 140 75)">
        <rect x="68" y="16" width="144" height="117" rx="14" fill="var(--color-sky)" />
        <rect
          x="57"
          y="10"
          width="144"
          height="117"
          rx="14"
          fill="white"
          stroke="var(--color-primary)"
          strokeWidth="2"
        />
        {kind === 'calendar' ? (
          <>
            <path d="M58 42h142M90 6v14m78-14v14" stroke="var(--color-primary)" strokeWidth="7" strokeLinecap="round" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect
                key={i}
                x={74 + (i % 4) * 29}
                y={55 + Math.floor(i / 4) * 28}
                width="20"
                height="19"
                rx="4"
                fill={i === 2 ? 'var(--color-primary)' : 'var(--color-primary-border)'}
              />
            ))}
          </>
        ) : (
          <>
            <path d="M81 34h55" stroke="var(--color-primary)" strokeWidth="9" strokeLinecap="round" />
            {[58, 80, 102].map((y) => (
              <g key={y} transform={`translate(80 ${y})`}>
                <path d="M0 0l4 4 8-9" stroke="var(--color-primary)" strokeWidth="3" />
                <path d="M25 0h64" stroke="var(--color-sky)" strokeWidth="7" strokeLinecap="round" />
              </g>
            ))}
          </>
        )}
      </g>
      <circle cx="193" cy="100" r="26" fill="var(--color-primary)" stroke="white" strokeWidth="4" />
      <path d="M182 100l8 8 15-17" stroke="white" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}
