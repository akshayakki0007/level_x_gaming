import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/ui';

// Phase 2 of the admin app spec. Until then, use the web admin panel.
export default function Reports() {
  return (
    <Screen title="Reports">
      <EmptyState icon="construct-outline" title="Coming in the next update" message="For now, use Reports in the web admin panel." />
    </Screen>
  );
}
