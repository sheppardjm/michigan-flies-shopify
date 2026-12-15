import { TroutLogo } from "./trout-logo";

/** The name over the valley photograph: the flat trout at hero scale, the name in wide capitals, and the line beneath. */
export function HeroLockup() {
  return (
    <div className="hero-lockup">
      <TroutLogo className="hero-lockup-mark" priority />
      <h1 className="wordmark hero-lockup-name">Michigan Flies</h1>
      <p className="hero-lockup-line">Scientifically selected and hand-tied for Great Lakes State rivers</p>
    </div>
  );
}
