# Danter Atelier

Tienda online de alta costura: catálogo, carrito y pago con Stripe, citas a medida, Club de 4,99 €/mes, formulario de colaboraciones y paneles de cliente, soporte y administración.

Next.js 16, Postgres en Neon con Drizzle, Stripe Checkout y Tailwind. Funciona con los planes gratuitos de Vercel y Neon; con Stripe en modo de prueba no se cobra nada.

## Desplegar en Vercel

1. Importa el repositorio y conecta una base de datos **Neon** al proyecto. Crea sola `DATABASE_URL`.
2. Añade las variables de la tabla en *Settings > Environment Variables*.
3. Despliega. Cada despliegue actualiza las tablas; el primero carga además las 10 piezas del catálogo y crea el administrador.

| Variable | Para qué sirve |
| --- | --- |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Cuenta de administrador del primer despliegue (8 caracteres o más). Después, cambia la contraseña en *Mis datos*. |
| `STRIPE_SECRET_KEY` | Clave secreta de Stripe. `sk_test_…` para pruebas. |
| `STRIPE_WEBHOOK_SECRET` | Secreto del webhook, `whsec_…`. |
| `SITE_URL` | Opcional: dominio propio. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Opcional: correos automáticos con Resend. |

### Webhook de Stripe

Dirección: `https://TU-DOMINIO/api/stripe/webhook`. Eventos:

- `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`
- `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
- `charge.refunded`

Para que los clientes cambien su tarjeta o vean recibos, guarda una vez la configuración del portal de clientes en Stripe (*Settings > Billing > Customer portal*).

## Cómo funciona

- **Piezas sin precio** se muestran como «Precio a consultar» y no se pueden comprar.
- **Unidades vacías** significa por encargo, sin límite. Si hay unidades, se apartan al abrir el pago y se liberan si no se completa.
- **Citas**: el administrador fija horario, días cerrados y duración. La base de datos impide dos citas a la misma hora. Todo va en hora de Málaga.
- **Accesos**: una persona crea su cuenta en la tienda y el administrador le da acceso de soporte o administración en *Cuentas*.
- **Fotos**: se reducen en el navegador y se guardan en Neon, sin otro servicio.

## Desarrollo

```bash
cp .env.example .env.local   # rellena DATABASE_URL, ADMIN_EMAIL y ADMIN_PASSWORD
npm install
npm run db:setup
npm run dev
```

`npm run typecheck`, `npm run lint` y `npm test` comprueban el código. Si cambias `src/db/schema.ts`, crea la migración con `npm run db:generate`.
