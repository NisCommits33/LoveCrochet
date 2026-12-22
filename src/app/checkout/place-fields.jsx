'use client';

import { nepalDistricts, nepalProvinces } from '../../lib/nepal-places.mjs';
import { Field } from '../form-field';

const notListed = '__typed';

// District, then the local levels of that district. A place missing from the list can still be typed.
export function PlaceFields({ details, setDetails, toRecipient, address }) {
  const places = nepalDistricts.get(details.district);
  const whose = toRecipient ? 'Receiver’s ' : '';
  const set = (change) => setDetails((current) => ({ ...current, ...change }));

  return (
    <>
      <div className="checkout-field-pair">
        <Field label={whose + (toRecipient ? 'district' : 'District')} required>
          <select name="district" autoComplete="shipping address-level1" required value={details.district}
            onChange={(event) => set({ district: event.target.value, city: '', cityTyped: false })}>
            <option value="">Choose a district</option>
            {nepalProvinces.map(([province, districts]) => (
              <optgroup key={province} label={province}>
                {districts.map(([name]) => <option key={name} value={name}>{name}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field label={whose + (toRecipient ? 'municipality' : 'Municipality')} required>
          <select name={details.cityTyped ? undefined : 'city'} autoComplete="shipping address-level2" required disabled={!places}
            value={details.cityTyped ? notListed : details.city}
            onChange={(event) => set(event.target.value === notListed ? { city: '', cityTyped: true } : { city: event.target.value, cityTyped: false })}>
            <option value="">{places ? 'Choose a municipality' : 'Choose a district first'}</option>
            {places?.map((place) => <option key={place} value={place}>{place}</option>)}
            {places && <option value={notListed}>Not listed, I’ll type it</option>}
          </select>
        </Field>
      </div>
      {details.cityTyped && (
        <Field label="Town, village or municipality" required>
          <input name="city" required maxLength={120} autoComplete="off" value={details.city} onChange={(event) => set({ city: event.target.value })} />
        </Field>
      )}
      {address && (
        <Field label={toRecipient ? 'Receiver’s street, tole and house number' : 'Street, tole and house number'} optional hint="Helps the carrier find the door. For example, Jhamsikhel, house 24.">
          <input name="address" maxLength={160} autoComplete="shipping street-address" value={details.address} onChange={(event) => set({ address: event.target.value })} />
        </Field>
      )}
    </>
  );
}
