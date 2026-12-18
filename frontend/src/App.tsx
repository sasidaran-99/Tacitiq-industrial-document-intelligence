import { useState, useEffect } from 'react';
import Public from './Public';
import { GoogleLogin } from '@react-oauth/google';
import Workspace from './Workspace';
import { getApiUrl } from './api/config';

function isTokenExpired(tokenStr: string | null): boolean {
  if (!tokenStr) return true;
  try {
    const base64Url = tokenStr.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    );
    const payload = JSON.parse(jsonPayload);
    if (!payload.exp) return false;
    return payload.exp < Date.now() / 1000;
  } catch (e) {
    return true;
  }
}

export default function App() {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem('tacitiq_token'),
  );
  const [user, setUser] = useState<{
    displayName?: string;
    email?: string;
    role?: string;
    profilePicture?: string;
  } | null>(JSON.parse(localStorage.getItem('tacitiq_user') || 'null'));
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [visible, show] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Hoisted logout function to clean up credentials across state, cookies, and local storage
  async function handleLogout(expired = true) {
    try {
      await fetch(getApiUrl('/api/auth/logout'), { method: 'POST' });
    } catch (err) {
      // ignore
    }
    localStorage.removeItem('tacitiq_token');
    sessionStorage.removeItem('iq.equipment');
    localStorage.removeItem('tacitiq_user');
    localStorage.removeItem('tacitiq_active_tab');
    setToken(null);
    setUser(null);
    if (expired) setLoginError('Session expired. Sign in again.');
    window.location.replace(expired ? '/#login' : '/');
  }

  // Session persistence & route protection check: validate JWT expiry on startup
  useEffect(() => {
    const checkSessionAndRefresh = async () => {
      const currentToken = localStorage.getItem('tacitiq_token');
      if (currentToken) {
        if (isTokenExpired(currentToken)) {
          try {
            const res = await fetch(getApiUrl('/api/auth/refresh'), {
              method: 'POST',
            });
            if (res.ok) {
              const data = await res.json();
              if (data && data.accessToken) {
                localStorage.setItem('tacitiq_token', data.accessToken);
                localStorage.setItem('tacitiq_user', JSON.stringify(data.user));
                setToken(data.accessToken);
                setUser(data.user);
              } else {
                handleLogout();
              }
            } else {
              handleLogout();
            }
          } catch (err) {
            handleLogout();
          }
        }
      } else {
        try {
          const res = await fetch(getApiUrl('/api/auth/refresh'), {
            method: 'POST',
          });
          if (res.ok) {
            const data = await res.json();
            if (data && data.accessToken) {
              localStorage.setItem('tacitiq_token', data.accessToken);
              localStorage.setItem('tacitiq_user', JSON.stringify(data.user));
              setToken(data.accessToken);
              setUser(data.user);
            }
          }
        } catch (err) {
          // ignore
        }
      }
    };
    checkSessionAndRefresh();
  }, []);

  // Centralized HTTP fetch interceptor to handle token refresh / auto-logout globally
  useEffect(() => {
    const originalFetch = window.fetch;
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      let response = await originalFetch(input, init);
      if (response.status === 401 || response.status === 403) {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof Request
              ? input.url
              : input.toString();
        if (
          !url.includes('/api/auth/refresh') &&
          !url.includes('/api/auth/logout') &&
          !url.includes('/api/auth/login')
        ) {
          try {
            const refreshRes = await originalFetch(
              getApiUrl('/api/auth/refresh'),
              { method: 'POST' },
            );
            if (refreshRes.ok) {
              const data = await refreshRes.json();
              if (data && data.accessToken) {
                localStorage.setItem('tacitiq_token', data.accessToken);
                localStorage.setItem('tacitiq_user', JSON.stringify(data.user));
                setToken(data.accessToken);
                setUser(data.user);

                const newInit = { ...init };
                const newHeaders = new Headers(newInit.headers || {});
                newHeaders.set('Authorization', `Bearer ${data.accessToken}`);
                newInit.headers = newHeaders;
                response = await originalFetch(input, newInit);
              } else {
                handleLogout();
              }
            } else {
              handleLogout();
            }
          } catch (err) {
            handleLogout();
          }
        }
      }
      return response;
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  // Back-forward cache (bfcache) check to prevent unauthorized view on back button
  useEffect(() => {
    const handlePageShow = () => {
      const currentToken = localStorage.getItem('tacitiq_token');
      if (!currentToken) {
        setToken(null);
        setUser(null);
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch(getApiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error(
            'Invalid email or security key. OAuth-only accounts must login using Google.',
          );
        } else {
          throw new Error(
            `Server error (${res.status}): Failed to connect to authentication service.`,
          );
        }
      }
      const data = await res.json();
      if (data && data.accessToken) {
        localStorage.setItem('tacitiq_token', data.accessToken);
        localStorage.setItem('tacitiq_user', JSON.stringify(data.user));
        setToken(data.accessToken);
        setUser(data.user);
      } else {
        throw new Error('Invalid response format.');
      }
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Failed to authenticate.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (idToken: string) => {
    setLoginError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch(getApiUrl('/api/auth/google'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      if (!res.ok) {
        throw new Error(
          'Google authentication failed at verification gateway.',
        );
      }
      const data = await res.json();
      if (data && data.accessToken) {
        localStorage.setItem('tacitiq_token', data.accessToken);
        localStorage.setItem('tacitiq_user', JSON.stringify(data.user));
        setToken(data.accessToken);
        setUser(data.user);
      } else {
        throw new Error('Invalid response format from authorization backend.');
      }
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : 'Failed to authenticate with Google.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token)
    return (
      <Public
        form={
          <form className="stack" onSubmit={handleLogin}>
            <label>
              Email address
              <input
                aria-label="Email Address"
                type="email"
                autoComplete="username"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
            </label>
            <div className="passwordField">
              <label>
                Password
                <input
                  aria-label="Password"
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                />
              </label>
              <button
                type="button"
                aria-label="Show password"
                aria-pressed={visible}
                onClick={() => show(!visible)}
              >
                {visible ? 'Hide' : 'Show'}
              </button>
            </div>
            {loginError && <p role="alert">{loginError}</p>}
            <button
              className="primary"
              disabled={isSubmitting}
              aria-label="Sign In with email and password"
            >
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
            {location.hostname === 'localhost' && location.port === '3001' ? (
              <p>
                Google sign-in is unavailable on this local origin. Use your
                workspace credentials.
              </p>
            ) : (
              import.meta.env.VITE_GOOGLE_CLIENT_ID && (
                <GoogleLogin
                  onSuccess={(r) =>
                    r.credential && handleGoogleSuccess(r.credential)
                  }
                  onError={() =>
                    setLoginError(
                      'Google sign-in failed. Check the configured origin.',
                    )
                  }
                />
              )
            )}
          </form>
        }
      />
    );
  return (
    <Workspace user={user} token={token} logout={() => handleLogout(false)} />
  );
}
