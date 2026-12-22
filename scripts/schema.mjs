/**
 * The database tables, one statement per entry (run in order, all safe to run
 * again). `npm run db:setup` applies them to the database in DATABASE_URL.
 *
 * `amount` is what the member was asked to pay, in rupees; it is checked
 * against what the gateway reports before a registration is marked paid.
 * `points` starts at 0 and is for the levels rule, which is not decided yet.
 */
export const schema = [
  `create table if not exists registrations (
    id            bigserial primary key,
    order_id      text not null unique,
    status        text not null default 'pending'
                  check (status in ('pending', 'paid', 'failed')),
    name          text not null,
    email         text not null,
    phone         text not null,
    line1         text not null,
    line2         text not null default '',
    city          text not null,
    state         text not null,
    pin           text not null,
    discipline    text not null default '',
    show_on_board boolean not null default false,
    amount        numeric(10, 2) not null,
    currency      text not null default 'INR',
    cf_order_id   text,
    cf_payment_id text,
    points        integer not null default 0,
    created_at    timestamptz not null default now(),
    paid_at       timestamptz
  )`,
  `create index if not exists registrations_paid_email_idx
     on registrations (lower(email)) where status = 'paid'`,
  `create index if not exists registrations_status_idx
     on registrations (status, created_at)`,
];
