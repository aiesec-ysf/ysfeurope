import { Construction } from 'lucide-react';
import { ButtonLink } from '../ui/Button';
import { Card } from '../ui/Card';

/** An address under /admin that matches no screen. */
export function AdminNotFound() {
  return (
    <Card className="mt-2">
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <span className="bg-a-hover text-a-muted flex size-11 items-center justify-center rounded-full">
          <Construction aria-hidden="true" className="size-5" />
        </span>
        <p className="mt-4 font-medium">There is no such screen</p>
        <p className="text-a-muted mt-1">
          The link may be old. Use the menu or search to find your way.
        </p>
        <ButtonLink to="/admin" variant="secondary" className="mt-4">
          Go to the dashboard
        </ButtonLink>
      </div>
    </Card>
  );
}
