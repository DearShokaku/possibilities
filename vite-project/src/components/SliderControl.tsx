
import React from 'react';

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  unit?: string;
  description?: string;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
  unit = '',
  description
}) => {
  // 计算百分比用于滑块进度显示
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="slider-control">
      <div className="slider-header">
        <label className="slider-label">{label}</label>
        <div className="slider-value">
          {value.toFixed(step < 1 ? 2 : 0)}
          {unit && <span className="slider-unit">{unit}</span>}
        </div>
      </div>
      
      <div className="slider-container">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="slider-input"
          style={{
            background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${percentage}%, var(--border) ${percentage}%, var(--border) 100%)`
          }}
        />
      </div>
      
      <div className="slider-range">
        <span className="slider-min">{min.toFixed(step < 1 ? 2 : 0)}</span>
        <span className="slider-max">{max.toFixed(step < 1 ? 2 : 0)}</span>
      </div>
      
      {description && (
        <p className="slider-description">{description}</p>
      )}
    </div>
  );
};

export default SliderControl;

