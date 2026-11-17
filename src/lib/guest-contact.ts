export interface GuestContact {
  nombre: string;
  telefono: string;
  email: string;
}

export const CONTACT_EVENT = 'iwage:guest-contact-updated';
const STORAGE_KEY = 'iwage_guest_contact_v1';

const EMPTY_CONTACT: GuestContact = {
  nombre: '',
  telefono: '',
  email: '',
};

export interface GuestContactEventDetail {
  contact: GuestContact;
  source?: string;
}

export function getGuestContact(): GuestContact {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return { ...EMPTY_CONTACT };
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_CONTACT };
    const parsed = JSON.parse(raw) as Partial<GuestContact> | null;
    return {
      nombre: typeof parsed?.nombre === 'string' ? parsed.nombre : '',
      telefono: typeof parsed?.telefono === 'string' ? parsed.telefono : '',
      email: typeof parsed?.email === 'string' ? parsed.email : '',
    };
  } catch {
    return { ...EMPTY_CONTACT };
  }
}

export function saveGuestContact(
  partial: Partial<GuestContact>,
  source?: string,
): GuestContact {
  const current = getGuestContact();
  const next: GuestContact = {
    nombre: typeof partial.nombre === 'string' ? partial.nombre : current.nombre,
    telefono: typeof partial.telefono === 'string' ? partial.telefono : current.telefono,
    email: typeof partial.email === 'string' ? partial.email : current.email,
  };
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(
        new CustomEvent<GuestContactEventDetail>(CONTACT_EVENT, {
          detail: { contact: next, source },
        }),
      );
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  return next;
}

export function openUnifiedCart(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('iwage:open-cart'));
  }
}
