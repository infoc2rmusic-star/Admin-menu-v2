insert into public.hub_configurations (
  hub_key,
  label,
  description,
  table_columns,
  form_fields,
  filters
)
values (
  'merch',
  'Merch Hub',
  'Clothing drops, physical music sales, bundles, inventory, storefront readiness, and fulfillment.',
  array['product', 'category', 'inventory', 'sales_channel', 'status'],
  '[
    {"key":"product_name","label":"Product name","helper":"Clothing item, bundle, vinyl, CD, or direct-to-fan offer","type":"text"},
    {"key":"category","label":"Category","helper":"Clothing, music sales, bundle, or storefront","type":"select"},
    {"key":"inventory","label":"Inventory","helper":"Available quantity or planned production run","type":"number"},
    {"key":"sales_channel","label":"Sales channel","helper":"Shopify, tour table, pop-up, preorder, or direct sale","type":"text"},
    {"key":"fulfillment_notes","label":"Fulfillment notes","helper":"Sizing, variants, shipping, pickup, vendor, or packing details","type":"textarea"}
  ]'::jsonb,
  '[
    {"key":"category","label":"Category","options":["All","Clothing","Music sales","Bundles","Storefront"]},
    {"key":"status","label":"Status","options":["All","Planning","In production","Live","Fulfillment"]}
  ]'::jsonb
)
on conflict (hub_key) do update set
  label = excluded.label,
  description = excluded.description,
  table_columns = excluded.table_columns,
  form_fields = excluded.form_fields,
  filters = excluded.filters,
  updated_at = now();
