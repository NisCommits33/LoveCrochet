'use client';

import { useToast } from '../../toast';

const joinedDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kathmandu' });

export function SignupList({ signups }) {
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(signups.map((signup) => signup.email).join(', '));
      toast.success('Copied ' + signups.length + (signups.length === 1 ? ' address' : ' addresses'));
    } catch {
      toast.error('Could not copy. Select the addresses and copy them instead.');
    }
  };
  return (
    <>
      <h2 id="signups-heading">Email sign-ups</h2>
      <p className="small">People who asked to hear when new pieces are finished. Put the addresses in the Bcc field so they cannot see each other, and take anyone off who replies asking to leave.</p>
      {signups.length === 0 ? <p>No sign-ups yet.</p> : <>
        <button className="button" type="button" onClick={copy}>Copy all {signups.length} addresses</button>
        <ul className="signup-list">
          {signups.map((signup) => (
            <li key={signup.email}><span>{signup.email}</span><time dateTime={signup.joined}>{joinedDate.format(new Date(signup.joined))}</time></li>
          ))}
        </ul>
      </>}
    </>
  );
}
