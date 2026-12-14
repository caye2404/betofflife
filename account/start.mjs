import { configuredMail } from './deletion-mail.mjs';
import { gateway } from './gateway.mjs';
import { provider } from './provider.mjs';
const { BL_ORIGIN, BL_PROJECT, BL_PUBLISHABLE, BL_SECRET } = process.env;
gateway(
  BL_ORIGIN,
  provider({
    project: BL_PROJECT,
    publishable: BL_PUBLISHABLE,
    secret: BL_SECRET,
  }),
  configuredMail(process.env),
).listen(8789, '127.0.0.1');
