
import { useState } from 'react';
import { PoissonDistribution, BayesTheorem } from './pages';
import './App.css';

type TabType = 'poisson' | 'bayes';

function App() {
  const [activeTab, setActiveTab] = useState<TabType>('poisson');

  return (
    <div className="app">
      {/* 头部 */}
      <header className="app-header">
        <h1 className="app-title">概率分布可视化教学平台</h1>
        <p className="app-subtitle">交互式学习泊松分布与贝叶斯定理</p>
        
        {/* 导航标签 */}
        <nav className="tab-navigation">
          <button
            className={`tab-button ${activeTab === 'poisson' ? 'active' : ''}`}
            onClick={() => setActiveTab('poisson')}
          >
            <span className="tab-icon">📊</span>
            <span className="tab-text">泊松分布</span>
          </button>
          <button
            className={`tab-button ${activeTab === 'bayes' ? 'active' : ''}`}
            onClick={() => setActiveTab('bayes')}
          >
            <span className="tab-icon">🧮</span>
            <span className="tab-text">贝叶斯定理</span>
          </button>
        </nav>
      </header>

      {/* 主要内容区域 */}
      <main className="app-main">
        {activeTab === 'poisson' && <PoissonDistribution />}
        {activeTab === 'bayes' && <BayesTheorem />}
      </main>

      {/* 页脚 */}
      <footer className="app-footer">
        <p>
          基于 React + TypeScript + ECharts 构建 | 
          纯前端实现，无需后端支持
        </p>
      </footer>
    </div>
  );
}

export default App;

