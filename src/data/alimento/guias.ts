import type { Guia } from './tipos.ts';

import d0 from './guias/g-ajo.json' with { type: 'json' };
import d1 from './guias/g-almidon.json' with { type: 'json' };
import d2 from './guias/g-botulismo.json' with { type: 'json' };
import d3 from './guias/g-brocoli.json' with { type: 'json' };
import d4 from './guias/g-brotes.json' with { type: 'json' };
import d5 from './guias/g-curcuma.json' with { type: 'json' };
import d6 from './guias/g-fermentados.json' with { type: 'json' };
import d7 from './guias/g-hierro.json' with { type: 'json' };
import d8 from './guias/g-jengibre.json' with { type: 'json' };
import d9 from './guias/g-legumbres.json' with { type: 'json' };
import d10 from './guias/g-licopeno.json' with { type: 'json' };
import d11 from './guias/g-miel.json' with { type: 'json' };
import d12 from './guias/g-nixtamal.json' with { type: 'json' };
import d13 from './guias/g-verduras.json' with { type: 'json' };

export const GUIAS: Record<string, Guia> = {
  'g-ajo': d0,
  'g-almidon': d1,
  'g-botulismo': d2,
  'g-brocoli': d3,
  'g-brotes': d4,
  'g-curcuma': d5,
  'g-fermentados': d6,
  'g-hierro': d7,
  'g-jengibre': d8,
  'g-legumbres': d9,
  'g-licopeno': d10,
  'g-miel': d11,
  'g-nixtamal': d12,
  'g-verduras': d13,
};
