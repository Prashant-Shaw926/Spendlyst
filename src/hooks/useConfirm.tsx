import { useState } from 'react';
import { ConfirmDialog } from '../components/ui/Sheet';

interface Request {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm?: () => void;
}

export function useConfirm() {
  const [request, setRequest] = useState<Request | null>(null);
  const close = () => setRequest(null);
  const dialog = (
    <ConfirmDialog
      visible={!!request}
      title={request?.title ?? ''}
      message={request?.message ?? ''}
      confirmLabel={request?.confirmLabel}
      onCancel={close}
      onConfirm={() => {
        close();
        request?.onConfirm?.();
      }}
    />
  );
  return [setRequest, dialog] as const;
}
