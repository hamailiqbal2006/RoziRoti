-- Rozi Roti — Initial Service Categories Seed
INSERT INTO public.service_categories (id, slug, name, headline, description, active, sort_order)
VALUES
  ('cat-electrical', 'electrical', 'Electricians', 'Power back on.', 'Distribution boards, UPS & inverter wiring, breaker faults, ceiling fans, and diagnostics.', TRUE, 1),
  ('cat-mechanics', 'mechanics', 'Mechanics', 'Back on the road.', 'Doorstep motorcycle and car diagnostics, battery jump-starts, brake service, and roadside repairs.', TRUE, 2),
  ('cat-plumbing', 'plumbing', 'Plumbers', 'Fixed. Properly.', 'Motor pump fittings, concealed pipe leaks, mixer taps, water tank cleaning, and geyser connections.', TRUE, 3),
  ('cat-ac', 'ac-repair', 'AC repair', 'Cool air restored.', 'Inverter split AC servicing, gas refilling, PCB troubleshooting, and seasonal uninstallation.', TRUE, 4),
  ('cat-carpentry', 'carpentry', 'Carpenters', 'Built to fit.', 'Custom wardrobes, door locks and hinges, kitchen cabinet repairs, and furniture assembly.', TRUE, 5),
  ('cat-painting', 'painting', 'Painters', 'Clean walls. Sharp finish.', 'Weather-shield exterior coats, interior emulsion, dampness treatment, and wood polish.', TRUE, 6),
  ('cat-cleaning', 'cleaning', 'Cleaners', 'Spotless spaces.', 'Deep kitchen and bath sanitation, sofa shampooing, move-in home prep, and office upkeep.', TRUE, 7),
  ('cat-appliance', 'appliance-repair', 'Appliance Repair', 'Running like new.', 'Automatic washing machines, refrigerators, microwaves, water dispensers, and stabilizers.', TRUE, 8)
ON CONFLICT (slug) DO NOTHING;
