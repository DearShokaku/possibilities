
import React, { useEffect, useRef, useCallback } from 'react';
import * as echarts from 'echarts';

interface EChartsChartProps {
  option: echarts.EChartsOption;
  style?: React.CSSProperties;
  className?: string;
  theme?: string;
  notMerge?: boolean;
  lazyUpdate?: boolean;
}

const EChartsChart: React.FC<EChartsChartProps> = ({
  option,
  style = { height: '400px', width: '100%' },
  className = '',
  theme,
  notMerge = false,
  lazyUpdate = true
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);
  const resizeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 防抖的 resize 函数
  const debouncedResize = useCallback(() => {
    if (resizeTimeoutRef.current) {
      clearTimeout(resizeTimeoutRef.current);
    }
    resizeTimeoutRef.current = setTimeout(() => {
      chartInstanceRef.current?.resize();
    }, 100);
  }, []);

  // 初始化图表
  useEffect(() => {
    if (!chartRef.current) return;

    // 创建图表实例
    chartInstanceRef.current = echarts.init(chartRef.current, theme);

    // 窗口大小变化时重新调整图表（带防抖）
    window.addEventListener('resize', debouncedResize);

    // 清理函数
    return () => {
      window.removeEventListener('resize', debouncedResize);
      if (resizeTimeoutRef.current) {
        clearTimeout(resizeTimeoutRef.current);
      }
      chartInstanceRef.current?.dispose();
      chartInstanceRef.current = null;
    };
  }, [theme, debouncedResize]);

  // 更新图表配置 - 仅调用 setOption，不调用 resize
  // resize 只在窗口大小实际变化时需要
  useEffect(() => {
    if (!chartInstanceRef.current || !option) return;

    chartInstanceRef.current.setOption(option, {
      notMerge,
      lazyUpdate
    });
  }, [option, notMerge, lazyUpdate]);

  return (
    <div
      ref={chartRef}
      style={style}
      className={`echarts-chart ${className}`}
    />
  );
};

export default EChartsChart;

