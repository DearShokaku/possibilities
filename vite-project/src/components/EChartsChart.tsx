
import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

interface EChartsChartProps {
  option: echarts.EChartsOption;
  style?: React.CSSProperties;
  className?: string;
  theme?: string;
}

const EChartsChart: React.FC<EChartsChartProps> = ({
  option,
  style = { height: '400px', width: '100%' },
  className = '',
  theme
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);

  // 初始化图表
  useEffect(() => {
    if (!chartRef.current) return;

    // 创建图表实例
    chartInstanceRef.current = echarts.init(chartRef.current, theme);

    // 窗口大小变化时重新调整图表
    const handleResize = () => {
      chartInstanceRef.current?.resize();
    };

    window.addEventListener('resize', handleResize);

    // 清理函数
    return () => {
      window.removeEventListener('resize', handleResize);
      chartInstanceRef.current?.dispose();
      chartInstanceRef.current = null;
    };
  }, [theme]);

  // 更新图表配置
  useEffect(() => {
    if (!chartInstanceRef.current || !option) return;

    // 设置图表选项
    chartInstanceRef.current.setOption(option, {
      notMerge: false,
      lazyUpdate: true
    });

    // 调整大小以确保图表正确显示
    chartInstanceRef.current.resize();
  }, [option]);

  return (
    <div
      ref={chartRef}
      style={style}
      className={`echarts-chart ${className}`}
    />
  );
};

export default EChartsChart;

