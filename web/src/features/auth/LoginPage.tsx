// Sign in with a passkey (§17.2; plan §6.4). Passkeys are discoverable, so
// there is nothing to type: one button opens the browser's passkey prompt
// (this device, a phone over QR, or a security key). Every attempt is its own
// server ceremony in a fresh guest session; a
// successful one replaces it with a new user session and goes to ?next= (a
// path on this site) or the feed. Owner: P0-W01 → P1-W07.
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Loading } from '../../app/Loading';
import { adoptSession, useSession } from '../../app/session';
import { loginBegin, loginFinish } from './api';
import { authError, type ErrorMsg } from './vm';
import { getAssertion } from './webauthn';
import './auth.css';

// nextPath is where to go after signing in: ?next= when it is a path on this
// site, else the feed.
export function nextPath(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) ? next : '/';
}

export default function LoginPage() {
  const { t } = useTranslation(['auth', 'errors']);
  const session = useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = nextPath(params.get('next'));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ErrorMsg | undefined>();
  if (session.isPending) return <Loading />;
  if (session.data?.authenticated) return <Navigate to={next} replace />;

  const signIn = async () => {
    setBusy(true);
    setErr(undefined);
    try {
      const options = await loginBegin();
      const credential = await getAssertion(options);
      adoptSession(qc, await loginFinish(credential));
      await navigate(next, { replace: true });
    } catch (e) {
      setErr(authError(e));
      setBusy(false);
    }
  };

  return (
    <section className="page auth-page">
      <h1>{t('login.title')}</h1>
      <p>{t('login.intro')}</p>
      <div className="auth-form">
        <button type="button" className="primary" data-testid="login-passkey" disabled={busy} onClick={() => void signIn()}>
          {busy ? t('login.working') : t('login.button')}
        </button>
      </div>
      {err ? (
        <p className="auth-error" role="alert">
          {t(err.key as 'errors:unknown', err.params)}
        </p>
      ) : null}
      <div className="auth-join">
        <p className="muted">{t('login.noAccount')}</p>
        <Link to="/join" className="button" data-testid="login-join">
          {t('login.join')}
        </Link>
      </div>
    </section>
  );
}
