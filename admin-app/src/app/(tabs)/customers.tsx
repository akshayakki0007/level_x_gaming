import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/ui';

// Phase 2 of the admin app spec. Until then, use the web admin panel.
export default function Customers() {
  return (
    <Screen title="Customers">
      <EmptyState icon="construct-outline" title="Coming in the next update" message="For now, use Customers in the web admin panel." />
    </Screen>
  );
}
