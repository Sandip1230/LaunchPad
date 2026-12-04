const SIZES = {
  sm: { count: 4, width: 'w-[3px]', height: 'h-4', gap: 'gap-[2.5px]' },
  md: { count: 5, width: 'w-1', height: 'h-7', gap: 'gap-1' },
  lg: { count: 5, width: 'w-1.5', height: 'h-10', gap: 'gap-1.5' },
};

export default function LoadingPillars({
  size = 'md',
  label = '',
  inline = false,
  className = '',
}) {
  const spec = SIZES[size] || SIZES.md;
  const pillars = (
    <span className={`loading-pillars ${spec.gap}`} aria-hidden="true">
      {Array.from({ length: spec.count }, (_, index) => (
        <span
          key={index}
          className={`loading-pillar ${spec.width} ${spec.height}`}
        />
      ))}
    </span>
  );

  if (inline) {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        {pillars}
        {label ? <span>{label}</span> : null}
      </span>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${className}`}
      role="status"
      aria-live="polite"
    >
      {pillars}
      {label ? <span className="text-sm text-steel-300">{label}</span> : null}
    </div>
  );
}
