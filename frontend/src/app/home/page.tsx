import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { WelcomeBanner } from '@/components/dashboard/WelcomeBanner';
import { DashboardStats } from '@/components/dashboard/DashboardStats';
import { AlertsBar } from '@/components/dashboard/AlertsBar';
import { EmployeeCompositionPanel } from '@/components/dashboard/EmployeeCompositionPanel';
import { PeriodStatusPanel } from '@/components/dashboard/PeriodStatusPanel';
import { QuickActionsPanel } from '@/components/dashboard/QuickActionsPanel';
import { RecentHiresTable } from '@/components/dashboard/RecentHiresTable';
import { PrestamosResumenCard } from '@/components/dashboard/PrestamosResumenCard';

export default function HomePage() {
	return (
		<DashboardLayout>
			<div className="space-y-6">
				<WelcomeBanner />
				<DashboardStats />
				<AlertsBar />
				<PrestamosResumenCard />
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
					<div className="lg:col-span-2">
						<EmployeeCompositionPanel />
					</div>
					<div className="lg:col-span-1">
						<PeriodStatusPanel />
					</div>
				</div>
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					<QuickActionsPanel />
					<RecentHiresTable />
				</div>
			</div>
		</DashboardLayout>
	);
}
