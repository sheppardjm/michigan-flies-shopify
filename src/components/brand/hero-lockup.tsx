import { OxbowBadge } from "./oxbow";

/** The name over the valley photograph: the Oxbow badge at hero scale, the name in wide capitals, and the line beneath. */
export function HeroLockup() {
  return (
    <div className="hero-lockup">
      <OxbowBadge className="hero-lockup-mark" />
      <h1 className="wordmark hero-lockup-name">Michigan Flies</h1>
      <p className="hero-lockup-line">Hand-tied for Michigan rivers. The fish have the final say.</p>
    </div>
  );
}
