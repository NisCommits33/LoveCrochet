export function AuthShell({ staff = false, children }) {
  return (
    <div className={'auth-shell' + (staff ? ' auth-shell-staff' : '')}>
      <div className="auth-main">{children}</div>
    </div>
  );
}
