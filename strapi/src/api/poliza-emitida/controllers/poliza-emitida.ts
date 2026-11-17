import { factories } from '@strapi/strapi';
import { timingSafeEqual } from 'node:crypto';
import { emitirPoliza } from '../../../utils/polizas.mjs';

function tokenValido(ctx: any): boolean {
  const expected = process.env.IWAGE_POLIZA_API_TOKEN;
  const header = ctx.request.headers['x-poliza-token'];
  const provided = Array.isArray(header) ? header[0] : header;
  if (!expected || typeof provided !== 'string' || !provided) return false;
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  return expectedBuffer.length === providedBuffer.length && timingSafeEqual(expectedBuffer, providedBuffer);
}

export default factories.createCoreController('api::poliza-emitida.poliza-emitida' as any, ({ strapi }) => ({
  async emitir(ctx) {
    try {
      if (!process.env.IWAGE_POLIZA_API_TOKEN) ctx.throw(503, 'La emisión de pólizas no está configurada.');
      if (!tokenValido(ctx)) ctx.throw(401, 'No autorizado.');
      const result = await emitirPoliza(strapi, ctx.request.body?.data ?? ctx.request.body);
      ctx.status = result.reintentada ? 200 : 201;
      ctx.body = {
        data: {
          reserva_referencia: result.reserva_referencia,
          emitida: true,
          cobertura_desde: result.cobertura_desde,
          cobertura_hasta: result.cobertura_hasta,
          saldo_bolsa: result.saldo_bolsa,
          reintentada: result.reintentada,
        },
      };
    } catch (error: any) {
      ctx.throw(error.status ?? 400, error.message ?? 'No fue posible registrar la emisión.');
    }
  },
}));
