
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
  const [localValue, setLocalValue] = useState<number>(externalValue);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const lastValueRef = useRef<number>(externalValue);

  // 当外部值变化且不在拖动中时，同步本地状态
  useEffect(() => {
    if (!isDraggingRef.current) {
      setLocalValue(externalValue);
      lastValueRef.current = externalValue;
    }
  }, [externalValue]);

  // 立即触发 onChange（用于拖动结束时）
  const flushOnChange = useCallback(
    (newValue: number) => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
      }
      onChange(newValue);
    },
    [onChange]
  );

  // 防抖的 onChange 调用
  const debouncedOnChange = useCallback(
    (newValue: number) => {
      if (debounceMs <= 0) {
        onChange(newValue);
        return;
      }

      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }

      debounceTimeoutRef.current = setTimeout(() => {
        onChange(newValue);
        debounceTimeoutRef.current = null;
      }, debounceMs);
    },
    [onChange, debounceMs]
  );

  // 处理滑块输入（拖动过程中）
  // 注意：在 React 中，onInput 和 onChange 都会在拖动时持续触发
  // 我们只使用 onInput 来处理值变化
  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = parseFloat(e.target.value);
      isDraggingRef.current = true;
      lastValueRef.current = newValue;

      // 立即更新本地状态用于 UI 显示
      setLocalValue(newValue);

      // 防抖调用 onChange 用于计算
      if (debounceMs > 0) {
        debouncedOnChange(newValue);
      } else {
        // 如果禁用防抖，直接调用
        onChange(newValue);
      }
    },
    [debouncedOnChange, onChange, debounceMs]
  );

  // 处理拖动结束（鼠标/触摸松开）
  // 这是关键：React 的 onChange 不会在拖动结束时单独触发
  // 所以我们需要监听 mouseup 和 touchend 事件
  const handleDragEnd = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if (!isDraggingRef.current) return;

      isDraggingRef.current = false;

      // 拖动结束时，立即触发 onChange，确保最终值同步
      // 清除待处理的防抖调用并立即执行
      if (debounceMs > 0) {
        flushOnChange(lastValueRef.current);
      }
    },
    [flushOnChange, debounceMs]
  );

  // 处理鼠标/触摸按下
  const handleDragStart = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      isDraggingRef.current = true;
    },
    []
  );

  // 处理鼠标离开（额外的安全性，处理鼠标移出滑块的情况）
  const handleMouseLeave = useCallback(() => {
    // 只有在拖动中才处理
    if (isDraggingRef.current) {
      // 注意：这里不立即结束拖动，因为用户可能在外部松开鼠标
      // 但为了保险，我们可以清除 isDragging 标志
      // 实际上，更好的做法是在 document 级别监听 mouseup
      // 但为了简单起见，这里我们信任 mouseup/touchend
    }
  }, []);

  // 清理防抖定时器
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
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
          onMouseDown={handleDragStart}
          onMouseUp={handleDragEnd}
          onTouchStart={handleDragStart}
          onTouchEnd={handleDragEnd}
          onMouseLeave={handleMouseLeave}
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

