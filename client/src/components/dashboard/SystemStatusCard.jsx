import {
  Activity,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Server,
  WifiOff,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { checkHealth } from '../../services/api';

export default function SystemStatusCard() {
  const [status, setStatus] = useState('checking'); // 'checking' | 'connected' | 'disconnected'
  const [apiInfo, setApiInfo] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [checkCount, setCheckCount] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    const runHealthCheck = async () => {
      try {
        const data = await checkHealth();
        if (!isCancelled) {
          setApiInfo(data);
          setStatus('connected');
        }
      } catch (error) {
        if (!isCancelled) {
          setApiInfo(null);
          setStatus('disconnected');
          setErrorMsg(
            error.response?.data?.message ||
              'Unable to reach Express server at /api/health. Ensure the backend is running on port 5000.'
          );
        }
      }
    };

    runHealthCheck();

    return () => {
      isCancelled = true;
    };
  }, [checkCount]);

  const handleRecheck = () => {
    setStatus('checking');
    setErrorMsg('');
    setCheckCount((prev) => prev + 1);
  };

  return (
    <section className="card status-card" aria-labelledby="system-status-heading">
      <div className="status-card__header">
        <div className="status-card__title-group">
          <div className="status-card__icon" aria-hidden="true">
            <Server size={20} />
          </div>
          <div>
            <h2 id="system-status-heading" className="section-title">
              System Status
            </h2>
            <p className="section-subtitle">
              Live Express backend health check via Vite proxy (
              <code>GET /api/health</code>)
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn btn--secondary"
          onClick={handleRecheck}
          disabled={status === 'checking'}
        >
          <RefreshCw
            size={15}
            className={status === 'checking' ? 'spin' : ''}
          />
          <span>{status === 'checking' ? 'Checking...' : 'Recheck'}</span>
        </button>
      </div>

      <div className="status-card__body">
        {status === 'checking' && (
          <div className="status-banner status-banner--checking" role="status">
            <Loader2 size={18} className="spin" />
            <div>
              <strong>Checking backend connection...</strong>
              <p>Sending request to Express API via Vite development proxy.</p>
            </div>
          </div>
        )}

        {status === 'connected' && (
          <div className="status-banner status-banner--connected" role="status">
            <CheckCircle2 size={18} />
            <div>
              <strong>Backend Connected</strong>
              <p>
                {apiInfo?.message || 'SkillBridge API is running!'} (Project:{' '}
                {apiInfo?.project || 'SkillBridge'})
              </p>
            </div>
          </div>
        )}

        {status === 'disconnected' && (
          <div className="status-banner status-banner--disconnected" role="alert">
            <WifiOff size={18} />
            <div>
              <strong>Backend Disconnected</strong>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        <div className="status-meta">
          <div className="status-meta__item">
            <Activity size={15} />
            <span>Frontend: http://localhost:5173</span>
          </div>
          <div className="status-meta__item">
            <Server size={15} />
            <span>Proxy Target: http://localhost:5000</span>
          </div>
        </div>
      </div>
    </section>
  );
}
