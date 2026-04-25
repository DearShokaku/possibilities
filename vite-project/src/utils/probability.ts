
// 计算阶乘
function factorial(n: number): number {
  if (n < 0) return NaN;
  if (n === 0 || n === 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

// 泊松分布概率质量函数
// P(X=k) = (e^(-λ) * λ^k) / k!
// 其中 λ > 0 是泊松分布的参数，表示单位时间内事件发生的平均次数
// k 是事件发生的次数（非负整数）
export function poissonPMF(lambda: number, k: number): number {
  if (lambda <= 0 || k < 0 || !Number.isInteger(k)) {
    return NaN;
  }
  
  // 使用对数计算避免数值溢出
  // ln(P) = -λ + k*ln(λ) - ln(k!)
  // 对于较大的 k，使用 Stirling 近似
  let logPMF: number;
  
  if (k <= 20) {
    // 对于小的 k，直接计算
    logPMF = -lambda + k * Math.log(lambda) - Math.log(factorial(k));
  } else {
    // 对于大的 k，使用 Stirling 近似
    // ln(k!) ≈ k*ln(k) - k + 0.5*ln(2πk)
    const stirlingApprox = k * Math.log(k) - k + 0.5 * Math.log(2 * Math.PI * k);
    logPMF = -lambda + k * Math.log(lambda) - stirlingApprox;
  }
  
  return Math.exp(logPMF);
}

// 计算泊松分布的累积分布函数
// P(X ≤ k) = Σ(i=0 到 k) P(X=i)
export function poissonCDF(lambda: number, k: number): number {
  if (lambda <= 0 || k < 0) {
    return NaN;
  }
  
  let cdf = 0;
  for (let i = 0; i <= Math.floor(k); i++) {
    cdf += poissonPMF(lambda, i);
  }
  return Math.min(cdf, 1); // 确保不超过 1
}

// 生成泊松分布的数据点
export function generatePoissonData(lambda: number, maxK: number = 20): { x: number; y: number }[] {
  const data: { x: number; y: number }[] = [];
  
  // 确定合适的 maxK 值
  // 使用规则：当累积概率超过 0.999 时停止，或者达到 maxK
  let actualMaxK = maxK;
  let cdf = 0;
  for (let k = 0; k <= maxK; k++) {
    const pmf = poissonPMF(lambda, k);
    cdf += pmf;
    if (cdf >= 0.999) {
      actualMaxK = k;
      break;
    }
  }
  
  // 确保显示足够的点
  actualMaxK = Math.max(actualMaxK, Math.ceil(lambda * 3));
  
  for (let k = 0; k <= actualMaxK; k++) {
    data.push({
      x: k,
      y: poissonPMF(lambda, k)
    });
  }
  
  return data;
}

// 贝叶斯定理计算
// P(A|B) = P(B|A) * P(A) / P(B)
// 其中：
// - P(A) 是先验概率
// - P(B|A) 是似然度
// - P(B) 是证据，可以通过全概率公式计算：P(B) = P(B|A)P(A) + P(B|¬A)P(¬A)

export interface BayesResult {
  posterior: number; // 后验概率 P(A|B)
  prior: number; // 先验概率 P(A)
  likelihood: number; // 似然度 P(B|A)
  evidence: number; // 证据 P(B)
  falsePositiveRate: number; // 假阳性率 P(B|¬A)
}

// 计算贝叶斯后验概率
export function bayesTheorem(
  prior: number, // P(A)
  truePositiveRate: number, // P(B|A)
  falsePositiveRate: number // P(B|¬A)
): BayesResult {
  // 确保概率在 [0, 1] 范围内
  const clampedPrior = Math.max(0, Math.min(1, prior));
  const clampedTruePositive = Math.max(0, Math.min(1, truePositiveRate));
  const clampedFalsePositive = Math.max(0, Math.min(1, falsePositiveRate));
  
  // 计算先验概率 P(¬A)
  const priorNegative = 1 - clampedPrior;
  
  // 计算证据 P(B) = P(B|A)P(A) + P(B|¬A)P(¬A)
  const evidence = clampedTruePositive * clampedPrior + clampedFalsePositive * priorNegative;
  
  // 计算后验概率 P(A|B)
  // 如果证据为 0，后验概率为 0（避免除以 0）
  const posterior = evidence > 0 ? (clampedTruePositive * clampedPrior) / evidence : 0;
  
  return {
    posterior,
    prior: clampedPrior,
    likelihood: clampedTruePositive,
    evidence,
    falsePositiveRate: clampedFalsePositive
  };
}

// 生成贝叶斯定理可视化数据
// 用于展示随着证据积累，后验概率如何变化
export function generateBayesUpdateData(
  initialPrior: number,
  truePositiveRate: number,
  falsePositiveRate: number,
  numObservations: number = 10,
  allPositive: boolean = true
): { observation: number; posterior: number; prior: number }[] {
  const data: { observation: number; posterior: number; prior: number }[] = [];
  let currentPrior = initialPrior;
  
  // 添加初始状态（0 次观察）
  data.push({
    observation: 0,
    posterior: currentPrior,
    prior: currentPrior
  });
  
  // 模拟多次观察
  for (let i = 1; i <= numObservations; i++) {
    const result = bayesTheorem(
      currentPrior,
      allPositive ? truePositiveRate : (1 - truePositiveRate),
      allPositive ? falsePositiveRate : (1 - falsePositiveRate)
    );
    
    data.push({
      observation: i,
      posterior: result.posterior,
      prior: currentPrior
    });
    
    // 更新先验概率为当前后验概率
    currentPrior = result.posterior;
  }
  
  return data;
}

// 生成贝叶斯定理的完整概率网格
// 用于展示不同先验概率和测试结果组合下的后验概率
export function generateBayesGridData(
  truePositiveRate: number,
  falsePositiveRate: number
): { prior: number; posterior: number }[] {
  const data: { prior: number; posterior: number }[] = [];
  
  // 从 0 到 1，以 0.01 为步长
  for (let prior = 0; prior <= 1; prior += 0.01) {
    const result = bayesTheorem(prior, truePositiveRate, falsePositiveRate);
    data.push({
      prior: Number(prior.toFixed(2)),
      posterior: result.posterior
    });
  }
  
  return data;
}

// 计算概率分布的统计量
export function calculateStatistics(
  data: { x: number; y: number }[]
): { mean: number; variance: number; mode: number; maxProbability: number } {
  // 计算均值 E[X] = Σ x * P(X=x)
  let mean = 0;
  for (const point of data) {
    mean += point.x * point.y;
  }
  
  // 计算方差 Var(X) = E[X²] - (E[X])²
  let meanSquared = 0;
  for (const point of data) {
    meanSquared += point.x * point.x * point.y;
  }
  const variance = meanSquared - mean * mean;
  
  // 计算众数（概率最大的 x 值）
  let mode = 0;
  let maxProbability = 0;
  for (const point of data) {
    if (point.y > maxProbability) {
      maxProbability = point.y;
      mode = point.x;
    }
  }
  
  return {
    mean,
    variance,
    mode,
    maxProbability
  };
}

