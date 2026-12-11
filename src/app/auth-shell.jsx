import { CrochetArt } from './crochet-art';

export function AuthShell({ staff = false, children }) {
  return (
    <div className={'auth-shell' + (staff ? ' auth-shell-staff' : '')}>
      <aside className="auth-art">
        <CrochetArt />
        <p className="auth-art-note">{staff ? 'Studio' : 'Made slowly, with love.'}</p>
      </aside>
      <div className="auth-main">{children}</div>
    </div>
  );
}
