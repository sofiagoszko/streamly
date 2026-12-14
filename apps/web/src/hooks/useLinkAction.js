import { useEffect, useRef, useState } from 'react';
import { API_ERROR_CODES } from '../services/api.service.js';
import { useLinkToken } from './useLinkToken.js';

export const LINK_ACTION_STATUS = Object.freeze({
  PENDING: 'pending',
  SUCCESS: 'success',
  INVALID_LINK: 'invalidLink',
  ERROR: 'error',
});

export function useLinkAction(action) {
  const token = useLinkToken();
  const [status, setStatus] = useState(
    token ? LINK_ACTION_STATUS.PENDING : LINK_ACTION_STATUS.INVALID_LINK,
  );
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const requested = useRef(false);

  useEffect(() => {
    if (!token || requested.current) {
      return;
    }
    requested.current = true;
    action(token)
      .then((result) => {
        setData(result);
        setStatus(LINK_ACTION_STATUS.SUCCESS);
      })
      .catch((actionError) => {
        setError(actionError);
        setStatus(
          actionError.code === API_ERROR_CODES.INVALID_LINK
            ? LINK_ACTION_STATUS.INVALID_LINK
            : LINK_ACTION_STATUS.ERROR,
        );
      });
  }, [token, action]);

  return { status, data, error };
}
