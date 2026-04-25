
import React, { useState, useMemo, useDeferredValue, useTransition, useCallback } from 'react';
import * as echarts from 'echarts';
import { SliderControl, EChartsChart } from '../components';
import { bayesTheorem, generateBayesGridData, generateBayesUpdateData } from '../utils/probability';
import type { BayesResult } from '../utils/probability';

const BayesTheorem: React.FC = () => {
  // 状态管理
  const [prior, setPrior] = useState<number>(0.01); // 先验概率 P(A)
  const [truePositiveRate, setTruePositiveRate] = useState<number>(0.99); // 真阳性率 P(B|A)
  const [falsePositiveRate, setFalsePositiveRate] = useState<number>(0.05); // 假阳性率 P(B|非A)
  const [numObservations, setNumObservations] = useState<number>(10); // 观察次数
  const [isPending, startTransition] = useTransition();

  // 使用 useDeferredValue 延迟计算密集型操作
  const deferredPrior = useDeferredValue(prior);
  const deferredTruePositiveRate = useDeferredValue(truePositiveRate);
  const deferredFalsePositiveRate = useDeferredValue(falsePositiveRate);
  const deferredNumObservations = useDeferredValue(numObservations);

  // 计算贝叶斯结果 - 使用延迟值
  const bayesResult: BayesResult = useMemo(() => {
    return bayesTheorem(deferredPrior, deferredTruePositiveRate, deferredFalsePositiveRate);
  }, [deferredPrior, deferredTruePositiveRate, deferredFalsePositiveRate]);

  // 计算后验概率网格数据
  const gridData = useMemo(() => {
    return generateBayesGridData(deferredTruePositiveRate, deferredFalsePositiveRate);
  }, [deferredTruePositiveRate, deferredFalsePositiveRate]);

  // 计算更新数据
  const updateData = useMemo(() => {
    return generateBayesUpdateData(
      deferredPrior,
      deferredTruePositiveRate,
      deferredFalsePositiveRate,
      deferredNumObservations,
      true
    );
  }, [deferredPrior, deferredTruePositiveRate, deferredFalsePositiveRate, deferredNumObservations]);

  // 贝叶斯网格图表配置
  const gridChartOption: echarts.EChartsOption = useMemo(() => {
    const xAxisData = gridData.map(item => (item.prior * 100).toFixed(0));
    const posteriorData = gridData.map(item => item.posterior);

    // 找到当前先验概率对应的点
    const currentPriorIndex = Math.round(deferredPrior * 100);

    return {
      title: {
        text: '先验概率 vs 后验概率',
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
          return `先验概率: ${data.name}%<br/>后验概率: ${(data.value * 100).toFixed(2)}%`;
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
        name: '先验概率 P(A) (%)',
        nameLocation: 'middle',
        nameGap: 30,
        axisLabel: {
          interval: 10,
          formatter: (value: string) => value + '%'
        }
      },
      yAxis: {
        type: 'value',
        name: '后验概率 P(A|B) (%)',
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
          name: '后验概率',
          type: 'line',
          data: posteriorData.map((value, index) => ({
            value,
            itemStyle: {
              color: index === currentPriorIndex ? '#aa3bff' : '#c084fc',
              opacity: index === currentPriorIndex ? 1 : 0.7
            }
          })),
          smooth: true,
          symbol: 'circle',
          symbolSize: (value: number, params: any) => {
            return params.dataIndex === currentPriorIndex ? 10 : 4;
          },
          lineStyle: {
            color: '#aa3bff',
            width: 2
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(170, 59, 255, 0.3)' },
              { offset: 1, color: 'rgba(170, 59, 255, 0.05)' }
            ])
          },
          markPoint: {
            data: [
              {
                name: '当前值',
                coord: [(deferredPrior * 100).toFixed(0), bayesResult.posterior],
                value: `后验: ${(bayesResult.posterior * 100).toFixed(2)}%`,
                itemStyle: {
                  color: '#aa3bff'
                }
              }
            ]
          }
        },
        {
          name: '对角线',
          type: 'line',
          data: gridData.map(item => item.prior),
          smooth: false,
          symbol: 'none',
          lineStyle: {
            color: '#e5e7eb',
            width: 1,
            type: 'dashed'
          }
        }
      ]
    };
  }, [gridData, deferredPrior, bayesResult]);

  // 贝叶斯更新图表配置
  const updateChartOption: echarts.EChartsOption = useMemo(() => {
    const xAxisData = updateData.map(item => item.observation);
    const posteriorData = updateData.map(item => item.posterior);

    return {
      title: {
        text: '贝叶斯更新过程',
        left: 'center',
        textStyle: {
          fontSize: 18,
          fontWeight: 'bold'
        },
        subtext: '模拟连续阳性测试结果对后验概率的影响'
      },
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const data = params[0];
          return `测试次数: ${data.name}<br/>后验概率: ${(data.value * 100).toFixed(2)}%`;
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '20%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: xAxisData,
        name: '阳性测试次数',
        nameLocation: 'middle',
        nameGap: 30
      },
      yAxis: {
        type: 'value',
        name: '后验概率 P(A|B)',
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
          name: '后验概率',
          type: 'line',
          data: posteriorData,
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
          },
          markPoint: {
            data: [
              {
                type: 'max',
                name: '最大值'
              },
              {
                type: 'min',
                name: '最小值'
              }
            ]
          }
        }
      ]
    };
  }, [updateData]);

  // 概率饼图配置
  const pieChartOption: echarts.EChartsOption = useMemo(() => {
    const trueNegativeRate = 1 - deferredFalsePositiveRate;
    const priorNegative = 1 - deferredPrior;

    // 计算四种情况的概率
    const truePositive = deferredTruePositiveRate * deferredPrior;
    const falsePositive = deferredFalsePositiveRate * priorNegative;
    const trueNegative = trueNegativeRate * priorNegative;
    const falseNegative = (1 - deferredTruePositiveRate) * deferredPrior;

    return {
      title: {
        text: '测试结果概率分布',
        left: 'center',
        textStyle: {
          fontSize: 18,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: {
        orient: 'horizontal',
        bottom: '5%',
        data: ['真阳性 (A且B)', '假阳性 (非A且B)', '真阴性 (非A且非B)', '假阴性 (A且非B)']
      },
      series: [
        {
          name: '概率分布',
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['50%', '45%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: false,
            position: 'center'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold'
            }
          },
          labelLine: {
            show: false
          },
          data: [
            {
              value: (truePositive * 100).toFixed(2),
              name: '真阳性 (A且B)',
              itemStyle: { color: '#10b981' }
            },
            {
              value: (falsePositive * 100).toFixed(2),
              name: '假阳性 (非A且B)',
              itemStyle: { color: '#ef4444' }
            },
            {
              value: (trueNegative * 100).toFixed(2),
              name: '真阴性 (非A且非B)',
              itemStyle: { color: '#3b82f6' }
            },
            {
              value: (falseNegative * 100).toFixed(2),
              name: '假阴性 (A且非B)',
              itemStyle: { color: '#f59e0b' }
            }
          ]
        }
      ]
    };
  }, [deferredPrior, deferredTruePositiveRate, deferredFalsePositiveRate]);

  // 使用 startTransition 包装状态更新
  const handlePriorChange = useCallback((newValue: number) => {
    startTransition(() => {
      setPrior(newValue);
    });
  }, []);

  const handleTruePositiveRateChange = useCallback((newValue: number) => {
    startTransition(() => {
      setTruePositiveRate(newValue);
    });
  }, []);

  const handleFalsePositiveRateChange = useCallback((newValue: number) => {
    startTransition(() => {
      setFalsePositiveRate(newValue);
    });
  }, []);

  const handleNumObservationsChange = useCallback((newValue: number) => {
    startTransition(() => {
      setNumObservations(newValue);
    });
  }, []);

  return (
    <div className="bayes-theorem">
      <div className="section-header">
        <h2>贝叶斯定理 (Bayes' Theorem)</h2>
        <p className="section-description">
          贝叶斯定理描述了在已知某些条件下，事件发生的概率。
          它是机器学习和统计学中最重要的概念之一，用于根据新证据更新信念。
        </p>
      </div>

      <div className="content-layout">
        {/* 控制面板 */}
        <div className="control-panel">
          <div className="panel-title">参数调节</div>

          <SliderControl
            label="先验概率 P(A)"
            value={prior}
            min={0.001}
            max={0.999}
            step={0.001}
            onChange={handlePriorChange}
            unit=""
            description="P(A) 是在获得任何证据之前，事件 A 发生的初始概率。"
            debounceMs={30}
          />

          <SliderControl
            label="真阳性率 P(B|A)"
            value={truePositiveRate}
            min={0.01}
            max={0.999}
            step={0.001}
            onChange={handleTruePositiveRateChange}
            description="P(B|A) 是在事件 A 发生的情况下，观察到证据 B 的概率（灵敏度）。"
            debounceMs={30}
          />

          <SliderControl
            label="假阳性率 P(B|非A)"
            value={falsePositiveRate}
            min={0.001}
            max={0.5}
            step={0.001}
            onChange={handleFalsePositiveRateChange}
            description="P(B|非A) 是在事件 A 不发生的情况下，错误地观察到证据 B 的概率。"
            debounceMs={30}
          />

          <SliderControl
            label="模拟测试次数"
            value={numObservations}
            min={1}
            max={30}
            step={1}
            onChange={handleNumObservationsChange}
            description="用于展示随着证据积累，后验概率如何变化。"
            debounceMs={0}
          />

          {/* 结果面板 */}
          <div className="result-panel" style={{ opacity: isPending ? 0.7 : 1 }}>
            <div className="panel-title">计算结果</div>
            <div className="result-grid">
              <div className="result-item highlight">
                <div className="result-label">后验概率 P(A|B)</div>
                <div className="result-value">{(bayesResult.posterior * 100).toFixed(2)}%</div>
              </div>
              <div className="result-item">
                <div className="result-label">先验概率 P(A)</div>
                <div className="result-value">{(bayesResult.prior * 100).toFixed(2)}%</div>
              </div>
              <div className="result-item">
                <div className="result-label">似然度 P(B|A)</div>
                <div className="result-value">{(bayesResult.likelihood * 100).toFixed(2)}%</div>
              </div>
              <div className="result-item">
                <div className="result-label">证据 P(B)</div>
                <div className="result-value">{(bayesResult.evidence * 100).toFixed(2)}%</div>
              </div>
            </div>
          </div>

          {/* 公式面板 */}
          <div className="formula-panel">
            <div className="panel-title">数学公式</div>
            <div className="formula">
              <p className="formula-text">
                P(A|B) = [P(B|A) × P(A)] / P(B)
              </p>
              <p className="formula-description">
                其中：<br/>
                • P(A|B) 是后验概率：在观察到证据 B 后，事件 A 发生的概率<br/>
                • P(B|A) 是似然度：在事件 A 发生的情况下，观察到证据 B 的概率<br/>
                • P(A) 是先验概率：在获得任何证据之前，事件 A 发生的概率<br/>
                • P(B) 是证据：观察到证据 B 的总概率
              </p>
            </div>
          </div>
        </div>

        {/* 图表区域 */}
        <div className="chart-area" style={{ opacity: isPending ? 0.8 : 1 }}>
          <div className="chart-container">
            <EChartsChart option={gridChartOption} style={{ height: '450px', width: '100%' }} />
          </div>

          <div className="chart-row">
            <div className="chart-container half">
              <EChartsChart option={updateChartOption} style={{ height: '450px', width: '100%' }} />
            </div>

            <div className="chart-container half">
              <EChartsChart option={pieChartOption} style={{ height: '450px', width: '100%' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BayesTheorem;
