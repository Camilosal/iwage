import type { Tecnica } from './tipos.ts';

import d0 from './tecnicas/tec-activacion_enz.json' with { type: 'json' };
import d1 from './tecnicas/tec-alimentar.json' with { type: 'json' };
import d2 from './tecnicas/tec-calor.json' with { type: 'json' };
import d3 from './tecnicas/tec-colado.json' with { type: 'json' };
import d4 from './tecnicas/tec-decoccion.json' with { type: 'json' };
import d5 from './tecnicas/tec-enjuague.json' with { type: 'json' };
import d6 from './tecnicas/tec-higiene.json' with { type: 'json' };
import d7 from './tecnicas/tec-incubar.json' with { type: 'json' };
import d8 from './tecnicas/tec-inocular.json' with { type: 'json' };
import d9 from './tecnicas/tec-luz.json' with { type: 'json' };
import d10 from './tecnicas/tec-maceracion.json' with { type: 'json' };
import d11 from './tecnicas/tec-molienda.json' with { type: 'json' };
import d12 from './tecnicas/tec-nixtamalizar.json' with { type: 'json' };
import d13 from './tecnicas/tec-remojo.json' with { type: 'json' };
import d14 from './tecnicas/tec-retrogradacion.json' with { type: 'json' };
import d15 from './tecnicas/tec-salado.json' with { type: 'json' };
import d16 from './tecnicas/tec-secado.json' with { type: 'json' };
import d17 from './tecnicas/tec-sinergia_acida.json' with { type: 'json' };
import d18 from './tecnicas/tec-sinergia_lip.json' with { type: 'json' };
import d19 from './tecnicas/tec-sumergir.json' with { type: 'json' };
import d20 from './tecnicas/tec-tostado.json' with { type: 'json' };

export const TECNICAS: Record<string, Tecnica> = {
  'tec-activacion_enz': d0,
  'tec-alimentar': d1,
  'tec-calor': d2,
  'tec-colado': d3,
  'tec-decoccion': d4,
  'tec-enjuague': d5,
  'tec-higiene': d6,
  'tec-incubar': d7,
  'tec-inocular': d8,
  'tec-luz': d9,
  'tec-maceracion': d10,
  'tec-molienda': d11,
  'tec-nixtamalizar': d12,
  'tec-remojo': d13,
  'tec-retrogradacion': d14,
  'tec-salado': d15,
  'tec-secado': d16,
  'tec-sinergia_acida': d17,
  'tec-sinergia_lip': d18,
  'tec-sumergir': d19,
  'tec-tostado': d20,
};
