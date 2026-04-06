import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import { WorkflowPlaceholders } from '@/components/WorkflowPlaceholders';
import AdminPage from '@/pages/AdminPage';
import SelbstauskunftSaqPage from '@/pages/SelbstauskunftSaqPage';
import WhistleblowingPage from '@/pages/WhistleblowingPage';
import ZertifikatsverwaltungPage from '@/pages/ZertifikatsverwaltungPage';
import RisikoVektorPage from '@/pages/RisikoVektorPage';
import StakeholderStammPage from '@/pages/StakeholderStammPage';
import MassnahmenplanCapPage from '@/pages/MassnahmenplanCapPage';
import EsgProfilPage from '@/pages/EsgProfilPage';
import VorfallmanagementPage from '@/pages/VorfallmanagementPage';

export default function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <ActionsProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<><div className="mb-8"><WorkflowPlaceholders /></div><DashboardOverview /></>} />
              <Route path="selbstauskunft-(saq)" element={<SelbstauskunftSaqPage />} />
              <Route path="whistleblowing" element={<WhistleblowingPage />} />
              <Route path="zertifikatsverwaltung" element={<ZertifikatsverwaltungPage />} />
              <Route path="risiko-vektor" element={<RisikoVektorPage />} />
              <Route path="stakeholder-stamm" element={<StakeholderStammPage />} />
              <Route path="maßnahmenplan-(cap)" element={<MassnahmenplanCapPage />} />
              <Route path="esg-profil" element={<EsgProfilPage />} />
              <Route path="vorfallmanagement" element={<VorfallmanagementPage />} />
              <Route path="admin" element={<AdminPage />} />
            </Route>
          </Routes>
        </ActionsProvider>
      </HashRouter>
    </ErrorBoundary>
  );
}
