import { useCallback, useRef, useState } from 'react';
import ConfirmationDialog from './ConfirmationDialog.jsx';

export default function useConfirmation() {
  const [request, setRequest] = useState(null);
  const resolveRef = useRef(null);

  const confirm = useCallback((options) => new Promise((resolve) => {
    resolveRef.current = resolve;
    setRequest(options);
  }), []);

  const onResolve = useCallback((answer) => {
    resolveRef.current?.(answer);
    resolveRef.current = null;
    setRequest(null);
  }, []);

  return {
    confirm,
    dialog: <ConfirmationDialog request={request} onResolve={onResolve} />,
  };
}
