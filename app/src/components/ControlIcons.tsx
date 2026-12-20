import type { ReactNode } from "react";

/**
 * Inline stroke icons for player controls. Every icon is aria-hidden: the
 * visible text (or an aria-label) remains the accessible name, so icons add
 * scannability without changing button semantics.
 */
type IconProps = { className?: string };

function Icon({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >{children}</svg>
  );
}

export function PlayIcon(props: IconProps) {
  return <Icon {...props}><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" /></Icon>;
}

export function PauseIcon(props: IconProps) {
  return <Icon {...props}><path d="M8 5v14M16 5v14" /></Icon>;
}

export function StopIcon(props: IconProps) {
  return <Icon {...props}><rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" stroke="none" /></Icon>;
}

export function ReplayIcon(props: IconProps) {
  return <Icon {...props}><path d="M4 12a8 8 0 1 0 2.3-5.6" /><path d="M4 4v5h5" /></Icon>;
}

export function BookIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 7c-1.6-1.3-3.7-1.8-6.5-1.6-.3 0-.5.3-.5.6v11.6c0 .3.2.6.5.6 2.7-.2 4.8.3 6.5 1.6" />
      <path d="M12 7c1.6-1.3 3.7-1.8 6.5-1.6.3 0 .5.3.5.6v11.6c0 .3-.2.6-.5.6-2.7-.2-4.8.3-6.5 1.6" />
      <path d="M12 7v12.8" />
    </Icon>
  );
}

export function SkipBackIcon(props: IconProps) {
  return <Icon {...props}><path d="M18 6v12L9 12z" fill="currentColor" stroke="none" /><path d="M6 6v12" /></Icon>;
}

export function SkipForwardIcon(props: IconProps) {
  return <Icon {...props}><path d="M6 6v12l9-6z" fill="currentColor" stroke="none" /><path d="M18 6v12" /></Icon>;
}

export function ChevronLeftIcon(props: IconProps) {
  return <Icon {...props}><path d="M15 5l-7 7 7 7" /></Icon>;
}

export function ChevronRightIcon(props: IconProps) {
  return <Icon {...props}><path d="M9 5l7 7-7 7" /></Icon>;
}

export function ChevronUpIcon(props: IconProps) {
  return <Icon {...props}><path d="M5 15l7-7 7 7" /></Icon>;
}

export function ChevronDownIcon(props: IconProps) {
  return <Icon {...props}><path d="M5 9l7 7 7-7" /></Icon>;
}

export function ShuffleIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M16 4h4v4" /><path d="M4 20L20 4" /><path d="M16 20h4v-4" /><path d="M4 4l5 5" /><path d="M15 15l5 5" />
    </Icon>
  );
}

export function SequentialIcon(props: IconProps) {
  return <Icon {...props}><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none" /><circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none" /></Icon>;
}
