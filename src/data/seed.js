export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
}

export function getSeedData() {
  const daysAgo = (n) => {
    const d = new Date()
    d.setDate(d.getDate() - n)
    return d.toISOString().slice(0, 10)
  }

  const categories = [
    { id: 'c1', name: 'Heavy Equipment', emoji: '🚜', color: '#f97316' },
    { id: 'c2', name: 'Trucks & Vehicles', emoji: '🚛', color: '#38bdf8' },
    { id: 'c3', name: 'Small Engine', emoji: '⚙️', color: '#4ade80' },
    { id: 'c4', name: 'Beach & Coastal', emoji: '🏖️', color: '#fbbf24' },
    { id: 'c5', name: 'Tree & Aerial', emoji: '🌳', color: '#22c55e' },
    { id: 'c6', name: 'Trailers', emoji: '🔗', color: '#64748b' },
  ]

  const equipment = [
    { id: 'e1', name: 'Bobcat S650 Skid Steer', assetId: 'EQ-1001', category: 'c1', status: 'operational', make: 'Bobcat', model: 'S650', year: 2021, serial: 'A3N411111', value: 52000, purchDate: '2021-03-15', hours: 1247, fuel: 'diesel', assigned: 'Crew A', location: 'Main Yard', color: 'Orange', notes: 'Primary earth-moving unit.', tags: ['heavy', 'earthmoving'], img: null, createdAt: Date.now() - 8000000000, updatedAt: Date.now() },
    { id: 'e2', name: 'Ford F-150 XLT Work Truck', assetId: 'EQ-1002', category: 'c2', status: 'operational', make: 'Ford', model: 'F-150 XLT', year: 2022, serial: '1FTFW1E80NFL00001', plate: 'ABC-1234', value: 38500, purchDate: '2022-01-10', hours: 28640, fuel: 'gasoline', assigned: 'Foreman', location: 'Main Yard', color: 'White', insurance: 'POL-2024-001', warranty: '2025-01-10', tags: ['truck', 'vehicle'], img: null, createdAt: Date.now() - 7000000000, updatedAt: Date.now() },
    { id: 'e3', name: 'Husqvarna 572XP Chainsaw', assetId: 'EQ-1003', category: 'c5', status: 'operational', make: 'Husqvarna', model: '572XP', year: 2022, serial: 'HQ572-00123', value: 950, purchDate: '2022-06-01', hours: 318, fuel: '2-cycle', assigned: 'Tree Crew', location: 'Tool Trailer', tags: ['chainsaw', 'tree'], img: null, createdAt: Date.now() - 5000000000, updatedAt: Date.now() },
    { id: 'e4', name: 'Stihl FS 560 Trimmer', assetId: 'EQ-1004', category: 'c3', status: 'operational', make: 'Stihl', model: 'FS 560 C-EM', year: 2023, serial: 'ST560-00456', value: 799, purchDate: '2023-02-20', hours: 185, fuel: '2-cycle', assigned: 'Crew B', location: 'Tool Trailer', tags: ['trimmer'], img: null, createdAt: Date.now() - 4000000000, updatedAt: Date.now() },
    { id: 'e5', name: 'Beach Sand Rake — 8ft Wide', assetId: 'EQ-1005', category: 'c4', status: 'operational', make: 'Beach Tech', model: 'BT-200W', year: 2021, serial: 'BT200-001', value: 4200, purchDate: '2021-07-01', hours: null, fuel: 'manual', assigned: 'Beach Crew', location: 'Coastal Storage', notes: 'Salt exposure — rinse after every use.', tags: ['beach', 'rake'], img: null, createdAt: Date.now() - 3600000000, updatedAt: Date.now() },
    { id: 'e6', name: 'John Deere Z930M Zero-Turn', assetId: 'EQ-1006', category: 'c3', status: 'repair', make: 'John Deere', model: 'Z930M', year: 2020, serial: 'JD930-00789', value: 12500, purchDate: '2020-04-01', hours: 893, fuel: 'gasoline', assigned: 'Crew A', location: 'Shop', notes: 'Blade spindle replacement in progress.', tags: ['mower', 'zero-turn'], img: null, createdAt: Date.now() - 2800000000, updatedAt: Date.now() },
    { id: 'e7', name: 'Vermeer BC1000XL Chipper', assetId: 'EQ-1007', category: 'c5', status: 'operational', make: 'Vermeer', model: 'BC1000XL', year: 2021, serial: 'VM1000-00111', value: 31000, purchDate: '2021-09-15', hours: 674, fuel: 'diesel', assigned: 'Tree Crew', location: 'Main Yard', tags: ['chipper', 'tree'], img: null, createdAt: Date.now() - 2000000000, updatedAt: Date.now() },
    { id: 'e8', name: 'Stihl BG 86 Blower', assetId: 'EQ-1008', category: 'c3', status: 'operational', make: 'Stihl', model: 'BG 86 C-E', year: 2023, serial: 'ST86-00789', value: 320, fuel: 'gasoline', assigned: 'Crew B', location: 'Tool Trailer', tags: ['blower'], img: null, createdAt: Date.now() - 1400000000, updatedAt: Date.now() },
    { id: 'e9', name: 'Big Tex 16ft Equipment Trailer', assetId: 'EQ-1009', category: 'c6', status: 'operational', make: 'Big Tex', model: '14ET-16', year: 2020, serial: 'BT16-00555', plate: 'TRL-5678', value: 7800, purchDate: '2020-05-01', fuel: 'manual', location: 'Main Yard', tags: ['trailer'], img: null, createdAt: Date.now() - 700000000, updatedAt: Date.now() },
    { id: 'e10', name: 'Echo PB-580T Backpack Blower', assetId: 'EQ-1010', category: 'c3', status: 'operational', make: 'Echo', model: 'PB-580T', year: 2022, serial: 'EC580-001', value: 389, fuel: '2-cycle', assigned: 'Crew A', location: 'Tool Trailer', tags: ['blower', 'backpack'], img: null, createdAt: Date.now() - 300000000, updatedAt: Date.now() },
  ]

  const maintenance = [
    { id: 'm1',  eqId: 'e1', name: 'Engine Oil Change',         type: 'oil',     freq: 'hours',    lastDate: daysAgo(45), lastHours: 1150, intHours: 250,  notes: 'Use 15W-40 diesel, 11qt.',         estCost: 85,  completions: [] },
    { id: 'm2',  eqId: 'e1', name: 'Hydraulic Filter Replace',  type: 'filter',  freq: 'hours',    lastDate: daysAgo(200),lastHours: 800,  intHours: 500,  notes: 'OEM Bobcat filter only.',          estCost: 120, completions: [] },
    { id: 'm3',  eqId: 'e1', name: 'Daily Pre-Op Inspection',   type: 'inspect', freq: 'daily',    lastDate: daysAgo(1),  lastHours: null, intHours: null, notes: 'Fluids, pressure, lights, pins.',   estCost: null,completions: [] },
    { id: 'm4',  eqId: 'e1', name: 'Grease All Fittings',       type: 'grease',  freq: 'weekly',   lastDate: daysAgo(9),  lastHours: null, intHours: null, notes: '',                                 estCost: 15,  completions: [] },
    { id: 'm5',  eqId: 'e2', name: 'Oil & Filter Change',       type: 'oil',     freq: 'monthly',  lastDate: daysAgo(38), lastHours: null, intHours: null, notes: '5W-30 synthetic, 6qt.',            estCost: 65,  completions: [] },
    { id: 'm6',  eqId: 'e2', name: 'Tire Rotation',             type: 'tire',    freq: 'quarterly',lastDate: daysAgo(100),lastHours: null, intHours: null, notes: '',                                 estCost: 40,  completions: [] },
    { id: 'm7',  eqId: 'e2', name: 'Annual State Inspection',   type: 'safety',  freq: 'annual',   lastDate: daysAgo(20), lastHours: null, intHours: null, notes: 'State inspection sticker.',        estCost: 35,  completions: [] },
    { id: 'm8',  eqId: 'e3', name: 'Chain Sharpening',          type: 'blade',   freq: 'weekly',   lastDate: daysAgo(10), lastHours: null, intHours: null, notes: 'File to 30°.',                     estCost: 0,   completions: [] },
    { id: 'm9',  eqId: 'e3', name: 'Air Filter Clean',          type: 'filter',  freq: 'monthly',  lastDate: daysAgo(42), lastHours: null, intHours: null, notes: '',                                 estCost: 15,  completions: [] },
    { id: 'm10', eqId: 'e4', name: 'Trimmer Line Replace',      type: 'blade',   freq: 'weekly',   lastDate: daysAgo(9),  lastHours: null, intHours: null, notes: '.095" round line only.',           estCost: 8,   completions: [] },
    { id: 'm11', eqId: 'e4', name: 'Spark Plug Check',          type: 'tune',    freq: 'monthly',  lastDate: daysAgo(28), lastHours: null, intHours: null, notes: '',                                 estCost: 12,  completions: [] },
    { id: 'm12', eqId: 'e5', name: 'Wash & Salt Rinse',         type: 'wash',    freq: 'daily',    lastDate: daysAgo(1),  lastHours: null, intHours: null, notes: 'Fresh water rinse after each use.', estCost: 0,   completions: [] },
    { id: 'm13', eqId: 'e5', name: 'Tine Inspection & Replace', type: 'inspect', freq: 'monthly',  lastDate: daysAgo(18), lastHours: null, intHours: null, notes: 'Replace bent or broken tines.',    estCost: 30,  completions: [] },
    { id: 'm14', eqId: 'e7', name: 'Drum Knife Sharpening',     type: 'blade',   freq: 'monthly',  lastDate: daysAgo(48), lastHours: null, intHours: null, notes: 'Professional sharpening only.',    estCost: 150, completions: [] },
    { id: 'm15', eqId: 'e7', name: 'Engine Oil Change',         type: 'oil',     freq: 'hours',    lastDate: daysAgo(60), lastHours: 600,  intHours: 100,  notes: '',                                 estCost: 70,  completions: [] },
    { id: 'm16', eqId: 'e9', name: 'Wheel Bearing Grease',      type: 'grease',  freq: 'annual',   lastDate: daysAgo(385),lastHours: null, intHours: null, notes: 'Marine grease repack. Critical.',   estCost: 45,  completions: [] },
    { id: 'm17', eqId: 'e9', name: 'Brake & Lights Check',      type: 'safety',  freq: 'monthly',  lastDate: daysAgo(8),  lastHours: null, intHours: null, notes: '',                                 estCost: 0,   completions: [] },
    { id: 'm18', eqId: 'e6', name: 'Blade Sharpening',          type: 'blade',   freq: 'weekly',   lastDate: daysAgo(14), lastHours: null, intHours: null, notes: 'Check balance after sharpening.',  estCost: 20,  completions: [] },
  ]

  const supplies = [
    { id: 's1',  name: '15W-40 Diesel Engine Oil',    cat: 'oil',      unit: 'quarts',  stock: 24, reorder: 8,  cost: 5.99,  supplier: 'NAPA Auto',    compat: 'Bobcat S650, Chipper',   location: 'Shop Shelf A' },
    { id: 's2',  name: '5W-30 Synthetic Motor Oil',   cat: 'oil',      unit: 'quarts',  stock: 12, reorder: 6,  cost: 7.49,  supplier: "O'Reilly Auto", compat: 'F-150, Z930M',           location: 'Shop Shelf A' },
    { id: 's3',  name: '2-Cycle Oil Mix',              cat: 'oil',      unit: 'bottles', stock: 3,  reorder: 4,  cost: 12.99, supplier: 'Home Depot',   compat: 'All 2-cycle equipment',  location: 'Tool Trailer' },
    { id: 's4',  name: 'Bar & Chain Oil',              cat: 'oil',      unit: 'quarts',  stock: 6,  reorder: 3,  cost: 8.99,  supplier: 'Home Depot',   compat: 'All chainsaws',          location: 'Tool Trailer' },
    { id: 's5',  name: 'Air Filter — Small Engine',    cat: 'filter',   unit: 'each',    stock: 5,  reorder: 2,  cost: 14.99, supplier: 'Amazon',       compat: 'Stihl FS560, BG86',      location: 'Shop Shelf B' },
    { id: 's6',  name: 'Trimmer Line .095" (100ft)',   cat: 'blade',    unit: 'spools',  stock: 8,  reorder: 3,  cost: 18.99, supplier: 'Home Depot',   compat: 'Stihl FS560',            location: 'Tool Trailer' },
    { id: 's7',  name: 'Chainsaw Chain 18"',           cat: 'blade',    unit: 'each',    stock: 2,  reorder: 2,  cost: 34.99, supplier: 'NAPA',         compat: 'Husqvarna 572XP',        location: 'Tool Trailer' },
    { id: 's8',  name: 'Spark Plugs (Universal)',      cat: 'other',    unit: 'each',    stock: 10, reorder: 4,  cost: 6.99,  supplier: 'Amazon',       compat: 'All small engines',      location: 'Shop Shelf B' },
    { id: 's9',  name: 'Hydraulic Fluid',              cat: 'oil',      unit: 'gallons', stock: 4,  reorder: 2,  cost: 24.99, supplier: 'NAPA',         compat: 'Bobcat S650',            location: 'Shop Shelf A' },
    { id: 's10', name: 'Safety Gloves (Large)',        cat: 'safety',   unit: 'pairs',   stock: 1,  reorder: 5,  cost: 8.99,  supplier: 'Home Depot',   compat: 'All crew',               location: 'Safety Cabinet' },
    { id: 's11', name: 'Marine Grease',                cat: 'other',    unit: 'tubes',   stock: 3,  reorder: 2,  cost: 9.49,  supplier: 'NAPA',         compat: 'Trailer bearings',       location: 'Shop Shelf A' },
  ]

  return { categories, equipment, maintenance, supplies }
}
