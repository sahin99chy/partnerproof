/*
  PartnerProof mark: a newsletter issue with a highlighted sponsor slot,
  stamped with a proof check. The slot block is the placement; the ochre
  check breaking the page edge is the verification stamp. No shield.
*/
export function LogoMark({ size = 34, tone = "color", title = "PartnerProof logo" }) {
  const dark = tone === "dark";
  const mono = tone === "mono";
  const page = mono ? "currentColor" : dark ? "#ffffff" : "#171a14";
  const paper = mono ? "transparent" : dark ? "#171a14" : "#ffffff";
  const slot = mono ? "currentColor" : "#1a6338";
  const check = mono ? "currentColor" : "#c47b16";
  const line = mono ? "currentColor" : dark ? "#171a14" : "#dfe4df";
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title} focusable="false">
      <title>{title}</title>
      {/* issue page, slightly offset shadow edge */}
      <rect x="10" y="6" width="38" height="50" fill={page} />
      <rect x="14" y="10" width="30" height="42" fill={paper} />
      {/* masthead + copy lines */}
      <rect x="19" y="15" width="16" height="4" fill={mono ? page : dark ? "#171a14" : "#171a14"} />
      <rect x="19" y="23" width="20" height="2.6" fill={line} />
      <rect x="19" y="28" width="15" height="2.6" fill={line} />
      {/* highlighted sponsor placement slot */}
      <rect x="19" y="34" width="20" height="9" fill={slot} />
      <rect x="22" y="37.2" width="9" height="2.6" fill={dark && !mono ? "#ffffff" : "#ffffff"} opacity={mono ? 0 : 1} />
      <rect x="19" y="46" width="12" height="2.6" fill={line} />
      {/* proof stamp check breaking the page edge */}
      <path d="M34 44 L43 53 L59 32" fill="none" stroke={check} strokeWidth="7" strokeLinecap="square" strokeLinejoin="miter" />
      <path d="M34 44 L43 53 L59 32" fill="none" stroke={mono ? "transparent" : dark ? "#171a14" : "#ffffff"} strokeWidth="1.6" strokeLinecap="square" opacity="0.35" />
    </svg>
  );
}

export default function Logo({ tone = "color", compact = false, markSize = 36 }) {
  return (
    <span className={`logo-lockup logo-${tone}${compact ? " logo-compact" : ""}`}>
      <LogoMark size={markSize} tone={tone} />
      <span className="logo-words">
        <span className="logo-name">Partner<em>Proof</em></span>
        {!compact && <small>Sponsor ops desk</small>}
      </span>
    </span>
  );
}
