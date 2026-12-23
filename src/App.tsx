import React, { useEffect } from 'react';
import { useProofBench } from './store/useProofBench';
import { Layout } from './components/Layout';
import { ArenaView } from './components/ArenaView';
import { LeaderboardView } from './components/LeaderboardView';
import { RunnerView } from './components/RunnerView';
import { ReportView } from './components/ReportView';
import { EvidenceDrawer } from './components/EvidenceDrawer';

export const App: React.FC = () => {
  const { activeTab, theme } = useProofBench();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  return (
    <Layout>
      {activeTab === 'arena' && <ArenaView />}
      {activeTab === 'leaderboard' && <LeaderboardView />}
      {activeTab === 'runner' && <RunnerView />}
      {activeTab === 'report' && <ReportView />}
      <EvidenceDrawer />
    </Layout>
  );
};

export default App;
