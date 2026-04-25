
import React, { useState, useEffect, useRef, useCallback } from 'react';

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  unit?: string;
  description?: string;
  debounceMs?: number;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value: externalValue,
  min,
  max,
  step,
  onChange,
  unit = '',
  description,
  debounceMs = 50
}) => {
  // 本地状态用于滑块的即时显示（视图状态）
  const [localValue, setLocalValue] = useState<number>(externalValue);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isDraggingRef = useRef<boolean>(false);

  // 当外部值变化且不在拖动中时，同步本地状态
  useEffect(() => {
    if (!isDraggingRef.current) {
      setLocalValue(externalValue);
    }
  }, [externalValue]);

  // 防抖的 onChange 调用
  const debouncedOnChange = useCallback(
    (newValue: number) => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }

      if (debounceMs <= 0) {
        onChange(newValue);
      } else {
        debounceTimeoutRef.current = setTimeout(() => {
          onChange(newValue);
        }, debounceMs);
      }
    },
    [onChange, debounceMs]
  );

  // 处理滑块输入（拖动过程中）
  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = parseFloat(e.target.value);
      isDraggingRef.current = true;
      
      // 立即更新本地状态用于 UI 显示
      setLocalValue(newValue);
      
      // 防抖调用 onChange 用于计算
      debouncedOnChange(newValue);
    },
    [debouncedOnChange]
  );

  // 处理滑块松开（拖动结束）
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = parseFloat(e.target.value);
      isDraggingRef.current = false;
      
      // 拖动结束时立即触发 onChange，确保最终值同步
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      onChange(newValue);
    },
    [onChange]
  );

  // 清理防抖定时器
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  // 计算百分比用于滑块进度显示
  const percentage = ((localValue - min) / (max - min)) * 100;

  return (
    <div className="slider-control">
      <div className="slider-header">
        <label className="slider-label">{label}</label>
        <div className="slider-value">
          {localValue.toFixed(step < 1 ? 2 : 0)}
          {unit && <span className="slider-unit">{unit}</span>}
        </div>
      </div>
      
      <div className="slider-container">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={localValue}
          onInput={handleInput}
          onChange={handleChange}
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

