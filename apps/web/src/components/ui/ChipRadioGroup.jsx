import { FIELD_LABEL_CLASS_NAME } from './fieldClassName.js';

export function ChipRadioGroup({ legend, legendHidden = false, name, value, options, onChange }) {
  return (
    <fieldset>
      <legend className={legendHidden ? 'sr-only' : FIELD_LABEL_CLASS_NAME}>{legend}</legend>
      <div className="-mx-1 flex gap-2 overflow-x-auto p-1 sm:flex-wrap sm:overflow-visible">
        {options.map((option) => (
          <label key={option.value} className="relative shrink-0">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-surface py-1.5 pr-4 pl-1.5 text-sm font-semibold whitespace-nowrap text-foreground transition-colors duration-150 peer-checked:border-primary peer-checked:bg-chip peer-checked:text-chip-foreground peer-checked:ring-1 peer-checked:ring-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary hover:bg-border/60 peer-checked:hover:bg-chip">
              {option.leading && <span aria-hidden="true">{option.leading}</span>}
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
