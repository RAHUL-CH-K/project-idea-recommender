export function BrandMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-violet-500/35 bg-violet-500/12 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M6.5 17.5V6.5H12.5C15.1 6.5 17 8.1 17 10.4C17 12.7 15.1 14.3 12.5 14.3H9.5V17.5H6.5Z"
          fill="#F8FAFC"
        />
        <circle cx="17.5" cy="17" r="2.2" fill="#8B5CF6" />
      </svg>
    </span>
  );
}

