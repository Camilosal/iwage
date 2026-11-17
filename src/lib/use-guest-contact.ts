import { useCallback, useEffect, useState } from 'react';
import {
  CONTACT_EVENT,
  getGuestContact,
  saveGuestContact,
  type GuestContact,
  type GuestContactEventDetail,
} from './guest-contact';

/** Sincroniza nombre, teléfono y email en sessionStorage entre widgets y carrito sin mismatch SSR. */
export function useGuestContact(sourceId: string) {
  const [nombre, setNombreState] = useState('');
  const [telefono, setTelefonoState] = useState('');
  const [email, setEmailState] = useState('');

  useEffect(() => {
    const initial = getGuestContact();
    if (initial.nombre) setNombreState(initial.nombre);
    if (initial.telefono) setTelefonoState(initial.telefono);
    if (initial.email) setEmailState(initial.email);

    const onContactUpdate = (e: Event) => {
      const detail = (e as CustomEvent<GuestContactEventDetail>).detail;
      if (!detail || detail.source === sourceId) return;
      setNombreState(detail.contact.nombre);
      setTelefonoState(detail.contact.telefono);
      setEmailState(detail.contact.email);
    };

    window.addEventListener(CONTACT_EVENT, onContactUpdate);
    return () => window.removeEventListener(CONTACT_EVENT, onContactUpdate);
  }, [sourceId]);

  const setNombre = useCallback(
    (value: string) => {
      setNombreState(value);
      saveGuestContact({ nombre: value }, sourceId);
    },
    [sourceId],
  );

  const setTelefono = useCallback(
    (value: string) => {
      setTelefonoState(value);
      saveGuestContact({ telefono: value }, sourceId);
    },
    [sourceId],
  );

  const setEmail = useCallback(
    (value: string) => {
      setEmailState(value);
      saveGuestContact({ email: value }, sourceId);
    },
    [sourceId],
  );

  const persistContact = useCallback(
    (partial?: Partial<GuestContact>) =>
      saveGuestContact(partial ?? { nombre, telefono, email }, sourceId),
    [email, nombre, sourceId, telefono],
  );

  return {
    nombre,
    telefono,
    email,
    setNombre,
    setTelefono,
    setEmail,
    persistContact,
  };
}
