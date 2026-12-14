import nodemailer from 'nodemailer';

// No login links, personal history, account identifiers or fallback to Auth OTP.
const copy = {
  es: [
    'Confirmá tu solicitud',
    'Usá este código solo para eliminar tu cuenta de BetOffLife. Vence en cinco minutos. Si no lo pediste, no lo compartas.',
  ],
  en: [
    'Confirm your request',
    'Use this code only to delete your BetOffLife account. It expires in five minutes. If you did not request it, do not share it.',
  ],
  pt: [
    'Confirme sua solicitação',
    'Use este código apenas para excluir sua conta BetOffLife. Expira em cinco minutos. Se não solicitou, não compartilhe.',
  ],
};
export function deletionMail(transport, from) {
  return async (email, code, lang) => {
    const [subject, message] = copy[lang] ?? copy.es;
    const recipient = { address: email, name: '' };
    const receipt = await transport.sendMail({
      from: { address: from, name: '' },
      to: recipient,
      subject,
      text: message + '\n\n' + code,
      disableUrlAccess: true,
      disableFileAccess: true,
    });
    if (receipt.accepted?.length !== 1 || receipt.accepted[0] !== email)
      throw Error('Delivery not confirmed');
  };
}
export function configuredMail(env) {
  const {
    BL_SMTP_HOST: host,
    BL_SMTP_USER: user,
    BL_SMTP_PASSWORD: pass,
    BL_SMTP_FROM: from,
  } = env;
  if (
    !host ||
    !user ||
    !pass ||
    !from ||
    !/^[a-z0-9.-]+$/i.test(host) ||
    !/^[^\s@,<>]+@[^\s@,<>]+$/.test(from)
  )
    throw Error('Private SMTP configuration required');
  return deletionMail(
    nodemailer.createTransport({
      host,
      port: 465,
      secure: true,
      auth: { user, pass },
      tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
      logger: false,
      debug: false,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    }),
    from,
  );
}
