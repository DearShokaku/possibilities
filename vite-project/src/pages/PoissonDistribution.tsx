
import React, { useState, useMemo, useDeferredValue, useTransition } from 'react';
import * as echarts from 'echarts';
import { SliderControl, EChartsChart } from '../components';
import { generatePoissonData, calculateStatistics } from '../utils/probability';

const PoissonDistribution: React.FC = () => {
  // 状态管理
  const [lambda, setLambda] = useState<number>(3); // 泊松分布参数 λ
  const [isPending, startTransition] = useTransition();

  // 使用 useDeferredValue 延迟计算密集型操作
  // 这样滑块拖动时 UI 保持流畅，计算在后台进行
  const deferredLambda = useDeferredValue(lambda);

  // 计算数据 - 使用延迟值
  const chartData = useMemo(() => {
    return generatePoissonData(deferredLambda, 30);
  }, [deferredLambda]);

  const statistics = useMemo(() => {
    return calculateStatistics(chartData);
  }, [chartData]);

  // 准备 ECharts 配置
  const chartOption: echarts.EChartsOption = useMemo(() => {
    const xAxisData = chartData.map(item => item.x);
    const yAxisData = chartData.map(item => item.y);

    // 找到概率最高的点，用于高亮显示
    const maxProbIndex = yAxisData.indexOf(Math.max(...yAxisData));

    return {
      title: {
        text: '泊松分布概率质量函数',
        left: 'center',
        textStyle: {
          fontSize: 18,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        },
        formatter: (params: any) => {
          const data = params[0];
          return `事件发生次数: ${data.name}<br/>概率: ${(data.value * 100).toFixed(4)}%`;
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: xAxisData,
        name: '事件发生次数 (k)',
        nameLocation: 'middle',
        nameGap: 30,
        axisLabel: {
          interval: 0,
          rotate: 0
        }
      },
      yAxis: {
        type: 'value',
        name: '概率 P(X=k)',
        nameLocation: 'middle',
        nameGap: 50,
        axisLabel: {
          formatter: (value: number) => (value * 100).toFixed(1) + '%'
        }
      },
      series: [
        {
          name: '概率',
          type: 'bar',
          data: yAxisData.map((value, index) => ({
            value,
            itemStyle: {
              color: index === maxProbIndex ? '#aa3bff' : '#c084fc',
              opacity: index === maxProbIndex ? 1 : 0.7
            }
          })),
          barWidth: '60%',
          emphasis: {
            itemStyle: {
              color: '#7c3aed',
              opacity: 1
            }
          },
          markLine: {
            data: [
              {
                type: 'average',
                name: '平均值',
                lineStyle: {
                  color: '#ef4444',
                  type: 'dashed'
                },
                label: {
                  formatter: `均值: ${statistics.mean.toFixed(2)}`
                }
              }
            ]
          }
        }
      ]
    };
  }, [chartData, statistics]);

  // 累积分布函数图表配置
  const cdfChartOption: echarts.EChartsOption = useMemo(() => {
    // 计算累积分布
    let cumulative = 0;
    const cdfData = chartData.map(item => {
      cumulative += item.y;
      return {
        x: item.x,
        y: Math.min(cumulative, 1) // 确保不超过 1
      };
    });

    return {
      title: {
        text: '泊松分布累积分布函数',
        left: 'center',
        textStyle: {
          fontSize: 18,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const data = params[0];
          return `事件发生次数 ≤ ${data.name}<br/>累积概率: ${(data.value * 100).toFixed(2)}%`;
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: cdfData.map(item => item.x),
        name: '事件发生次数 (k)',
        nameLocation: 'middle',
        nameGap: 30
      },
      yAxis: {
        type: 'value',
        name: '累积概率 P(X≤k)',
        nameLocation: 'middle',
        nameGap: 50,
        min: 0,
        max: 1,
        axisLabel: {
          formatter: (value: number) => (value * 100).toFixed(0) + '%'
        }
      },
      series: [
        {
          name: '累积概率',
          type: 'line',
          data: cdfData.map(item => item.y),
          smooth: false,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {
            color: '#aa3bff',
            width: 2
          },
          itemStyle: {
            color: '#aa3bff'
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(170, 59, 255, 0.3)' },
              { offset: 1, color: 'rgba(170, 59, 255, 0.05)' }
            ])
          }
        }
      ]
    };
  }, [chartData]);

  // 使用 startTransition 包装状态更新，降低优先级
  const handleLambdaChange = (newValue: number) => {
    startTransition(() => {
      setLambda(newValue);
    });
  };

  return (
    <div className="poisson-distribution">
      <div className="section-header">
        <h2>泊松分布 (Poisson Distribution)</h2>
        <p className="section-description">
          泊松分布用于描述在固定时间或空间内，事件发生特定次数的概率分布。
          它适用于事件发生的平均速率已知，但事件相互独立的场景。
        </p>
      </div>

      <div className="content-layout">
        {/* 控制面板 */}
        <div className="control-panel">
          <div className="panel-title">参数调节</div>

          <SliderControl
            label="λ (Lambda) - 平均发生率"
            value={lambda}
            min={0.1}
            max={20}
            step={0.1}
            onChange={handleLambdaChange}
            description="λ 表示单位时间内事件发生的平均次数。值越大，分布越接近正态分布。"
            debounceMs={30}
          />

          <div className="statistics-panel" style={{ opacity: isPending ? 0.7 : 1 }}>
            <div className="panel-title">统计信息</div>
            <div className="statistics-grid">
              <div className="stat-item">
                <div className="stat-label">均值 (Mean)</div>
                <div className="stat-value">{statistics.mean.toFixed(2)}</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">方差 (Variance)</div>
                <div className="stat-value">{statistics.variance.toFixed(2)}</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">众数 (Mode)</div>
                <div className="stat-value">{statistics.mode}</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">最大概率</div>
                <div className="stat-value">{(statistics.maxProbability * 100).toFixed(2)}%</div>
              </div>
            </div>
          </div>

          <div className="formula-panel">
            <div className="panel-title">数学公式</div>
            <div className="formula">
              <p className="formula-text">
                P(X=k) = (e<sup>-λ</sup> × λ<sup>k</sup>) / k!
              </p>
              <p className="formula-description">
                其中：<br/>
                • λ &gt; 0 是单位时间内事件发生的平均次数<br/>
                • k 是事件发生的次数（非负整数）<br/>
                • e 是自然对数的底数（约为 2.71828）<br/>
                • k! 是 k 的阶乘
              </p>
            </div>
          </div>
        </div>

        {/* 图表区域 */}
        <div className="chart-area" style={{ opacity: isPending ? 0.8 : 1 }}>
          <div className="chart-container">
            <EChartsChart option={chartOption} style={{ height: '450px', width: '100%' }} />
          </div>

          <div className="chart-container">
            <EChartsChart option={cdfChartOption} style={{ height: '450px', width: '100%' }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PoissonDistribution;

