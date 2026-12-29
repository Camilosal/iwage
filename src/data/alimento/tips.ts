import type { Tip } from './tipos.ts';

import d0 from './tips/tip-ajo-10.json' with { type: 'json' };
import d1 from './tips/tip-ajo-aceite.json' with { type: 'json' };
import d2 from './tips/tip-arroz-frio.json' with { type: 'json' };
import d3 from './tips/tip-brocoli-mostaza.json' with { type: 'json' };
import d4 from './tips/tip-cafe-hierro.json' with { type: 'json' };
import d5 from './tips/tip-cascaras.json' with { type: 'json' };
import d6 from './tips/tip-citrico-hierro.json' with { type: 'json' };
import d7 from './tips/tip-clima-calido.json' with { type: 'json' };
import d8 from './tips/tip-curcuma-duo.json' with { type: 'json' };
import d9 from './tips/tip-descarta-agua-remojo.json' with { type: 'json' };
import d10 from './tips/tip-miel-bebes.json' with { type: 'json' };
import d11 from './tips/tip-sal-pesada.json' with { type: 'json' };
import d12 from './tips/tip-suero-avena.json' with { type: 'json' };
import d13 from './tips/tip-tomate-aceite.json' with { type: 'json' };

export const TIPS: Record<string, Tip> = {
  'tip-ajo-10': d0,
  'tip-ajo-aceite': d1,
  'tip-arroz-frio': d2,
  'tip-brocoli-mostaza': d3,
  'tip-cafe-hierro': d4,
  'tip-cascaras': d5,
  'tip-citrico-hierro': d6,
  'tip-clima-calido': d7,
  'tip-curcuma-duo': d8,
  'tip-descarta-agua-remojo': d9,
  'tip-miel-bebes': d10,
  'tip-sal-pesada': d11,
  'tip-suero-avena': d12,
  'tip-tomate-aceite': d13,
};
