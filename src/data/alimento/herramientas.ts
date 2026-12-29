import type { Herramienta } from './tipos.ts';

import d0 from './herramientas/her-ambar.json' with { type: 'json' };
import d1 from './herramientas/her-atomizador.json' with { type: 'json' };
import d2 from './herramientas/her-balanza.json' with { type: 'json' };
import d3 from './herramientas/her-bandeja.json' with { type: 'json' };
import d4 from './herramientas/her-bolsas.json' with { type: 'json' };
import d5 from './herramientas/her-botellas.json' with { type: 'json' };
import d6 from './herramientas/her-camara.json' with { type: 'json' };
import d7 from './herramientas/her-colador.json' with { type: 'json' };
import d8 from './herramientas/her-cuchara.json' with { type: 'json' };
import d9 from './herramientas/her-frasco.json' with { type: 'json' };
import d10 from './herramientas/her-guantes.json' with { type: 'json' };
import d11 from './herramientas/her-horno.json' with { type: 'json' };
import d12 from './herramientas/her-licuadora.json' with { type: 'json' };
import d13 from './herramientas/her-malla.json' with { type: 'json' };
import d14 from './herramientas/her-molino.json' with { type: 'json' };
import d15 from './herramientas/her-nevera.json' with { type: 'json' };
import d16 from './herramientas/her-olla.json' with { type: 'json' };
import d17 from './herramientas/her-peso.json' with { type: 'json' };
import d18 from './herramientas/her-ph.json' with { type: 'json' };
import d19 from './herramientas/her-recipiente.json' with { type: 'json' };
import d20 from './herramientas/her-sarten.json' with { type: 'json' };
import d21 from './herramientas/her-tabla_cuchillo.json' with { type: 'json' };
import d22 from './herramientas/her-tela.json' with { type: 'json' };
import d23 from './herramientas/her-termometro.json' with { type: 'json' };
import d24 from './herramientas/her-valvula.json' with { type: 'json' };
import d25 from './herramientas/her-vaporera.json' with { type: 'json' };
import d26 from './herramientas/her-yogurtera.json' with { type: 'json' };

export const HERRAMIENTAS: Record<string, Herramienta> = {
  'her-ambar': d0,
  'her-atomizador': d1,
  'her-balanza': d2,
  'her-bandeja': d3,
  'her-bolsas': d4,
  'her-botellas': d5,
  'her-camara': d6,
  'her-colador': d7,
  'her-cuchara': d8,
  'her-frasco': d9,
  'her-guantes': d10,
  'her-horno': d11,
  'her-licuadora': d12,
  'her-malla': d13,
  'her-molino': d14,
  'her-nevera': d15,
  'her-olla': d16,
  'her-peso': d17,
  'her-ph': d18,
  'her-recipiente': d19,
  'her-sarten': d20,
  'her-tabla_cuchillo': d21,
  'her-tela': d22,
  'her-termometro': d23,
  'her-valvula': d24,
  'her-vaporera': d25,
  'her-yogurtera': d26,
};
