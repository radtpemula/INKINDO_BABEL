import React from "react";

export interface ToolbarButtonProps {
  readonly onClick: () => void;
  readonly isActive?: boolean;
  readonly disabled?: boolean;
  readonly title: string;
  readonly ariaLabel: string;
  readonly children: React.ReactNode;
}

export const ToolbarButton: React.FC<ToolbarButtonProps> = ({
  onClick,
  isActive = false,
  disabled = false,
  title,
  ariaLabel,
  children,
}) => {
  const isDisabled = Boolean(disabled);
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseDown={(e) => e.preventDefault()}
      disabled={isDisabled}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={isActive}
      className={`p-1.5 rounded-md text-xs font-medium flex items-center justify-center transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] ${
        isDisabled
          ? "opacity-35 cursor-not-allowed text-slate-400 bg-transparent"
          : isActive
          ? "bg-amber-100 text-[#D97706] border border-amber-300 font-semibold shadow-2xs"
          : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/80 border border-transparent"
      }`}
    >
      {children}
    </button>
  );
};

export const ToolbarDivider: React.FC = () => {
  return <div className="w-[1px] h-5 bg-slate-200 mx-0.5 shrink-0" aria-hidden="true" />;
};
