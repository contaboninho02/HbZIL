# Architecture decisions

- Use the shared installment calculator for catalog cards and product payment options so displayed installments cannot diverge from the product's interest calculation.

- Use the shared Embla-based carousel for variable-length homepage merchandising rows so additional catalog items remain usable without shrinking cards.
- Use the shared Embla carousel for homepage banners with the same explicit aspect ratio and full-image fit on every slide at all breakpoints so changing slides never changes their visible size.
- Keep seasonal merchandising in one shared badge driven by the public store_settings seasonal_campaign value; existing owner/MFA write policies protect changes and one setting updates every product surface.
- Centralize the embedded checkout origin and message contract in checkout-payload.ts; preserve cart and attribution in checkout_payload before local navigation so legacy URLs and all purchase entry points share the same integration.
- Accept checkout events only from the configured origin and iframe window; paid-inline clears local checkout state without navigation, keeping payment confirmation inside the provider.
