import type { Fuente } from './tipos.ts';

import d0 from './fuentes/cde_brotes.json' with { type: 'json' };
import d1 from './fuentes/cdph_miel.json' with { type: 'json' };
import d2 from './fuentes/cell_2021.json' with { type: 'json' };
import d3 from './fuentes/delcopa_bot.json' with { type: 'json' };
import d4 from './fuentes/fao_nixtamal.json' with { type: 'json' };
import d5 from './fuentes/fda_brotes.json' with { type: 'json' };
import d6 from './fuentes/illinois_ferm.json' with { type: 'json' };
import d7 from './fuentes/merck_jengibre.json' with { type: 'json' };
import d8 from './fuentes/missouri_ferm.json' with { type: 'json' };
import d9 from './fuentes/nccih_jengibre.json' with { type: 'json' };
import d10 from './fuentes/nih_vitc.json' with { type: 'json' };
import d11 from './fuentes/pmc_ajo_2023.json' with { type: 'json' };
import d12 from './fuentes/pmc_ajo_proc.json' with { type: 'json' };
import d13 from './fuentes/pmc_curcuma_2024.json' with { type: 'json' };
import d14 from './fuentes/pmc_fitatos.json' with { type: 'json' };
import d15 from './fuentes/pmc_germ_2025.json' with { type: 'json' };
import d16 from './fuentes/poison_miel.json' with { type: 'json' };
import d17 from './fuentes/pubmed_arroz_rs.json' with { type: 'json' };
import d18 from './fuentes/pubmed_brocoli.json' with { type: 'json' };
import d19 from './fuentes/pubmed_cafe_fe.json' with { type: 'json' };
import d20 from './fuentes/pubmed_cafe_fe83.json' with { type: 'json' };
import d21 from './fuentes/pubmed_licopeno.json' with { type: 'json' };
import d22 from './fuentes/stanford_2021.json' with { type: 'json' };
import d23 from './fuentes/usda_repollo.json' with { type: 'json' };
import d24 from './fuentes/usda_rice_bc.json' with { type: 'json' };
import d25 from './fuentes/vt_brotes.json' with { type: 'json' };

export const FUENTES: Record<string, Fuente> = {
  'cde_brotes': d0,
  'cdph_miel': d1,
  'cell_2021': d2,
  'delcopa_bot': d3,
  'fao_nixtamal': d4,
  'fda_brotes': d5,
  'illinois_ferm': d6,
  'merck_jengibre': d7,
  'missouri_ferm': d8,
  'nccih_jengibre': d9,
  'nih_vitc': d10,
  'pmc_ajo_2023': d11,
  'pmc_ajo_proc': d12,
  'pmc_curcuma_2024': d13,
  'pmc_fitatos': d14,
  'pmc_germ_2025': d15,
  'poison_miel': d16,
  'pubmed_arroz_rs': d17,
  'pubmed_brocoli': d18,
  'pubmed_cafe_fe': d19,
  'pubmed_cafe_fe83': d20,
  'pubmed_licopeno': d21,
  'stanford_2021': d22,
  'usda_repollo': d23,
  'usda_rice_bc': d24,
  'vt_brotes': d25,
};
