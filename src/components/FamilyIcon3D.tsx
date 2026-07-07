// Premium 3D family icon — matches MediScanix design system (teal/blue gradient).
// Uses inline SVG so it inherits size classes and stays crisp at any DPR.
interface Props {
  className?: string;
}

const FamilyIcon3D = ({ className = "w-4 h-4" }: Props) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="fam3d-a" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="hsl(var(--primary))" />
        <stop offset="100%" stopColor="hsl(var(--accent))" />
      </linearGradient>
      <radialGradient id="fam3d-hl" cx="0.3" cy="0.25" r="0.7">
        <stop offset="0%" stopColor="white" stopOpacity="0.55" />
        <stop offset="70%" stopColor="white" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Parent 1 */}
    <circle cx="7" cy="7" r="2.6" fill="url(#fam3d-a)" />
    <circle cx="7" cy="7" r="2.6" fill="url(#fam3d-hl)" />
    <path d="M2.5 16c0-2.4 2-4 4.5-4s4.5 1.6 4.5 4v1.5h-9V16z" fill="url(#fam3d-a)" />
    {/* Parent 2 */}
    <circle cx="17" cy="7" r="2.6" fill="url(#fam3d-a)" />
    <circle cx="17" cy="7" r="2.6" fill="url(#fam3d-hl)" />
    <path d="M12.5 16c0-2.4 2-4 4.5-4s4.5 1.6 4.5 4v1.5h-9V16z" fill="url(#fam3d-a)" />
    {/* Child (front) */}
    <circle cx="12" cy="13.2" r="1.9" fill="url(#fam3d-a)" />
    <circle cx="12" cy="13.2" r="1.9" fill="url(#fam3d-hl)" />
    <path d="M8.5 20.5c0-1.9 1.6-3.2 3.5-3.2s3.5 1.3 3.5 3.2v.5h-7v-.5z" fill="url(#fam3d-a)" />
  </svg>
);

export default FamilyIcon3D;
