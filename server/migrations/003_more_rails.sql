-- Hosted wallets and gateways are first-class rails, not card aliases.
alter table payment_intents drop constraint payment_intents_rail_check;
alter table payment_intents add constraint payment_intents_rail_check
  check (rail in ('mpesa', 'airtel', 'card', 'bank', 'paypal', 'pesapal', 'crypto'));
