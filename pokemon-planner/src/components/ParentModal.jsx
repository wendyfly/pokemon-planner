import React, { useState } from 'react';

const PIN_LENGTH = 4;

export default function ParentModal({ stars, parentPin, onSetPin, onDeduct, onClose }) {
  const [mode, setMode] = useState(parentPin ? 'locked' : 'setup');
  const [pin, setPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [deductAmount, setDeductAmount] = useState('');
  const [error, setError] = useState('');
  const [pinStep, setPinStep] = useState('enter'); // 'enter' | 'confirm'

  function handlePinKey(digit) {
    if (mode === 'locked') {
      const next = pin + digit;
      setPin(next);
      if (next.length === PIN_LENGTH) {
        if (next === parentPin) {
          setMode('parent');
          setPin('');
        } else {
          setError('Wrong PIN! Try again.');
          setTimeout(() => { setPin(''); setError(''); }, 800);
        }
      }
    } else if (mode === 'setup') {
      if (pinStep === 'enter') {
        const next = newPin + digit;
        setNewPin(next);
        if (next.length === PIN_LENGTH) setPinStep('confirm');
      } else {
        const next = confirmPin + digit;
        setConfirmPin(next);
        if (next.length === PIN_LENGTH) {
          if (next === newPin) {
            onSetPin(newPin);
            setMode('parent');
            setNewPin(''); setConfirmPin('');
          } else {
            setError("PINs don't match!");
            setTimeout(() => { setConfirmPin(''); setError(''); setPinStep('enter'); setNewPin(''); }, 800);
          }
        }
      }
    }
  }

  function handleDelete() {
    if (mode === 'locked') setPin((p) => p.slice(0, -1));
    else if (mode === 'setup') {
      if (pinStep === 'confirm') setConfirmPin((p) => p.slice(0, -1));
      else setNewPin((p) => p.slice(0, -1));
    }
  }

  function handleDeduct() {
    const amt = parseFloat(deductAmount);
    if (isNaN(amt) || amt <= 0) { setError('Enter a valid amount.'); return; }
    if (amt > stars) { setError("Can't deduct more than current stars!"); return; }
    onDeduct(amt);
    setDeductAmount('');
    setError('');
  }

  const currentPin = mode === 'locked' ? pin : (pinStep === 'confirm' ? confirmPin : newPin);
  const displayStars = Number.isInteger(stars) ? stars : stars.toFixed(1);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {mode === 'locked' && (
          <>
            <div className="modal-title" style={{ textAlign: 'center' }}>🔒 Parent Mode</div>
            <p style={{ textAlign: 'center', color: 'var(--text-light)', marginBottom: 8, fontSize: '0.88rem' }}>
              Enter your 4-digit PIN
            </p>
            <PinDisplay value={currentPin} error={error} />
            <PinPad onKey={handlePinKey} onDelete={handleDelete} />
            <div style={{ textAlign: 'center', marginTop: 12 }}>
              <button className="btn btn-outline btn-sm" onClick={onClose}>Cancel</button>
            </div>
          </>
        )}

        {mode === 'setup' && (
          <>
            <div className="modal-title" style={{ textAlign: 'center' }}>🔐 Set Parent PIN</div>
            <p style={{ textAlign: 'center', color: 'var(--text-light)', marginBottom: 8, fontSize: '0.88rem' }}>
              {pinStep === 'enter' ? 'Choose a 4-digit PIN' : 'Confirm your PIN'}
            </p>
            <PinDisplay value={currentPin} error={error} />
            <PinPad onKey={handlePinKey} onDelete={handleDelete} />
            <div style={{ textAlign: 'center', marginTop: 12 }}>
              <button className="btn btn-outline btn-sm" onClick={onClose}>Cancel</button>
            </div>
          </>
        )}

        {mode === 'parent' && (
          <>
            <div className="modal-title">👨‍👩‍👦 Parent Mode</div>
            <div className="star-panel">
              <div className="star-count-big">⭐ {displayStars}</div>
              <div className="star-label">Stars Earned</div>
            </div>
            <hr className="divider" />
            <div style={{ marginBottom: 16 }}>
              <label className="form-label">Redeem Bonus — Deduct Stars</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="form-input"
                  type="number"
                  min="0.5"
                  step="0.5"
                  placeholder="How many stars?"
                  value={deductAmount}
                  onChange={(e) => { setDeductAmount(e.target.value); setError(''); }}
                />
                <button className="btn btn-danger" onClick={handleDeduct}>Redeem</button>
              </div>
              {error && <p style={{ color: '#f44336', fontSize: '0.82rem', marginTop: 6 }}>{error}</p>}
            </div>
            <hr className="divider" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => { setMode('setup'); setPinStep('enter'); setNewPin(''); setConfirmPin(''); setError(''); }}
              >
                🔑 Change PIN
              </button>
              <button className="btn btn-outline btn-sm" onClick={onClose}>Close</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PinDisplay({ value, error }) {
  return (
    <>
      <div className="pin-dots">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`pin-dot${i < value.length ? ' filled' : ''}`} />
        ))}
      </div>
      {error && <p style={{ color: '#f44336', textAlign: 'center', fontSize: '0.82rem', marginBottom: 8 }}>{error}</p>}
    </>
  );
}

function PinPad({ onKey, onDelete }) {
  return (
    <div className="pin-pad">
      {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((k, i) => (
        <button
          key={i}
          className="pin-key"
          disabled={k === ''}
          style={k === '' ? { visibility: 'hidden' } : {}}
          onClick={() => k === '⌫' ? onDelete() : onKey(k)}
        >
          {k}
        </button>
      ))}
    </div>
  );
}
