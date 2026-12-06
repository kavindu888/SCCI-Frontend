import { DashCard, DashboardEmpty } from './DashboardStates';
import { Bars, Donut, TwoLines, Wave } from './MiniCharts';

// P6-7: Overview charts. Every value is from GET /api/dashboard/analytics (the metrics service). The earlier version
// drew sample months, fixed scale counts and decorative curves when data was missing; that is gone.

export default function ModernExecutiveChartsSection({ analytics }) {
  const k = analytics.kpis;
  const velocity = (analytics.velocity ?? []).map((m) => ({
    label: `${m.month} ${String(m.year).slice(2)}`,
    a: m.submitted,
    b: m.approved,
  }));
  const businesses = k.rollBusinesses ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <DashCard
          className="xl:col-span-3"
          testId="chart-velocity"
          title="Intake velocity vs approved growth"
          subtitle="Applications submitted and Board-approved per month, last 12 months"
        >
          <TwoLines points={velocity} aLabel="Submitted" bLabel="Board approved" />
        </DashCard>
        <DashCard className="xl:col-span-2" testId="chart-retention" title="Retention wave" subtitle="Members by lifecycle status (Active to Deactivated)">
          <Wave
            buckets={[
              { label: 'Active', count: k.active },
              { label: 'Grace', count: k.grace },
              { label: 'Arrears', count: k.arrears },
              { label: 'Pending deact.', count: k.pendingDeactivation },
              { label: 'Deactivated', count: k.deactivated },
            ]}
            height={180}
          />
        </DashCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <DashCard testId="chart-sectors" title="Sector composition" subtitle="Primary business of each chamber-roll member">
          {businesses === 0 ? (
            <DashboardEmpty title="No chamber-roll business yet" />
          ) : (
            <Donut centerLabel="Businesses" segments={(analytics.sectors ?? []).map((s) => ({ label: s.label, count: s.count }))} />
          )}
        </DashCard>
        <DashCard testId="chart-active-lapsed" title="Active vs lapsed" subtitle="Chamber roll (Active + Grace) vs Arrears, pending deactivation and deactivated">
          <Donut
            centerLabel="Members"
            segments={[
              { label: 'On the roll', count: k.chamberRoll, color: '#2F9E44' },
              { label: 'Lapsed', count: k.lapsed, color: '#C2362F' },
            ]}
          />
        </DashCard>
        <DashCard testId="chart-scales" title="Enterprise scale distribution" subtitle="Same businesses, by tier from the Scale settings">
          {businesses === 0 ? (
            <DashboardEmpty title="No chamber-roll business yet" />
          ) : (
            <Bars bars={(analytics.scales ?? []).map((s) => ({ label: s.label, count: s.count }))} height={120} />
          )}
        </DashCard>
      </div>
    </div>
  );
}
